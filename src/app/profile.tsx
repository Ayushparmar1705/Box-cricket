import BottomNavbar from '@/components/BottomNavbar';
import { updateProfile } from '@/services/authService';
import { clearAuthData } from '@/utils/auth';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SavedTurf {
  id: number | string;
  venue_name: string;
  address?: string;
}

export default function ProfileScreen() {
  const [userData, setUserData] = useState<any>(null);
  const [savedTurfs, setSavedTurfs] = useState<SavedTurf[]>([]);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [notifPrefs, setNotifPrefs] = useState({
    bookingUpdates: true,
    matchReminders: true,
    offersAndDeals: false,
  });

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem('userData')
      .then((stored) => {
        if (stored && isMounted) {
          setUserData(JSON.parse(stored));
        }
      })
      .catch((e) => console.warn('Failed to load user data', e));

    AsyncStorage.getItem('saved_turfs')
      .then((stored) => {
        if (stored && isMounted) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) setSavedTurfs(parsed);
        }
      })
      .catch(() => {});

    AsyncStorage.getItem('notification_prefs')
      .then((stored) => {
        if (stored && isMounted) {
          setNotifPrefs((prev) => ({ ...prev, ...JSON.parse(stored) }));
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  const openSavedTurfs = async () => {
    try {
      const stored = await AsyncStorage.getItem('saved_turfs');
      setSavedTurfs(stored ? JSON.parse(stored) : []);
    } catch {
      setSavedTurfs([]);
    }
    setShowSavedModal(true);
  };

  const removeSavedTurf = async (id: number | string) => {
    const next = savedTurfs.filter((t) => String(t.id) !== String(id));
    setSavedTurfs(next);
    await AsyncStorage.setItem('saved_turfs', JSON.stringify(next)).catch(() => {});
  };

  const toggleNotifPref = async (key: keyof typeof notifPrefs) => {
    const next = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(next);
    await AsyncStorage.setItem('notification_prefs', JSON.stringify(next)).catch(() => {});
  };

  const openEditProfile = () => {
    setEditName(userName);
    setEditPhone(userPhone);
    setShowEditModal(true);
  };

  const saveEditProfile = async () => {
    const trimmedName = editName.trim();
    const trimmedPhone = editPhone.trim();
    if (!trimmedName) {
      Alert.alert('Invalid Name', 'Name cannot be empty.');
      return;
    }

    try {
      await updateProfile({
        name: trimmedName,
        phone: trimmedPhone || undefined,
      });

      const updated = userData?.user
        ? { ...userData, user: { ...userData.user, name: trimmedName, phone: trimmedPhone } }
        : { ...(userData || {}), name: trimmedName, phone: trimmedPhone };
      setUserData(updated);
      await AsyncStorage.setItem('userData', JSON.stringify(updated)).catch(() => {});
      setShowEditModal(false);
      Alert.alert('Profile Updated', 'Your profile details have been saved.');
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Could not update profile.');
    }
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out of Box Cricket?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await clearAuthData();
          router.replace('/login');
        },
      },
    ]);
  };

  const userName =
    userData?.user?.name || userData?.name || userData?.username || 'Box Cricket Player';
  const userPhone = userData?.user?.phone || userData?.phone || '+91 98765 43210';
  const userEmail = userData?.user?.email || userData?.email || 'player@boxcricket.com';
  const userRole = userData?.user?.role || userData?.role || 'PLAYER';

  const menuItems = [
    {
      icon: 'calendar-outline' as const,
      title: 'My Bookings',
      subtitle: 'View upcoming & past games',
      onPress: () => router.push('/bookings'),
    },
    {
      icon: 'heart-outline' as const,
      title: 'Saved Turfs',
      subtitle: `${savedTurfs.length} favorite venue${savedTurfs.length === 1 ? '' : 's'}`,
      onPress: openSavedTurfs,
    },
    {
      icon: 'notifications-outline' as const,
      title: 'Notifications',
      subtitle: 'Match updates & offers',
      onPress: () => setShowNotifModal(true),
    },
    {
      icon: 'help-circle-outline' as const,
      title: 'Help & Support',
      subtitle: 'FAQs, contact turf admin',
      onPress: () => router.push('/support' as any),
    },
    {
      icon: 'shield-checkmark-outline' as const,
      title: 'Privacy & Terms',
      subtitle: 'Terms of service & booking rules',
      onPress: () => router.push('/terms-service' as any),
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Profile</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* User Info Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitials}>
              {userName.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{userName}</Text>
            <Text style={styles.userPhone}>{userPhone}</Text>
            <Text style={styles.userEmail}>{userEmail}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{userRole}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.editIconBtn} onPress={openEditProfile}>
            <Ionicons name="create-outline" size={18} color="#183D30" />
          </TouchableOpacity>
        </View>

        {/* Menu Section */}
        <View style={styles.menuSection}>
          {menuItems.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={item.onPress}
            >
              <View style={styles.menuIconBox}>
                <Ionicons name={item.icon} size={20} color="#183D30" />
              </View>
              <View style={styles.menuTextBox}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#C7C7CC" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.8} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color="#DC2626" style={{ marginRight: 8 }} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Box Cricket App · v1.0.0</Text>
      </ScrollView>

      {/* Saved Turfs Modal */}
      <Modal
        visible={showSavedModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSavedModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Saved Turfs</Text>
              <TouchableOpacity onPress={() => setShowSavedModal(false)}>
                <Ionicons name="close" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {savedTurfs.length === 0 ? (
              <View style={styles.emptyModalBox}>
                <Ionicons name="heart-outline" size={40} color="#D1D5DB" />
                <Text style={styles.emptyModalText}>
                  No saved turfs yet. Tap the heart icon on any turf on Home to save it here.
                </Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 320 }}>
                {savedTurfs.map((turf) => (
                  <View key={String(turf.id)} style={styles.savedRow}>
                    <TouchableOpacity
                      style={{ flex: 1 }}
                      onPress={() => {
                        setShowSavedModal(false);
                        router.push({
                          pathname: '/Venuedetails',
                          params: { id: String(turf.id) },
                        });
                      }}
                    >
                      <Text style={styles.savedTitle}>{turf.venue_name}</Text>
                      {!!turf.address && (
                        <Text style={styles.savedAddress} numberOfLines={1}>
                          {turf.address}
                        </Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.removeFavBtn}
                      onPress={() => removeSavedTurf(turf.id)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Notifications Modal */}
      <Modal
        visible={showNotifModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNotifModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Notification Preferences</Text>
              <TouchableOpacity onPress={() => setShowNotifModal(false)}>
                <Ionicons name="close" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.prefRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.prefTitle}>Booking Confirmations</Text>
                <Text style={styles.prefSub}>Instant payment & slot confirmation alerts</Text>
              </View>
              <Switch
                value={notifPrefs.bookingUpdates}
                onValueChange={() => toggleNotifPref('bookingUpdates')}
                trackColor={{ false: '#D1D5DB', true: '#10B981' }}
              />
            </View>
            <View style={styles.prefRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.prefTitle}>Match Reminders</Text>
                <Text style={styles.prefSub}>Reminders 1 hour before your slot time</Text>
              </View>
              <Switch
                value={notifPrefs.matchReminders}
                onValueChange={() => toggleNotifPref('matchReminders')}
                trackColor={{ false: '#D1D5DB', true: '#10B981' }}
              />
            </View>
            <View style={[styles.prefRow, { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.prefTitle}>Offers & Deals</Text>
                <Text style={styles.prefSub}>Off-peak turf discounts & tournament news</Text>
              </View>
              <Switch
                value={notifPrefs.offersAndDeals}
                onValueChange={() => toggleNotifPref('offersAndDeals')}
                trackColor={{ false: '#D1D5DB', true: '#10B981' }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Privacy & Terms Modal */}
      <Modal
        visible={showTermsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTermsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Privacy & Terms</Text>
              <TouchableOpacity onPress={() => setShowTermsModal(false)}>
                <Ionicons name="close" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 300 }}>
              <Text style={styles.termsHeading}>Booking & Gate Entry</Text>
              <Text style={styles.termsBody}>
                • Arrive at least 10 minutes before your scheduled slot.{'\n'}
                • Share your booking ID (#BC) with turf staff at check-in.
              </Text>
              <Text style={styles.termsHeading}>Cancellation Policy</Text>
              <Text style={styles.termsBody}>
                • Cancellations can be requested directly from the My Bookings screen before match start.{'\n'}
                • Refunds follow the respective venue&apos;s cancellation rules.
              </Text>
              <Text style={styles.termsHeading}>Data Privacy</Text>
              <Text style={styles.termsBody}>
                • Your contact details and booking history are used only to manage turf reservations, payments, and gate check-in.
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Ionicons name="close" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={styles.textInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter your name"
            />
            <Text style={styles.inputLabel}>Phone Number</Text>
            <TextInput
              style={styles.textInput}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="Enter phone number"
              keyboardType="phone-pad"
            />
            <TouchableOpacity style={styles.saveProfileBtn} onPress={saveEditProfile}>
              <Text style={styles.saveProfileBtnText}>Save Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Bottom Navbar */}
      <BottomNavbar activeTab="profile" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#183D30',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#183D30',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#183D30',
  },
  userPhone: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  userEmail: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 1,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 6,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#065F46',
  },
  menuSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuTextBox: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  menuSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 16,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#DC2626',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#9CA3AF',
  },
  editIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#183D30',
  },
  emptyModalBox: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyModalText: {
    marginTop: 10,
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 10,
  },
  savedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#183D30',
  },
  savedAddress: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  removeFavBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 12,
  },
  prefTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  prefSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  termsHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#183D30',
    marginTop: 10,
    marginBottom: 4,
  },
  termsBody: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
    marginTop: 8,
  },
  textInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
  },
  saveProfileBtn: {
    marginTop: 16,
    backgroundColor: '#183D30',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveProfileBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
