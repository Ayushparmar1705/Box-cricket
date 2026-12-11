import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TERMS_SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By downloading or using Box Cricket, you agree to be bound by these Terms of Service. If you do not agree, please do not use the app.',
  },
  {
    title: '2. Use of the App',
    body: 'Box Cricket is intended for personal turf discovery and slot booking. You must be at least 13 years old (or the legal age in your country) to use the app.',
  },
  {
    title: '3. Bookings & Cancellations',
    body: 'Arrive at least 10 minutes before your scheduled slot and share your booking ID (#BC) with turf staff at check-in. Cancellations can be requested from My Bookings prior to slot start time.',
  },
  {
    title: '4. Subscription & Billing',
    body: 'Turf owners may choose Starter, Pro Arena, or Enterprise plans. Paid plans renew unless cancelled before the end of the billing cycle.',
  },
  {
    title: '5. User Accounts',
    body: 'You are responsible for maintaining the confidentiality of your account credentials and for all bookings and actions under your account.',
  },
  {
    title: '6. User Content',
    body: 'You retain ownership of reviews and ratings you submit on Box Cricket, while granting us a license to display them on venue pages.',
  },
  {
    title: '7. Privacy Policy',
    body: 'Your privacy is important to us. We use your profile and booking records strictly to manage turf reservations, payments, and support.',
  },
  {
    title: '8. Termination',
    body: 'We reserve the right to suspend or terminate access at any time for conduct that violates these Terms of Service.',
  },
  {
    title: '9. Limitation of Liability',
    body: 'Box Cricket is not liable for indirect, incidental, or consequential damages arising out of on-ground play or third-party venue operations.',
  },
  {
    title: '10. Governing Law',
    body: 'These Terms shall be governed by and construed in accordance with the laws of India.',
  },
  {
    title: '11. Changes to Terms',
    body: 'We may modify these Terms at any time. Continued use after changes indicates acceptance of the updated Terms.',
  },
  {
    title: '12. Contact Us',
    body: 'Questions about these Terms? Contact us at support@boxcricket.com.',
  },
];

export default function TermsServiceScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#183D30" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms of Service</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.badge}>
          <Ionicons name="shield-checkmark" size={14} color="#065F46" />
          <Text style={styles.badgeText}>Last update: 11 December, 2026</Text>
        </View>

        <Text style={styles.title}>Terms of Service</Text>
        <Text style={styles.intro}>
          These terms outline your rights and responsibilities when using Box Cricket. Please take a moment to read them before getting started.
        </Text>

        {TERMS_SECTIONS.map((sec) => (
          <View key={sec.title} style={styles.section}>
            <Text style={styles.secTitle}>{sec.title}</Text>
            <Text style={styles.secBody}>{sec.body}</Text>
          </View>
        ))}

        <View style={styles.footer}>
          <Text style={styles.footerCopy}>©2026 All rights reserved by Box Cricket</Text>
          <TouchableOpacity onPress={() => router.push('/support' as any)}>
            <Text style={styles.footerLink}>Need Help? Contact Support</Text>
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
  content: { padding: 18, paddingBottom: 36 },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#065F46' },
  title: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 6 },
  intro: { fontSize: 13, color: '#4B5563', lineHeight: 20, marginBottom: 18 },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  secTitle: { fontSize: 14, fontWeight: '700', color: '#183D30', marginBottom: 4 },
  secBody: { fontSize: 13, color: '#4B5563', lineHeight: 19 },
  footer: {
    marginTop: 14,
    alignItems: 'center',
    gap: 6,
  },
  footerCopy: { fontSize: 11, color: '#9CA3AF' },
  footerLink: { fontSize: 12, fontWeight: '700', color: '#10B981' },
});
