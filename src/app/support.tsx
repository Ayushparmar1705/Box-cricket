import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const FAQS = [
  {
    q: 'What is Box Cricket and who is it for?',
    a: 'Box Cricket lets players discover nearby box cricket turfs, check real-time slot availability, pay online, and manage bookings.',
  },
  {
    q: 'How do I cancel a booking?',
    a: 'Go to My Bookings, tap Cancel on any Confirmed or Pending booking, and confirm. Refunds are initiated automatically for paid bookings.',
  },
  {
    q: 'Is my payment data safe?',
    a: 'Yes, all payments are processed securely through Razorpay.',
  },
];

export default function SupportScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSend = () => {
    if (!name.trim() || !email.trim() || !message.trim()) {
      Alert.alert('Missing Fields', 'Please enter your name, email, and message.');
      return;
    }
    Alert.alert('Message Received', 'We received your message! We will respond within 48 hours.');
    setMessage('');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#183D30" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.heroTitle}>We’re Here to Help You!</Text>
        <Text style={styles.heroSub}>
          Have a question, booking issue, or feedback? Contact our team anytime.
        </Text>

        {/* Contact Form */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Contact Our Team</Text>
          <TextInput
            style={styles.input}
            placeholder="Your Name"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Email Address"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
            placeholder="Describe your question or issue..."
            multiline
            value={message}
            onChangeText={setMessage}
          />

          <Text style={styles.agreeText}>
            By clicking Agree & Send you are agreeing with our{' '}
            <Text style={styles.inlineLink} onPress={() => router.push('/terms-service' as any)}>
              Terms of Service
            </Text>
            .
          </Text>

          <TouchableOpacity style={styles.sendBtn} onPress={handleSend}>
            <Text style={styles.sendBtnText}>Agree & Send</Text>
          </TouchableOpacity>
        </View>

        {/* Direct Contact */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Reach Out Directly</Text>
          <TouchableOpacity
            style={styles.contactRow}
            onPress={() => Linking.openURL('tel:18004208873')}
          >
            <Ionicons name="call-outline" size={18} color="#183D30" />
            <Text style={styles.contactText}>Call Us: 1800-420-TURF</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.contactRow, { borderBottomWidth: 0 }]}
            onPress={() => Linking.openURL('mailto:support@boxcricket.com')}
          >
            <Ionicons name="mail-outline" size={18} color="#183D30" />
            <Text style={styles.contactText}>Email Us: support@boxcricket.com</Text>
          </TouchableOpacity>
        </View>

        {/* FAQs */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Frequently Asked Questions</Text>
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <TouchableOpacity
                key={item.q}
                style={styles.faqItem}
                activeOpacity={0.8}
                onPress={() => setOpenFaq(isOpen ? null : idx)}
              >
                <View style={styles.faqHeader}>
                  <Text style={styles.faqQ}>{item.q}</Text>
                  <Ionicons
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="#6B7280"
                  />
                </View>
                {isOpen && <Text style={styles.faqA}>{item.a}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Footer Terms Link (Link #2) */}
        <View style={styles.footer}>
          <Text style={styles.footerCopy}>©2026 All rights reserved by Box Cricket</Text>
          <TouchableOpacity onPress={() => router.push('/terms-service' as any)}>
            <Text style={styles.footerTermsLink}>Terms of Service</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#183D30' },
  content: { padding: 16, paddingBottom: 36, gap: 14 },
  heroTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },
  heroSub: { fontSize: 13, color: '#6B7280', lineHeight: 18, marginTop: -8 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#183D30', marginBottom: 10 },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#111827',
    marginBottom: 10,
  },
  agreeText: { fontSize: 12, color: '#6B7280', marginBottom: 12, lineHeight: 18 },
  inlineLink: { color: '#10B981', fontWeight: '700', textDecorationLine: 'underline' },
  sendBtn: {
    backgroundColor: '#183D30',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  sendBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  contactText: { fontSize: 13, fontWeight: '600', color: '#1F2937' },
  faqItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  faqQ: { flex: 1, fontSize: 13, fontWeight: '700', color: '#111827' },
  faqA: { fontSize: 12, color: '#4B5563', marginTop: 6, lineHeight: 18 },
  footer: { alignItems: 'center', gap: 6, marginTop: 6 },
  footerCopy: { fontSize: 11, color: '#9CA3AF' },
  footerTermsLink: { fontSize: 12, fontWeight: '700', color: '#10B981', textDecorationLine: 'underline' },
});
