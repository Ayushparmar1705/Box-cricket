import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export default function PaymentSuccessScreen() {
  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace('/bookings');
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#10B981" />
      <Text style={styles.text}>Payment verified! Opening your bookings...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  text: {
    marginTop: 14,
    fontSize: 15,
    fontWeight: '700',
    color: '#183D30',
    textAlign: 'center',
  },
});
