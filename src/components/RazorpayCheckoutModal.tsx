import { isPaymentSuccessRedirect } from '@/services/bookingService';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

export interface CheckoutModalSession {
  bookingId: number;
  checkoutUrl?: string;
  checkoutHtml?: string;
  baseUrl?: string;
  redirectUrl?: string;
  title?: string;
}

interface RazorpayCheckoutModalProps {
  session: CheckoutModalSession | null;
  onSuccess: (session: CheckoutModalSession) => void;
  onDismiss: (session: CheckoutModalSession) => void;
  onFailed: (session: CheckoutModalSession, message: string) => void;
}

const UPI_SCHEMES = [
  'upi://',
  'tez://',
  'phonepe://',
  'paytmmp://',
  'gpay://',
  'bhim://',
  'credpay://',
  'mobikwik://',
  'intent://',
];

const isPaymentDeepLink = (url: string): boolean =>
  UPI_SCHEMES.some((prefix) => url.startsWith(prefix));

const resolveDeepLinkCandidates = (rawUrl: string): string[] => {
  if (!rawUrl.startsWith('intent://')) {
    return [rawUrl];
  }

  const intentMarker = '#Intent;';
  const intentIdx = rawUrl.indexOf(intentMarker);
  const pathPart =
    intentIdx >= 0
      ? rawUrl.slice('intent://'.length, intentIdx)
      : rawUrl.slice('intent://'.length);
  const fragment = intentIdx >= 0 ? rawUrl.slice(intentIdx + intentMarker.length) : '';

  const schemeMatch = fragment.match(/(?:^|;)scheme=([^;]+)/);
  const fallbackMatch = fragment.match(/(?:^|;)S\.browser_fallback_url=([^;]+)/);

  const candidates: string[] = [];
  if (schemeMatch?.[1]) {
    candidates.push(`${schemeMatch[1]}://${pathPart}`);
  }
  const normalizedUpiPath = pathPart.startsWith('upi/') ? pathPart.slice(4) : pathPart;
  if (!schemeMatch?.[1] || schemeMatch[1] !== 'upi') {
    candidates.push(`upi://${normalizedUpiPath}`);
  }
  if (fallbackMatch?.[1]) {
    try {
      candidates.push(decodeURIComponent(fallbackMatch[1]));
    } catch {
      // ignore malformed fallback URL
    }
  }
  return candidates;
};

const openPaymentDeepLink = async (rawUrl: string) => {
  const candidates = resolveDeepLinkCandidates(rawUrl);
  for (const candidate of candidates) {
    try {
      const supported = await Linking.canOpenURL(candidate);
      if (supported || !candidate.startsWith('intent://')) {
        await Linking.openURL(candidate);
        return;
      }
    } catch {
      // try next candidate
    }
  }
  Alert.alert(
    'UPI App Not Found',
    'Could not open a UPI app on this device. Please choose Card, Netbanking, or Wallet in Razorpay.'
  );
};

export default function RazorpayCheckoutModal({
  session,
  onSuccess,
  onDismiss,
  onFailed,
}: RazorpayCheckoutModalProps) {
  const completedRef = useRef(false);

  useEffect(() => {
    completedRef.current = false;
  }, [session?.bookingId, session?.checkoutHtml, session?.checkoutUrl]);

  const handleSuccess = () => {
    if (!session || completedRef.current) return;
    completedRef.current = true;
    onSuccess(session);
  };

  const handleDismiss = () => {
    if (!session || completedRef.current) return;
    completedRef.current = true;
    onDismiss(session);
  };

  const handleFailed = (message: string) => {
    if (!session || completedRef.current) return;
    completedRef.current = true;
    onFailed(session, message);
  };

  const handleOpenExternalBrowser = async () => {
    if (!session?.checkoutUrl) return;
    try {
      const result = session.redirectUrl
        ? await WebBrowser.openAuthSessionAsync(session.checkoutUrl, session.redirectUrl)
        : await WebBrowser.openBrowserAsync(session.checkoutUrl);
      if ('type' in result && result.type === 'success') {
        handleSuccess();
      } else {
        handleDismiss();
      }
    } catch {
      Linking.openURL(session.checkoutUrl).catch(() => { });
    }
  };

  return (
    <Modal
      visible={!!session}
      animationType="slide"
      onRequestClose={handleDismiss}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {session?.title || 'Complete Payment'}
          </Text>
          <View style={styles.headerActions}>
            {!!session?.checkoutUrl && (
              <TouchableOpacity
                onPress={handleOpenExternalBrowser}
                style={styles.browserBtn}
              >
                <Ionicons name="open-outline" size={14} color="#183D30" />
                <Text style={styles.browserBtnText}>Browser</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleDismiss} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#374151" />
            </TouchableOpacity>
          </View>
        </View>

        {session && (
          <WebView
            source={
              session.checkoutHtml
                ? { html: session.checkoutHtml, baseUrl: session.baseUrl }
                : { uri: session.checkoutUrl || '' }
            }
            javaScriptEnabled
            domStorageEnabled
            thirdPartyCookiesEnabled
            sharedCookiesEnabled
            javaScriptCanOpenWindowsAutomatically
            allowsInlineMediaPlayback
            originWhitelist={['*']}
            mixedContentMode="always"
            setSupportMultipleWindows={false}
            startInLoadingState
            renderLoading={() => (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#183D30" />
                <Text style={styles.loadingText}>Opening Razorpay Checkout...</Text>
              </View>
            )}
            onError={(event) => {
              const description = event.nativeEvent?.description;
              handleFailed(
                description || 'Failed to load payment page. Check your internet connection.'
              );
            }}
            onHttpError={(event) => {
              const statusCode = event.nativeEvent?.statusCode;
              const failingUrl = event.nativeEvent?.url || '';
              if (failingUrl.toLowerCase().includes('favicon')) {
                return;
              }
              const isOwnServer =
                (session.baseUrl && failingUrl.startsWith(session.baseUrl)) ||
                failingUrl.includes('/api/payments/callback');
              if (statusCode && isOwnServer && statusCode >= 400) {
                handleFailed(`Payment server returned HTTP ${statusCode}. Please try again.`);
              }
            }}
            onShouldStartLoadWithRequest={(req) => {
              const url = req.url || '';
              if (isPaymentSuccessRedirect(url, session.redirectUrl)) {
                handleSuccess();
                return false;
              }
              if (isPaymentDeepLink(url)) {
                openPaymentDeepLink(url);
                return false;
              }
              return true;
            }}
            onMessage={(event) => {
              try {
                const payload = JSON.parse(event.nativeEvent.data);
                if (payload?.type === 'PAYMENT_SUCCESS') {
                  handleSuccess();
                } else if (payload?.type === 'PAYMENT_DISMISSED') {
                  handleDismiss();
                } else if (payload?.type === 'PAYMENT_FAILED') {
                  handleFailed(
                    payload?.message || 'Payment verification failed. Please try again.'
                  );
                }
              } catch {
                // ignore non-JSON messages
              }
            }}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#183D30',
    flex: 1,
    marginRight: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  browserBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  browserBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#183D30',
  },
  closeBtn: {
    padding: 6,
  },
  loadingOverlay: {
    position: 'absolute',
    inset: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#6B7280',
  },
});
