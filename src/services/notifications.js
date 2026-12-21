import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Location from 'expo-location';
import * as Device from 'expo-device';
import api from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function getCurrentPushToken() {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  try {
    const tokenRes = await Notifications.getDevicePushTokenAsync();
    return tokenRes?.data || null;
  } catch {
    return null;
  }
}

export async function clearAppNotifications() {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.dismissAllNotificationsAsync();
    await Notifications.setBadgeCountAsync(0);
  } catch {
    // ignore if unsupported
  }
}

export async function setupAppPermissionsAndPush() {
  if (Platform.OS === 'web') return;

  // 1. Location permission for Tracking Maps
  try {
    await Location.requestForegroundPermissionsAsync();
  } catch {
    // ignore if unavailable
  }

  // 2. Notification permission + custom sound channel
  if (!Device.isDevice) return;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return;

  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync('amtechev-alerts-v2', {
        name: 'AMTECH EV Job Alerts',
        importance: 5, // AndroidImportance.MAX
        vibrationPattern: [0, 250, 250, 250],
        enableVibrate: true,
        lockscreenVisibility: 1, // AndroidNotificationVisibility.PUBLIC
        sound: 'notification.wav',
      });
    } catch {
      // Custom sound channel requires a development/production build (not Expo Go)
    }
  }

  try {
    const tokenRes = await Notifications.getDevicePushTokenAsync();
    if (tokenRes?.data) {
      await api.post('/v1/installer/fcm-token', { fcm_token: tokenRes.data });
    }
  } catch {
    // ignore if not logged in yet
  }
}

