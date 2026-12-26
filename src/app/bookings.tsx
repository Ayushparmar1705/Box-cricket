import BottomNavbar from '@/components/BottomNavbar';
import RazorpayCheckoutModal, {
  type CheckoutModalSession,
} from '@/components/RazorpayCheckoutModal';
import {
  cancelBooking,
  confirmPaymentStatus,
  getBookingById,
  getUserBookings,
  launchWebPaymentSession,
  retryBookingPayment,
  type RazorpayPrefill,
} from '@/services/bookingService';
import { fetchVenue } from '@/services/venueService';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type BookingFilter = 'ALL' | 'CONFIRMED' | 'PENDING' | 'CHECKED_IN' | 'CANCELLED';

const STATUS_STYLE_MAP: Record<
  string,
  { bg: string; dot: string; text: string; label: string }
> = {
  CONFIRMED: { bg: '#ECFDF5', dot: '#10B981', text: '#065F46', label: 'CONFIRMED' },
  CHECKED_IN: { bg: '#EFF6FF', dot: '#3B82F6', text: '#1D4ED8', label: 'CHECKED IN' },
  CANCELLED: { bg: '#FEE2E2', dot: '#EF4444', text: '#991B1B', label: 'CANCELLED' },
  PENDING: { bg: '#FFFBEB', dot: '#F59E0B', text: '#B45309', label: 'AWAITING PAYMENT' },
};

