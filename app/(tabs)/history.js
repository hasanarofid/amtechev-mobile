import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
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
import ModernDateFilter from '../../src/components/ModernDateFilter';
import { installerService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

const STATUS_META = {
  submitted: { label: 'Submitted', bg: COLORS.warningBg, color: COLORS.warning },
  under_review: { label: 'Under review', bg: COLORS.warningBg, color: COLORS.warning },
  approved: { label: 'Approved', bg: '#E4EFF8', color: '#1C6090' },
  paid: { label: 'Paid', bg: COLORS.mint, color: COLORS.primary },
  rejected: { label: 'Action required', bg: COLORS.dangerBg, color: COLORS.danger },
  revision_required: { label: 'Action required', bg: COLORS.dangerBg, color: COLORS.danger },
};

export default function ClaimsHistoryScreen() {
  const router = useRouter();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateFilter, setDateFilter] = useState({ month: '', from: '', to: '' });

  const loadClaims = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const params = {};
      if (dateFilter.from && dateFilter.to) {
        params.from = dateFilter.from;
        params.to = dateFilter.to;
      } else if (dateFilter.month) {
        params.month = dateFilter.month;
      }
      const res = await installerService.getClaims(params);
      setClaims(res.data?.claims || []);
    } catch (_e) {
      setClaims([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dateFilter]);

  useEffect(() => {
    loadClaims(false);
  }, [loadClaims]);

  useFocusEffect(
    useCallback(() => {
      loadClaims(true);
    }, [loadClaims])
  );

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const sub = Notifications.addNotificationReceivedListener(() => {
      loadClaims(true);
    });
    return () => sub.remove();
  }, [loadClaims]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Claim history</Text>
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => router.push('/notifications')}
                style={styles.iconBtn}
                accessibilityLabel="Notifications"
              >
                <Ionicons name="notifications-outline" size={20} color={COLORS.text} />
                <View style={styles.bellDot} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/profile')}
                style={styles.avatarBtn}
                accessibilityLabel="Profile"
              >
                <Text style={styles.avatarText}>AR</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadClaims(true)}
                tintColor={COLORS.primary}
                colors={[COLORS.primary]}
              />
            }
          >
            <ModernDateFilter value={dateFilter} onChange={setDateFilter} />

            {loading ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="large" color={COLORS.primary} />
              </View>
            ) : claims.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="receipt-outline" size={32} color={COLORS.textLight} />
                <Text style={styles.emptyTitle}>No claims found</Text>
                <Text style={styles.emptySub}>
                  Claims you submit will appear here with real-time approval status.
                </Text>
              </View>
            ) : (
              claims.map((claim) => {
                const badge = STATUS_META[claim.status] || STATUS_META.submitted;
                const refNo = claim.confirmation?.confirmation_number || claim.claim_number;
                const customer = claim.confirmation?.customer_name || 'Customer';
                const dateStr = claim.created_at
                  ? new Date(claim.created_at).toLocaleDateString('en-MY', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })
                  : '';

                return (
                  <View key={claim.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.refText}>#{refNo}</Text>
                      <Text style={styles.amountText}>
                        RM{Number(claim.total_amount || 0).toFixed(2)}
                      </Text>
                    </View>
                    <Text style={styles.customerName}>{customer}</Text>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
                    </View>
                    {dateStr ? <Text style={styles.metaText}>Submitted on {dateStr}</Text> : null}
                    {claim.rejection_reason ? (
                      <Text style={{ fontSize: 13, color: COLORS.danger, fontWeight: '500' }}>
                        {claim.rejection_reason}
                      </Text>
                    ) : null}
                  </View>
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
  shell: { flex: 1, width: '100%', maxWidth: 430, backgroundColor: COLORS.background },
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
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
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
    borderColor: COLORS.white,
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
  avatarText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  content: { padding: SPACING.l, gap: 16 },
  centerState: { paddingVertical: 40, alignItems: 'center' },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', lineHeight: 20 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 8,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refText: { fontSize: 17, color: COLORS.text },
  amountText: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  customerName: { fontSize: 17, fontWeight: '600', color: COLORS.text },
  metaText: { fontSize: 14, color: COLORS.textLight },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  badgeText: { fontSize: 12, fontWeight: '600' },
});
