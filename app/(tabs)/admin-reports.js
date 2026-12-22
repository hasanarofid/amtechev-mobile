import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import ModernDateFilter from '../../src/components/ModernDateFilter';
import { adminService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';
import { getInitials } from '../../src/utils/format';

const PERIODS = [
  { key: 'all', label: 'All Time' },
  { key: 'month', label: 'This Month' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'today', label: 'Today' },
];

function getPeriodParams(periodKey, customDate) {
  if (customDate?.from && customDate?.to) {
    return { from: customDate.from, to: customDate.to };
  }
  if (customDate?.month) {
    const [y, m] = customDate.month.split('-').map(Number);
    const first = `${y}-${String(m).padStart(2, '0')}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const last = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return { from: first, to: last };
  }
  const now = new Date();
  const toIso = (d) => d.toISOString().slice(0, 10);
  if (periodKey === 'today') {
    const t = toIso(now);
    return { from: t, to: t };
  }
  if (periodKey === '7d') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    return { from: toIso(start), to: toIso(now) };
  }
  if (periodKey === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: toIso(start), to: toIso(now) };
  }
  return {};
}

export default function AdminReportsScreen() {
  const router = useRouter();
  const [initials, setInitials] = useState('MA');
  const [userName, setUserName] = useState('Master Admin');
  const [period, setPeriod] = useState('all');
  const [customDate, setCustomDate] = useState({ month: '', from: '', to: '' });
  const [summary, setSummary] = useState(null);
  const [installers, setInstallers] = useState([]);
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('user').then((raw) => {
      if (!raw) return;
      try {
        const u = JSON.parse(raw);
        if (u?.name) setUserName(u.name);
        setInitials(getInitials(u?.name, 'MA'));
      } catch {
        // keep default
      }
    });
  }, []);

  const loadReports = useCallback(
    async (isRefresh = false) => {
      if (!isRefresh && !summary) setLoading(true);
      try {
        const res = await adminService.getReports(getPeriodParams(period, customDate));
        setSummary(res.data?.summary || null);
        setInstallers(res.data?.installer_performance || []);
        setAudits(res.data?.recent_audit_logs || []);
      } catch {
        // keep previous state on transient failure
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period, customDate, summary]
  );

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [loadReports])
  );

  const fmtRm = (val) => `RM${Number(val || 0).toFixed(2)}`;
  const hasCustomDate = Boolean(customDate.month || (customDate.from && customDate.to));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerKicker}>EXECUTIVE OVERVIEW</Text>
              <Text style={styles.headerTitle}>{userName}</Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/admin-alerts')}
              style={styles.iconBtn}
              accessibilityLabel="Alerts"
            >
              <Ionicons name="notifications-outline" size={20} color={COLORS.text} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/profile')}
              style={styles.avatarBtn}
              accessibilityLabel="Profile"
            >
              <Text style={styles.avatarText}>{initials}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.periodBar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.periodScroll}>
              {PERIODS.map((p) => {
                const active = !hasCustomDate && period === p.key;
                return (
                  <TouchableOpacity
                    key={p.key}
                    style={[styles.periodPill, active && styles.periodPillActive]}
                    onPress={() => {
                      setCustomDate({ month: '', from: '', to: '' });
                      setPeriod(p.key);
                    }}
                  >
                    <Text style={[styles.periodText, active && styles.periodTextActive]}>
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={styles.datePickerWrap}>
              <ModernDateFilter
                value={customDate}
                onChange={(val) => {
                  setCustomDate(val);
                  if (val.month || (val.from && val.to)) setPeriod('custom');
                  else setPeriod('all');
                }}
              />
            </View>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    setRefreshing(true);
                    loadReports(true);
                  }}
                />
              }
            >
              {/* 2x2 Operational KPI Grid */}
              <View style={styles.kpiGrid}>
                <TouchableOpacity
                  style={styles.kpiCard}
                  activeOpacity={0.85}
                  onPress={() => router.push('/(tabs)/admin-assign')}
                >
                  <Ionicons name="checkmark-done-circle-outline" size={22} color={COLORS.primary} />
                  <Text style={styles.kpiValue}>{summary?.completed_installations ?? 0}</Text>
                  <Text style={styles.kpiLabel}>Completed Jobs</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.kpiCard}
                  activeOpacity={0.85}
                  onPress={() => router.push('/(tabs)/admin-assign')}
                >
                  <Ionicons name="time-outline" size={22} color="#B45309" />
                  <Text style={styles.kpiValue}>{summary?.pending_jobs ?? 0}</Text>
                  <Text style={styles.kpiLabel}>Active / Pending</Text>
                </TouchableOpacity>

                <View style={styles.kpiCard}>
                  <Ionicons name="flash-outline" size={22} color="#0369A1" />
                  <Text style={styles.kpiValue}>{summary?.tnb_upgrade_recommendations ?? 0}</Text>
                  <Text style={styles.kpiLabel}>TNB Upgrades</Text>
                </View>

                <TouchableOpacity
                  style={styles.kpiCard}
                  activeOpacity={0.85}
                  onPress={() => router.push('/(tabs)/admin-alerts')}
                >
                  <Ionicons name="shield-checkmark-outline" size={22} color="#7C3AED" />
                  <Text style={styles.kpiValue}>{summary?.pending_warranties ?? 0}</Text>
                  <Text style={styles.kpiLabel}>Pending Warranties</Text>
                </TouchableOpacity>
              </View>

              {/* Financial Exposure Card */}
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>FINANCIAL SUMMARY</Text>
                  <TouchableOpacity onPress={() => router.push('/(tabs)/admin-review')}>
                    <Text style={styles.linkText}>Open Finance →</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.financeHero}>
                  <View>
                    <Text style={styles.heroLabel}>Total Claims Volume</Text>
                    <Text style={styles.heroValue}>{fmtRm(summary?.total_claims_rm)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.heroLabel}>Outstanding Payable</Text>
                    <Text style={[styles.heroValue, { color: '#B45309' }]}>
                      {fmtRm(summary?.outstanding_payable_rm)}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />
                <View style={styles.finRow}>
                  <Text style={styles.finLabel}>Labour Claims</Text>
                  <Text style={styles.finVal}>{fmtRm(summary?.labour_claims_rm)}</Text>
                </View>
                <View style={styles.finRow}>
                  <Text style={styles.finLabel}>Material Reimbursements</Text>
                  <Text style={styles.finVal}>{fmtRm(summary?.material_reimbursements_rm)}</Text>
                </View>
                <View style={styles.finRow}>
                  <Text style={styles.finLabel}>One-Way Mileage</Text>
                  <Text style={styles.finVal}>{fmtRm(summary?.mileage_claims_rm)}</Text>
                </View>
                <View style={styles.finRow}>
                  <Text style={[styles.finLabel, { color: COLORS.primary, fontWeight: '700' }]}>
                    Total Paid
                  </Text>
                  <Text style={[styles.finVal, { color: COLORS.primary }]}>
                    {fmtRm(summary?.paid_claims_rm)}
                  </Text>
                </View>
              </View>

              {/* Installer Performance */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>INSTALLER PERFORMANCE</Text>
                {installers.length === 0 ? (
                  <Text style={styles.emptyMeta}>No installer data for this period.</Text>
                ) : (
                  installers.map((inst) => (
                    <View key={inst.id} style={styles.perfRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.perfName}>{inst.name}</Text>
                        <Text style={styles.perfSub}>
                          {inst.completed_jobs} completed job(s)
                        </Text>
                      </View>
                      <Text style={styles.perfAmt}>{fmtRm(inst.total_claims_rm)}</Text>
                    </View>
                  ))
                )}
              </View>

              {/* Recent Audit Logs */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>RECENT AUDIT ACTIVITY</Text>
                {audits.length === 0 ? (
                  <Text style={styles.emptyMeta}>No recent audit events recorded.</Text>
                ) : (
                  audits.map((log) => (
                    <View key={log.id} style={styles.auditRow}>
                      <View style={styles.auditDot} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.auditAction}>{log.action}</Text>
                        <Text style={styles.auditMeta}>
                          {log.actor_name} · {log.created_at ? log.created_at.slice(0, 16).replace('T', ' ') : ''}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.canvas },
  viewport: { flex: 1, alignItems: 'center' },
  shell: { flex: 1, width: '100%', maxWidth: 430, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: SPACING.m,
    paddingVertical: 14,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerKicker: { fontSize: 10, fontWeight: '700', color: COLORS.primary, letterSpacing: 0.8 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E6F2E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  periodBar: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 10,
  },
  periodScroll: { paddingHorizontal: SPACING.m, paddingTop: 10, paddingBottom: 8, gap: 8 },
  datePickerWrap: { paddingHorizontal: SPACING.m },
  periodPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  periodPillActive: { backgroundColor: COLORS.primary },
  periodText: { fontSize: 12, fontWeight: '600', color: COLORS.textLight },
  periodTextActive: { color: COLORS.white },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: SPACING.m, gap: 14, paddingBottom: 32 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  kpiCard: {
    width: '48.5%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 4,
  },
  kpiValue: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginTop: 4 },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textLight },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: COLORS.textLight, letterSpacing: 0.7 },
  linkText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  financeHero: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLabel: { fontSize: 11, color: COLORS.textLight },
  heroValue: { fontSize: 19, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  divider: { height: 1, backgroundColor: COLORS.border },
  finRow: { flexDirection: 'row', justifyContent: 'space-between' },
  finLabel: { fontSize: 13, color: COLORS.textLight },
  finVal: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  emptyMeta: { fontSize: 12, color: COLORS.textLight },
  perfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  perfName: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  perfSub: { fontSize: 11, color: COLORS.textLight },
  perfAmt: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  auditDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, marginTop: 5 },
  auditAction: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  auditMeta: { fontSize: 11, color: COLORS.textLight, marginTop: 1 },
});
