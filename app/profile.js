import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import ModernAlert from '../src/components/ModernAlert';
import { useTranslation } from '../src/i18n/translations';
import { authService } from '../src/services/api';
import { clearAppNotifications, getCurrentPushToken } from '../src/services/notifications';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { lang, setLang, t } = useTranslation();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [cacheNotice, setCacheNotice] = useState(false);

  useEffect(() => {
    authService
      .getProfile()
      .then((res) => {
        setUser(res.data?.user || null);
        setProfile(res.data?.profile || null);
      })
      .catch(async () => {
        const raw = await AsyncStorage.getItem('user');
        if (raw) {
          try {
            setUser(JSON.parse(raw));
          } catch (_e) {
            // Ignore invalid JSON
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const performLogout = async () => {
    setConfirmLogout(false);
    try {
      const fcmToken = await getCurrentPushToken();
      await authService.logout(fcmToken ? { fcm_token: fcmToken } : {});
    } catch (_e) {
      // Ignore network failure during logout cleanup
    } finally {
      await clearAppNotifications();
      await AsyncStorage.clear();
      router.replace('/');
    }
  };

  const handleClearCache = async () => {
    const token = await AsyncStorage.getItem('token');
    const rawUser = await AsyncStorage.getItem('user');
    await clearAppNotifications();
    await AsyncStorage.clear();
    if (token) await AsyncStorage.setItem('token', token);
    if (rawUser) await AsyncStorage.setItem('user', rawUser);
    setCacheNotice(true);
  };

  const displayName = user?.name || 'Installer';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const roleLabel = (user?.role || 'installer').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="chevron-back" size={24} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('profile_title')}</Text>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={styles.heroCard}>
                <View style={styles.avatarLg}>
                  <Text style={styles.avatarLgText}>{initials}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroName}>{displayName}</Text>
                  <Text style={styles.heroRole}>
                    {roleLabel} · {user?.phone || user?.email || '-'}
                  </Text>
                  {profile?.coverage_area ? (
                    <Text style={styles.heroCoverage}>Coverage: {profile.coverage_area}</Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.kicker}>{t('lang_label').toUpperCase()}</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    style={[
                      styles.logoutBtn,
                      {
                        flex: 1,
                        marginBottom: 0,
                        borderColor: lang === 'bm' ? COLORS.primary : COLORS.border,
                        backgroundColor: lang === 'bm' ? COLORS.mint : COLORS.white,
                      },
                    ]}
                    onPress={() => setLang('bm')}
                  >
                    <Text style={{ fontWeight: '700', color: lang === 'bm' ? COLORS.primary : COLORS.text }}>
                      Bahasa Melayu
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.logoutBtn,
                      {
                        flex: 1,
                        marginBottom: 0,
                        borderColor: lang === 'en' ? COLORS.primary : COLORS.border,
                        backgroundColor: lang === 'en' ? COLORS.mint : COLORS.white,
                      },
                    ]}
                    onPress={() => setLang('en')}
                  >
                    <Text style={{ fontWeight: '700', color: lang === 'en' ? COLORS.primary : COLORS.text }}>
                      English
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.kicker}>{t('payout_bank')}</Text>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{t('bank')}</Text>
                  <Text style={styles.rowVal}>{profile?.bank_name || t('not_set')}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{t('account_no')}</Text>
                  <Text style={styles.rowVal}>{profile?.bank_account_number || t('not_set')}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{t('holder')}</Text>
                  <Text style={styles.rowVal}>{profile?.bank_account_holder || displayName}</Text>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.kicker}>{t('account_status')}</Text>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{t('email')}</Text>
                  <Text style={styles.rowVal}>{user?.email || '-'}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.logoutBtn, { borderColor: COLORS.border, marginBottom: 10 }]}
                activeOpacity={0.85}
                onPress={handleClearCache}
              >
                <Ionicons name="trash-outline" size={20} color={COLORS.text} />
                <Text style={[styles.logoutText, { color: COLORS.text }]}>{t('clear_cache')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.logoutBtn}
                activeOpacity={0.85}
                onPress={() => setConfirmLogout(true)}
              >
                <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
                <Text style={styles.logoutText}>{t('logout')}</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </View>

      <ModernAlert
        visible={confirmLogout}
        tone="danger"
        title="Log out"
        message="Are you sure you want to log out? Local cache and push notifications for this account will be cleared."
        confirmText="Log out"
        cancelText="Cancel"
        onConfirm={performLogout}
        onCancel={() => setConfirmLogout(false)}
      />

      <ModernAlert
        visible={cacheNotice}
        tone="success"
        title="Cache Cleared"
        message="Local storage cache and notification tray badges have been cleared."
        confirmText="OK"
        onConfirm={() => setCacheNotice(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.white },
  viewport: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? COLORS.canvas : COLORS.background,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.l,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  backBtn: { padding: 2 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: SPACING.l, gap: 18 },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarLg: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLgText: { fontSize: 20, fontWeight: '700', color: COLORS.white },
  heroName: { fontSize: 19, fontWeight: '700', color: COLORS.white },
  heroRole: { fontSize: 13, color: '#D6EEE0', marginTop: 2 },
  heroCoverage: { fontSize: 12, color: '#B8DFC8', marginTop: 2 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 12,
  },
  kicker: { fontSize: 12, fontWeight: '700', color: COLORS.textLight },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { fontSize: 15, color: COLORS.textLight },
  rowVal: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  badgeGreen: {
    backgroundColor: COLORS.mint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeGreenText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  logoutBtn: {
    minHeight: 54,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { fontSize: 16, fontWeight: '600', color: COLORS.danger },
});
