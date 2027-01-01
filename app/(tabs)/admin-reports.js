import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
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
import { reportLink, reportPeriod } from '../../src/utils/reportPeriod.mjs';

const PERIODS = [
  { key: 'all', label: 'All Time' },
  { key: 'month', label: 'This Month' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'today', label: 'Today' },
];

const CARDS = [
  ['Completed Jobs', 'completed_installations', 'checkmark-done-circle-outline', COLORS.primary, 'admin-assign', 'completed_jobs'],
  ['Active / Pending', 'pending_jobs', 'time-outline', '#B45309', 'admin-assign', 'active_jobs'],
  ['TNB Upgrades', 'tnb_upgrade_recommendations', 'flash-outline', '#0369A1', 'admin-assign', 'tnb_upgrade'],
  ['Pending Warranties', 'pending_warranties', 'shield-checkmark-outline', '#7C3AED', 'admin-alerts', 'warranty'],
];

export default function AdminReportsScreen() {
  const router = useRouter();
  const wide = useWindowDimensions().width >= 720;
  const sequence = React.useRef(0);
  const [range, setRange] = useState({});
  const [error, setError] = useState(false);
  const openList = (screen, filter) => router.push(reportLink(screen, filter, range));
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
      const current = ++sequence.current;
      const params = reportPeriod(period, customDate);
      if (!isRefresh) setLoading(true);
      setError(false);
      try {
        const res = await adminService.getReports(params);
        if (current !== sequence.current) return;
        setRange(params);
        setSummary(res.data?.summary || null);
        setInstallers(res.data?.installer_performance || []);
        setAudits(res.data?.recent_audit_logs || []);
      } catch {
        if (current === sequence.current) setError(true);
      } finally {
        if (current === sequence.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [period, customDate]
  );

  useFocusEffect(
    useCallback(() => {
      loadReports();
      return () => { sequence.current += 1; };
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

          {error ? (
            <TouchableOpacity style={styles.centerBox} onPress={() => loadReports()}><Text style={styles.linkText}>Unable to load reports. Tap to retry.</Text></TouchableOpacity>
          ) : loading ? (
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
              <View style={styles.kpiGrid}>
                {CARDS.map(([label, key, icon, color, screen, filter]) => (
                  <TouchableOpacity key={key} style={[styles.kpiCard, wide && styles.wideKpi]} activeOpacity={0.8}
                    accessibilityRole="button" accessibilityLabel={`${label}: ${summary?.[key] ?? 0}`}
                    onPress={() => openList(screen, filter)}>
                    <View style={styles.rowBetween}>
                      <View style={[styles.kpiIcon, { backgroundColor: `${color}14` }]}><Ionicons name={icon} size={22} color={color} /></View>
                      <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />
                    </View>
                    <Text style={styles.kpiValue}>{summary?.[key] ?? 0}</Text>
                    <Text style={styles.kpiLabel}>{label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Financial Exposure Card */}
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>FINANCIAL SUMMARY</Text>
                  <TouchableOpacity onPress={() => openList('admin-review', 'all')}>
                    <Text style={styles.linkText}>Open Finance →</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.financeHero}>
                  <View>
                    <Text style={styles.heroLabel}>Total Claims Volume</Text>
                    <Text style={styles.heroValue}>{fmtRm(summary?.total_claims_rm)}</Text>
                  </View>
                  <TouchableOpacity style={{ alignItems: 'flex-end' }} onPress={() => openList('admin-review', 'outstanding')}>
                    <Text style={styles.heroLabel}>Outstanding Payable</Text>
                    <Text style={[styles.heroValue, { color: '#B45309' }]}>
                      {fmtRm(summary?.outstanding_payable_rm)}
                    </Text>
                  </TouchableOpacity>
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
                <TouchableOpacity style={styles.finRow} onPress={() => openList('admin-review', 'paid')}>
                  <Text style={[styles.finLabel, { color: COLORS.primary, fontWeight: '700' }]}>
                    Total Paid
                  </Text>
                  <Text style={[styles.finVal, { color: COLORS.primary }]}>
                    {fmtRm(summary?.paid_claims_rm)}
                  </Text>
                </TouchableOpacity>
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
                    <TouchableOpacity key={log.id} style={styles.auditRow} disabled={!log.confirmation_id}
                      onPress={() => router.push({ pathname: '/admin-job-detail', params: { id: String(log.confirmation_id) } })}>
                      <View style={styles.kpiIcon}>
                        <Ionicons name={log.event_type?.startsWith('claim.') ? 'receipt-outline' : 'briefcase-outline'} size={19} color={COLORS.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.auditAction}>{log.action}</Text>
                        <Text style={styles.auditMeta}>{[log.reference_number, log.customer_name].filter(Boolean).join(' · ')}</Text>
                        <Text style={styles.auditMeta}>
                          {log.actor_name} · {log.created_at ? new Date(log.created_at).toLocaleString('en-MY') : ''}
                        </Text>
                      </View>
                      {!!log.confirmation_id && <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />}
                    </TouchableOpacity>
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
  shell: { flex: 1, width: '100%', maxWidth: 960, backgroundColor: COLORS.background },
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
  wideKpi: { width: '24%' },
  kpiIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.mint },
  kpiValue: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginTop: 4 },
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
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  auditAction: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  auditMeta: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
});
