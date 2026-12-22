import React, { useCallback, useEffect, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useFocusEffect, useRouter } from 'expo-router';
import Select2FilterBar from '../src/components/Select2FilterBar';
import api from '../src/services/api';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';
import { matchesDateFilter } from '../src/utils/format';

const TYPE_BADGE = {
  job: { label: 'JOB', bg: '#E4EFF8', color: '#1C6090' },
  claim: { label: 'CLAIM', bg: COLORS.warningBg, color: COLORS.warning },
  payment: { label: 'PAYMENT', bg: COLORS.mint, color: COLORS.primary },
};

export default function NotificationsScreen() {
  const router = useRouter();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread' | 'job' | 'claim' | 'payment'
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState({ month: '', from: '', to: '' });

  const fetchNotifications = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await api.get('/v1/installer/notifications');
      setJobs(res.data?.data || []);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchNotifications(false);
    }, [fetchNotifications])
  );

  useEffect(() => {
    fetchNotifications(true);
    if (Platform.OS === 'web') return undefined;
    const sub = Notifications.addNotificationReceivedListener(() => {
      fetchNotifications(false);
    });
    return () => sub.remove();
  }, [fetchNotifications]);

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
            <Text style={styles.headerTitle}>Notifications</Text>
          </View>

          <View style={styles.filterBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {[
                { key: 'all', label: `All (${jobs.length})` },
                { key: 'unread', label: `Unread (${jobs.filter((j) => !j.is_read).length})` },
                { key: 'job', label: `Jobs (${jobs.filter((j) => (j.notification_type || 'job') === 'job').length})` },
                { key: 'claim', label: `Claims (${jobs.filter((j) => j.notification_type === 'claim').length})` },
                { key: 'payment', label: `Payments (${jobs.filter((j) => j.notification_type === 'payment').length})` },
              ].map((tab) => {
                const active = filter === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.filterBtn, active && styles.filterBtnActive]}
                    onPress={() => setFilter(tab.key)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <Select2FilterBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search job ref #, customer..."
            dateFilter={dateFilter}
            onDateChange={setDateFilter}
          />

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {loading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.emptySub}>Loading notifications...</Text>
              </View>
            ) : jobs.length === 0 ? (
              <View style={styles.centerBox}>
                <Ionicons name="notifications-off-outline" size={36} color={COLORS.muted} />
                <Text style={styles.emptyTitle}>No notifications yet</Text>
                <Text style={styles.emptySub}>Assigned installation jobs will appear here.</Text>
              </View>
            ) : (
              jobs
                .filter((job) => {
                  const nType = job.notification_type || 'job';
                  if (filter === 'unread' && job.is_read) return false;
                  if ((filter === 'job' || filter === 'claim' || filter === 'payment') && nType !== filter) return false;
                  if (!matchesDateFilter(job.created_at || job.installation_date, dateFilter)) return false;
                  const q = search.trim().toLowerCase();
                  if (!q) return true;
                  return `${job.ref_no || ''} ${job.customer_name || ''} ${job.title || ''} ${job.message || ''}`
                    .toLowerCase()
                    .includes(q);
                })
                .map((job) => {
                  const nType = job.notification_type || 'job';
                  const typeMeta = TYPE_BADGE[nType] || TYPE_BADGE.job;
                  return (
                <TouchableOpacity
                  key={`${nType}-${job.claim_id || job.id}`}
                  style={[styles.card, !job.is_read && styles.cardUnread]}
                  activeOpacity={0.85}
                  onPress={async () => {
                    if (nType === 'claim') {
                      router.push('/(tabs)/history');
                      return;
                    }
                    if (nType === 'payment') {
                      router.push('/(tabs)/payments');
                      return;
                    }
                    if (!job.is_read) {
                      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, is_read: true } : j)));
                      api.post(`/v1/installer/notifications/${job.id}/read`).catch(() => {});
                    }
                    router.push({ pathname: '/notification-detail', params: { id: job.id } });
                  }}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                      <View style={[styles.badge, { backgroundColor: typeMeta.bg }]}>
                        <Text style={[styles.badgeText, { color: typeMeta.color }]}>
                          {typeMeta.label}
                        </Text>
                      </View>
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>
                          {!job.is_read ? 'NEW · ' : ''}
                          {job.operational_status ? job.operational_status.toUpperCase() : 'ASSIGNED'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.timeText}>
                      {job.installation_date ? String(job.installation_date).slice(0, 10) : ''}
                    </Text>
                  </View>
                  <Text style={styles.cardTitle}>
                    #{job.reference_number} · {job.customer_name}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={2}>
                    {job.installation_address}
                  </Text>
                  <Text style={styles.tapHint}>Tap to view job details →</Text>
                </TouchableOpacity>
                  );
                })
            )}
          </ScrollView>
        </View>
      </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: SPACING.l,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  filterBar: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.l,
    paddingVertical: 12,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  content: { padding: SPACING.l, gap: 14 },
  centerBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 13, color: COLORS.textLight, textAlign: 'center' },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 6,
  },
  cardUnread: { borderLeftWidth: 4, borderLeftColor: COLORS.primary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    backgroundColor: COLORS.mint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  timeText: { fontSize: 12, color: COLORS.textLight, fontWeight: '600' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  cardSub: { fontSize: 13, color: COLORS.textLight, lineHeight: 19 },
  tapHint: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginTop: 4 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  detailList: { gap: 10 },
  detailRow: { gap: 2 },
  detailLabel: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  detailValue: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  primaryBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