export default function BookingsScreen() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<BookingFilter>('ALL');
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [userPrefill, setUserPrefill] = useState<RazorpayPrefill | undefined>(undefined);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [checkoutSession, setCheckoutSession] = useState<CheckoutModalSession | null>(null);

  // Load bookings from Backend API
  const fetchMyBookings = async () => {
    try {
      // 1. Get logged-in user id & profile (do not fallback to another user's ID)
      let uid: number | null = null;
      const storedUser = await AsyncStorage.getItem('userData');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        const profile = parsed?.user || parsed;
        const parsedId = Number(profile?.id || parsed?.id);
        if (Number.isFinite(parsedId) && parsedId > 0) {
          uid = parsedId;
        }
        setUserPrefill({
          name: profile?.name || profile?.fullName || undefined,
          email: profile?.email || parsed?.email || undefined,
          contact: profile?.phone || profile?.mobile || profile?.phoneNumber || undefined,
        });
      }
      setCurrentUserId(uid);

      if (!uid) {
        setBookings([]);
        return;
      }

      // 2. Fetch bookings + venues in parallel so even older bookings resolve real venue & court names
      const [remoteBookings, venuesList] = await Promise.all([
        getUserBookings(uid),
        fetchVenue().catch(() => []),
      ]);

      const venueMap = new Map<number, string>();
      const courtMap = new Map<number, string>();
      if (Array.isArray(venuesList)) {
        venuesList.forEach((v: any) => {
          const vid = Number(v.id);
          const vName = v.venue_name || v.name;
          if (vid && vName) venueMap.set(vid, vName);
          if (Array.isArray(v.courts)) {
            v.courts.forEach((c: any) => {
              const cid = Number(c.id);
              const cName = c.court_name || c.name;
              if (cid && cName) courtMap.set(cid, cName);
            });
          }
        });
      }

      const enrichedBookings = (Array.isArray(remoteBookings) ? remoteBookings : []).map((b: any) => {
        const vid = Number(b.venueId || b.venue_id);
        const cid = Number(b.courtId || b.court_id);
        return {
          ...b,
          venueName: b.venueName || b.venue_name || (vid ? venueMap.get(vid) : undefined),
          courtName: b.courtName || b.court_name || (cid ? courtMap.get(cid) : undefined),
        };
      });

      setBookings(enrichedBookings);
    } catch (err) {
      console.warn('Error loading bookings from database:', err);
      setBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.removeItem('user_bookings')
      .catch(() => {})
      .finally(() => {
        if (isMounted) {
          fetchMyBookings();
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchMyBookings();
  };

  const handleCancelBooking = (booking: any) => {
    const rawId = booking.id || booking.bookingid || booking.bookingId;
    if (!rawId) return;
    const numericId = Number(rawId);

    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel booking #BC-${numericId}?`,
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setCancellingId(numericId);
              const res = await cancelBooking(
                numericId,
                currentUserId || 0,
                'Cancelled by player from mobile app'
              );
              const refundMsg =
                res?.paymentStatus === 'REFUND_INITIATED'
                  ? ' Your refund has been initiated.'
                  : '';
              Alert.alert('Cancelled', `Booking #BC-${numericId} has been cancelled.${refundMsg}`);
              await fetchMyBookings();
            } catch (err: any) {
              Alert.alert(
                'Cancellation Failed',
                err?.message || 'Could not cancel this booking. Please try again.'
              );
            } finally {
              setCancellingId(null);
            }
          },
        },
      ]
    );
  };

  const handlePayNow = async (booking: any, numericId: number, amount: number, venueName: string) => {
    if (!numericId || amount <= 0 || payingId === numericId) return;
    try {
      setPayingId(numericId);
      const session = await retryBookingPayment({
        bookingId: numericId,
        amount,
        venueName,
        prefill: userPrefill,
      });

      if (Platform.OS === 'web') {
        await launchWebPaymentSession(session, currentUserId || 0, false);
        Alert.alert('Booking Confirmed', `Payment completed for booking #BC-${numericId}.`);
        await fetchMyBookings();
      } else {
        setCheckoutSession({
          bookingId: session.bookingId,
          checkoutUrl: session.checkoutUrl,
          checkoutHtml: session.checkoutHtml,
          baseUrl: session.baseUrl,
          redirectUrl: session.redirectUrl,
          title: `Pay for #BC-${numericId}`,
        });
      }
    } catch (err: any) {
      Alert.alert(
        'Payment Error',
        err?.message || 'Could not start Razorpay checkout. Please try again.'
      );
    } finally {
      setPayingId(null);
    }
  };

  const handleCheckoutDismiss = async (session: CheckoutModalSession) => {
    setCheckoutSession(null);
    try {
      const latest = await getBookingById(session.bookingId);
      const st = String(latest?.bookingStatus || '').toUpperCase();
      const pay = String(latest?.paymentStatus || '').toUpperCase();
      if (st === 'CONFIRMED' || pay === 'SUCCESS') {
        Alert.alert('Booking Confirmed', `Payment completed for booking #BC-${session.bookingId}.`);
        await fetchMyBookings();
        return;
      }
    } catch {
      // ignore status check errors
    }
    Alert.alert('Payment Incomplete', 'Your booking is still pending payment.');
  };

  const filteredBookings = bookings.filter((b) => {
    if (activeFilter === 'ALL') return true;
    return (b.bookingStatus || b.booking_status || 'PENDING').toUpperCase() === activeFilter;
  });

  const renderBookingItem = ({ item }: { item: any }) => {
    const status = (item.bookingStatus || item.booking_status || 'PENDING').toUpperCase();
    const statusMeta = STATUS_STYLE_MAP[status] || STATUS_STYLE_MAP.PENDING;
    const bookingId = item.id || item.bookingid || item.bookingId || 'N/A';
    const numericBookingId = Number(bookingId);
    const venueId = item.venueId || item.venue_id;
    const venueName = item.venueName || item.venue_name || (venueId ? `Venue #${venueId}` : 'Box Cricket Turf');
    const courtName = item.courtName || item.court_name || (item.courtId ? `Court #${item.courtId}` : 'Pitch 1');
    const date = item.bookingDate || item.booking_date || item.date || 'N/A';
    const time =
      item.timeSlot ||
      (item.startTime && item.endTime
        ? `${item.startTime} - ${item.endTime}`
        : item.startTime
        ? `${item.startTime} (${item.duration || 1} hr)`
        : 'Time N/A');
    const price = item.total || item.totalPrice || item.total_price || item.totalAmount || item.price || 0;
    const canPay = status === 'PENDING' && Number(price) > 0;
    const canCancel = status === 'CONFIRMED' || status === 'PENDING';
    const canRate = (status === 'CONFIRMED' || status === 'CHECKED_IN') && !!venueId;
    const isCancelling = cancellingId === numericBookingId;
    const isPaying = payingId === numericBookingId;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.idBox}>
            <Text style={styles.idText}>#BC-{bookingId}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusMeta.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: statusMeta.dot }]} />
            <Text style={[styles.statusText, { color: statusMeta.text }]}>
              {statusMeta.label}
            </Text>
          </View>
        </View>

        <Text style={styles.venueTitle}>{venueName}</Text>
        <Text style={styles.courtSub}>{courtName}</Text>

        {/* Venue ID & Court ID Badges */}
        <View style={styles.idChipRow}>
          <View style={styles.idChip}>
            <Ionicons name="business-outline" size={12} color="#183D30" />
            <Text style={styles.idChipText}>Venue ID: {item.venueId || item.venue_id || 'N/A'}</Text>
          </View>
          <View style={styles.idChip}>
            <Ionicons name="tennisball-outline" size={12} color="#183D30" />
            <Text style={styles.idChipText}>Court ID: {item.courtId || item.court_id || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar-outline" size={14} color="#6B7280" />
            <Text style={styles.infoText}>{date}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={14} color="#6B7280" />
            <Text style={styles.infoText}>{time}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalValue}>₹{price}</Text>
        </View>

        {status === 'CANCELLED' &&
          (item.paymentStatus === 'REFUND_INITIATED' || item.cancellationReason) && (
            <View style={styles.cancelInfoBox}>
              {item.paymentStatus === 'REFUND_INITIATED' && (
                <Text style={styles.refundText}>Refund Initiated</Text>
              )}
              {!!item.cancellationReason && (
                <Text style={styles.cancelReasonText} numberOfLines={1}>
                  Reason: {item.cancellationReason}
                </Text>
              )}
            </View>
          )}

        {(canPay || canRate || canCancel) && (
          <View style={styles.actionsRow}>
            {canPay && (
              <TouchableOpacity
                style={[styles.payBtn, isPaying && { opacity: 0.65 }]}
                activeOpacity={0.8}
                disabled={isPaying}
                onPress={() => handlePayNow(item, numericBookingId, Number(price), venueName)}
              >
                {isPaying ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="card-outline" size={14} color="#FFFFFF" />
                    <Text style={styles.payBtnText}>Pay Now</Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {canRate && (
              <TouchableOpacity
                style={styles.rateBtn}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: '/Venuedetails',
                    params: { id: String(venueId) },
                  })
                }
              >
                <Ionicons name="star-outline" size={14} color="#B45309" />
                <Text style={styles.rateBtnText}>Rate Turf</Text>
              </TouchableOpacity>
            )}

            {canCancel && (
              <TouchableOpacity
                style={[styles.cancelBtn, isCancelling && { opacity: 0.6 }]}
                activeOpacity={0.8}
                disabled={isCancelling}
                onPress={() => handleCancelBooking(item)}
              >
                {isCancelling ? (
                  <ActivityIndicator size="small" color="#DC2626" />
                ) : (
                  <>
                    <Ionicons name="close-circle-outline" size={14} color="#DC2626" />
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Top Header Bar */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={onRefresh}>
          <Ionicons name="reload" size={18} color="#183D30" />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {(
            [
              { key: 'ALL', label: 'All' },
              { key: 'CONFIRMED', label: 'Confirmed' },
              { key: 'PENDING', label: 'Unpaid' },
              { key: 'CHECKED_IN', label: 'Checked In' },
              { key: 'CANCELLED', label: 'Cancelled' },
            ] as const
          ).map((filter) => (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.filterTab,
                activeFilter === filter.key && styles.filterTabActive,
              ]}
              onPress={() => setActiveFilter(filter.key)}
            >
              <Text
                style={[
                  styles.filterTabText,
                  activeFilter === filter.key && styles.filterTabTextActive,
                ]}
              >
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Bookings List */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#183D30" />
          <Text style={styles.loadingText}>Loading your bookings...</Text>
        </View>
      ) : filteredBookings.length === 0 ? (
        <View style={styles.centerBox}>
          <Ionicons name="calendar-outline" size={54} color="#D1D5DB" />
          <Text style={styles.emptyTitle}>No Bookings Found</Text>
          <Text style={styles.emptySub}>
            {"You haven't made any bookings yet. Book a court to get started!"}
          </Text>
          <TouchableOpacity
            style={styles.exploreBtn}
            onPress={() => router.push('/home')}
          >
            <Text style={styles.exploreBtnText}>Explore Turfs</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredBookings}
          renderItem={renderBookingItem}
          keyExtractor={(item, index) => String(item.bookingid || item.id || index)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#183D30']}
            />
          }
        />
      )}

      {/* Bottom Navbar */}
      <BottomNavbar activeTab="bookings" />

      {/* Retry Payment Checkout Modal (Native APK) */}
      <RazorpayCheckoutModal
        session={checkoutSession}
        onSuccess={async (session) => {
          setCheckoutSession(null);
          const verification = await confirmPaymentStatus(session.bookingId, 4, 800);
          if (verification.confirmed) {
            Alert.alert('Booking Confirmed', `Payment completed for booking #BC-${session.bookingId}.`);
          } else {
            Alert.alert(
              'Verification Pending',
              `Payment status for booking #BC-${session.bookingId} is still syncing. Refreshing your bookings now.`
            );
          }
          await fetchMyBookings();
        }}
        onDismiss={handleCheckoutDismiss}
        onFailed={(_session, message) => {
          setCheckoutSession(null);
          Alert.alert('Payment Failed', message || 'Payment could not be completed.');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#183D30',
  },
  refreshBtn: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  filterTabActive: {
    backgroundColor: '#183D30',
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 16,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  idBox: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  idText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  venueTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#183D30',
  },
  courtSub: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  idChipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  idChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  idChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 10,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 10,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  totalLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#10B981',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  payBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#183D30',
    paddingVertical: 8,
    borderRadius: 10,
  },
  payBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  rateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FFFBEB',
    paddingVertical: 8,
    borderRadius: 10,
  },
  rateBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  cancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FEE2E2',
    paddingVertical: 8,
    borderRadius: 10,
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  cancelInfoBox: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  refundText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cancelReasonText: {
    flex: 1,
    fontSize: 11,
    color: '#6B7280',
    textAlign: 'right',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#6B7280',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#183D30',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  exploreBtn: {
    marginTop: 18,
    backgroundColor: '#183D30',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
