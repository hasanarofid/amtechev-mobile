import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useFocusEffect, useRouter } from 'expo-router';
import ModernAlert from '../../src/components/ModernAlert';
import { useTranslation } from '../../src/i18n/translations';
import api, { installerService } from '../../src/services/api';
import { getOfflineQueue, syncOfflineQueue } from '../../src/services/offlineQueue';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

export default function HomeScreen() {
  const { lang, toggleLang, t } = useTranslation();
  const [user, setUser] = useState(null);
  const [readyToClaim, setReadyToClaim] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [syncingOffline, setSyncingOffline] = useState(false);
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);

  const checkAndSyncOffline = useCallback(async (manual = false) => {
    const queue = await getOfflineQueue();
    setPendingOfflineCount(queue.length);
    if (queue.length === 0) return;
    setSyncingOffline(true);
    try {
      const res = await syncOfflineQueue(installerService);
      setPendingOfflineCount(res.remaining);
      if (manual && res.synced > 0) {
        setAlertState({
          visible: true,
          title: t('sync_done_title'),
          message: t('sync_done_msg'),
        });
      }
    } finally {
      setSyncingOffline(false);
    }
  }, [t]);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await api.get('/v1/installer/notifications');
      setUnreadCount(Number(res.data?.unread_count || 0));
    } catch (_e) {
      // Ignore transient network errors
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchUnreadCount();
      checkAndSyncOffline(false);
    }, [fetchUnreadCount, checkAndSyncOffline])
  );

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const sub = Notifications.addNotificationReceivedListener(() => {
      fetchUnreadCount();
    });
    return () => sub.remove();
  }, [fetchUnreadCount]);

  const loadHome = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage('');

    try {
      const [response] = await Promise.all([
        installerService.getHome(),
        fetchUnreadCount(),
      ]);
      setUser(response.data?.user || null);
      setReadyToClaim(response.data?.stats?.ready_to_claim ?? 0);
    } catch (error) {
      if (error?.response?.status === 401) {
        await AsyncStorage.removeItem('token');
        router.replace('/');
        return;
      }
      setErrorMessage('Unable to load your jobs right now. Pull down to retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router, fetchUnreadCount]);

  useEffect(() => {
    loadHome(false);
  }, [loadHome]);

  const firstName = user?.first_name || 'Installer';
  const initials = (user?.name || 'AR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const readyLabel =
    readyToClaim === 1
      ? `1 ${t('ready_to_claim_singular')}`
      : `${readyToClaim} ${t('ready_to_claim_plural')}`;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{t('tab_home')}</Text>
            <View style={styles.headerRight}>
              <TouchableOpacity
                onPress={toggleLang}
                style={styles.langPill}
                accessibilityLabel="Switch language"
              >
                <Text style={styles.langPillText}>{lang === 'bm' ? 'BM' : 'EN'}</Text>
              </TouchableOpacity>
              <Image
                source={require('../../src/assets/logo-amtech-header.png')}
                style={styles.headerLogo}
                resizeMode="contain"
              />
              <TouchableOpacity
                onPress={() => router.push('/notifications')}
                style={styles.iconBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Notifications"
              >
                <Ionicons name="notifications-outline" size={20} color={COLORS.text} />
                {unreadCount > 0 ? (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/profile')}
                style={styles.avatarBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Profile"
              >
                <Text style={styles.avatarText}>{initials}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading your workspace...</Text>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadHome(true)}
                  tintColor={COLORS.primary}
                  colors={[COLORS.primary]}
                />
              }
            >
              <View style={styles.greeting}>
                <Text style={styles.greetingTitle}>{t('hello')}, {firstName}</Text>
                <Text style={styles.greetingSub}>{t('home_subtitle')}</Text>
              </View>

              {pendingOfflineCount > 0 ? (
                <TouchableOpacity
                  style={styles.offlineBanner}
                  disabled={syncingOffline}
                  onPress={() => checkAndSyncOffline(true)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="cloud-upload-outline" size={20} color="#B45309" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.offlineTitle}>
                      {t('pending_sync_title')} ({pendingOfflineCount})
                    </Text>
                    <Text style={styles.offlineSub}>
                      {pendingOfflineCount} {t('pending_sync_sub')}
                    </Text>
                  </View>
                  <Text style={styles.offlineCta}>
                    {syncingOffline ? t('syncing') : t('sync_now')}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {errorMessage ? (
                <TouchableOpacity
                  style={styles.errorBanner}
                  onPress={() => loadHome(false)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="alert-circle" size={20} color={COLORS.danger} />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                style={styles.heroCard}
                activeOpacity={0.88}
                onPress={() => router.push('/claim/select-job')}
              >
                <Ionicons name="add-circle-outline" size={32} color={COLORS.white} />
                <Text style={styles.heroTitle}>{t('submit_new_claim')}</Text>
                <Text style={styles.heroDesc}>
                  {t('submit_new_claim_desc')}
                </Text>
                <View style={styles.heroCta}>
                  <Text style={styles.heroCtaText}>{t('get_started')}</Text>
                  <Ionicons name="chevron-forward" size={22} color={COLORS.white} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                activeOpacity={0.8}
                onPress={() => router.push('/inspection-visits')}
              >
                <Ionicons name="build-outline" size={26} color={COLORS.primary} />
                <View style={styles.actionBody}>
                  <Text style={styles.actionTitle}>Charger Inspection (RM150)</Text>
                  <Text style={styles.actionSub}>Fault inspection &amp; flat RM150 claim (no transport)</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                activeOpacity={0.8}
                onPress={() => router.push('/(tabs)/history')}
              >
                <Ionicons name="receipt-outline" size={26} color={COLORS.primary} />
                <View style={styles.actionBody}>
                  <Text style={styles.actionTitle}>{t('claim_history')}</Text>
                  <Text style={styles.actionSub}>{t('claim_history_desc')}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                activeOpacity={0.8}
                onPress={() => router.push('/(tabs)/payments')}
              >
                <Ionicons name="wallet-outline" size={26} color={COLORS.primary} />
                <View style={styles.actionBody}>
                  <Text style={styles.actionTitle}>{t('payment_history')}</Text>
                  <Text style={styles.actionSub}>{t('payment_history_desc')}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
              </TouchableOpacity>

              <View style={styles.infoBanner}>
                <Ionicons name="checkmark-circle-outline" size={24} color={COLORS.primary} />
                <Text style={styles.infoBannerText}>{readyLabel}</Text>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
      <ModernAlert
        visible={alertState.visible}
        tone="info"
        title={alertState.title}
        message={alertState.message}
        onConfirm={() => setAlertState({ visible: false, title: '', message: '' })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  viewport: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? COLORS.canvas : COLORS.background,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 960,
    backgroundColor: COLORS.background,
    ...Platform.select({
      web: {
        boxShadow: '0 12px 36px rgba(20, 47, 64, 0.08)',
      },
    }),
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.l,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 31,
    color: COLORS.text,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerLogo: {
    width: 108,
    height: 28,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.divider,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E11D48',
    borderWidth: 1.5,
  },
  bellBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C2DEC9',
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: SPACING.l,
  },
  loadingText: {
    fontSize: 15,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  content: {
    paddingTop: SPACING.l,
    paddingBottom: 28,
    paddingHorizontal: SPACING.l,
    gap: 18,
  },
  greeting: {
    gap: 4,
  },
  greetingTitle: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 38,
    color: COLORS.text,
  },
  greetingSub: {
    fontSize: 17,
    fontWeight: '400',
    lineHeight: 24,
    color: COLORS.textLight,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADIUS.m,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.danger,
  },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 22,
    gap: 14,
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: '700',
    lineHeight: 32,
    color: COLORS.white,
  },
  heroDesc: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 23,
    color: '#E4F1E8',
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  heroCtaText: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.white,
  },
  actionCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  actionBody: {
    flex: 1,
    gap: 3,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 25,
    color: COLORS.text,
  },
  actionSub: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    color: COLORS.textLight,
  },
  infoBanner: {
    backgroundColor: COLORS.mint,
    borderRadius: RADIUS.l,
    padding: SPACING.m,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 21,
    color: COLORS.primary,
  },
  langPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.mint,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  langPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  offlineBanner: {
    backgroundColor: COLORS.warningBg,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.warning,
    padding: SPACING.m,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  offlineTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.warning,
  },
  offlineSub: {
    fontSize: 12,
    color: COLORS.text,
  },
  offlineCta: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
