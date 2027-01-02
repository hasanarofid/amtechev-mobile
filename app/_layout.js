import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { COLORS } from '../src/styles/theme';
import { LanguageProvider } from '../src/i18n/translations';
import { setupAppPermissionsAndPush } from '../src/services/notifications';

export default function Layout() {
  const router = useRouter();
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    setupAppPermissionsAndPush();

    if (Platform.OS === 'web') return undefined;

    const openTarget = async (data) => {
      const targetId = data?.confirmation_id || data?.job_id;
      let role = 'installer';
      try {
        const raw = await AsyncStorage.getItem('user');
        if (raw) role = JSON.parse(raw)?.role || 'installer';
      } catch {
        // fallback to installer
      }

      if (role === 'admin' || role === 'installation_admin') {
        if ((data?.type === 'warranty_registration' || data?.type === 'warranty_inspection') && data?.warranty_id) {
          router.push({
            pathname: '/admin-warranty-detail',
            params: { type: data?.warranty_type || 'registration', id: String(data.warranty_id) },
          });
        } else if (targetId) {
          router.push({ pathname: '/admin-job-detail', params: { id: String(targetId) } });
        } else {
          router.push('/(tabs)/admin-alerts');
        }
        return;
      }

      if (role === 'finance_admin') {
        router.push('/(tabs)/admin-review');
        return;
      }

      if (targetId) {
        router.push({ pathname: '/notification-detail', params: { id: String(targetId) } });
      } else {
        router.push('/notifications');
      }
    };

    const receiveSub = Notifications.addNotificationReceivedListener((notification) => {
      const content = notification?.request?.content;
      if (!content) return;
      setBanner({
        title: content.title || 'New Notification',
        body: content.body || '',
        data: content.data || {},
      });
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      openTarget(response?.notification?.request?.content?.data);
    });

    return () => {
      receiveSub.remove();
      responseSub.remove();
    };
  }, [router]);

  useEffect(() => {
    if (!banner) return undefined;
    const timer = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(timer);
  }, [banner]);

  return (
    <LanguageProvider>
      <View style={styles.root}>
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
        <Stack.Screen name="admin-job-detail" options={{ headerShown: false }} />
        <Stack.Screen name="admin-warranty-detail" options={{ headerShown: false }} />
        <Stack.Screen name="site-inspection" options={{ headerShown: false }} />
        <Stack.Screen name="completion-report" options={{ headerShown: false }} />
        <Stack.Screen name="inspection-visits" options={{ headerShown: false }} />
        <Stack.Screen name="claim/auto-claim" options={{ headerShown: false }} />
        <Stack.Screen name="tracking-maps" options={{ headerShown: false }} />
        <Stack.Screen name="profile" options={{ headerShown: false }} />
      </Stack>

      {banner ? (
        <TouchableOpacity
          style={styles.banner}
          activeOpacity={0.9}
          onPress={async () => {
            const data = banner.data;
            setBanner(null);
            const targetId = data?.confirmation_id || data?.job_id;
            let role = 'installer';
            try {
              const raw = await AsyncStorage.getItem('user');
              if (raw) role = JSON.parse(raw)?.role || 'installer';
            } catch {
              // fallback
            }

            if (role === 'admin' || role === 'installation_admin') {
              if ((data?.type === 'warranty_registration' || data?.type === 'warranty_inspection') && data?.warranty_id) {
                router.push({
                  pathname: '/admin-warranty-detail',
                  params: { type: data?.warranty_type || 'registration', id: String(data.warranty_id) },
                });
              } else if (targetId) {
                router.push({ pathname: '/admin-job-detail', params: { id: String(targetId) } });
              } else {
                router.push('/(tabs)/admin-alerts');
              }
            } else if (role === 'finance_admin') {
              router.push('/(tabs)/admin-review');
            } else if (targetId) {
              router.push({ pathname: '/notification-detail', params: { id: String(targetId) } });
            } else {
              router.push('/notifications');
            }
          }}
        >
          <View style={styles.bannerHead}>
            <Text style={styles.bannerTag}>AMTECH EV · NEW ALERT</Text>
            <Text style={styles.bannerTag}>NOW</Text>
          </View>
          <Text style={styles.bannerTitle} numberOfLines={1}>
            {banner.title}
          </Text>
          {banner.body ? (
            <Text style={styles.bannerBody} numberOfLines={2}>
              {banner.body}
            </Text>
          ) : null}
          <Text style={styles.bannerCta}>Tap to open →</Text>
        </TouchableOpacity>
      ) : null}
      </View>
    </LanguageProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  banner: {
    position: 'absolute',
    top: 46,
    left: 14,
    right: 14,
    zIndex: 999,
    backgroundColor: COLORS.text,
    borderRadius: 16,
    padding: 14,
    gap: 4,
    ...Platform.select({
      default: { elevation: 10 },
      web: { boxShadow: '0 16px 36px rgba(20, 47, 64, 0.35)' },
    }),
  },
  bannerHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bannerTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8EE0AD',
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
  bannerBody: {
    fontSize: 13,
    color: '#DCE7EC',
    lineHeight: 18,
  },
  bannerCta: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8EE0AD',
    marginTop: 2,
  },
});
