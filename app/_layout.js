import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { COLORS } from '../src/styles/theme';
import { setupAppPermissionsAndPush } from '../src/services/notifications';

export default function Layout() {
  const router = useRouter();

  useEffect(() => {
    setupAppPermissionsAndPush();

    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const jobId = response?.notification?.request?.content?.data?.job_id;
      if (jobId) {
        router.push({ pathname: '/notification-detail', params: { id: String(jobId) } });
      } else {
        router.push('/notifications');
      }
    });
    return () => sub.remove();
  }, []);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="notifications" options={{ headerShown: false }} />
      <Stack.Screen name="notification-detail" options={{ headerShown: false }} />
      <Stack.Screen name="tracking-maps" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ headerShown: false }} />
    </Stack>
  );
}
