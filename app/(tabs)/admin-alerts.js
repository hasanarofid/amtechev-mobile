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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAdminFilters } from '../../src/hooks/useAdminList';
import { reportPeriod } from '../../src/utils/reportPeriod.mjs';
import Select2FilterBar from '../../src/components/Select2FilterBar';
import { adminService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';
import { getInitials, matchesDateFilter } from '../../src/utils/format';

const ALERT_CATEGORIES = [
  { key: 'all', label: 'All Categories' },
  { key: 'ops', label: 'Operations' },
  { key: 'finance', label: 'Finance' },
  { key: 'warranty', label: 'Warranty' },
];

export default function AdminAlertsScreen() {
  const router = useRouter();
  const [initials, setInitials] = useState('AD');
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const reset = useCallback(() => setSearch(''), []);
  const { filter: category, setFilter: setCategory, dateFilter, setDateFilter } = useAdminFilters(reset);

  useEffect(() => {
    AsyncStorage.getItem('user').then((raw) => {
      if (!raw) return;
      try {
        const u = JSON.parse(raw);
        setInitials(getInitials(u?.name, 'AD'));
      } catch {
        // keep default
      }
    });
  }, []);

  const sequence = React.useRef(0);
  const loadAlerts = useCallback(async (isRefresh = false) => {
    const current = ++sequence.current;
    if (!isRefresh) setLoading(true);
    try {
      const res = await adminService.getAlerts({ category, ...reportPeriod('all', dateFilter) });
      if (current === sequence.current) setAlerts(res.data?.alerts || []);
    } catch {
      if (current === sequence.current) setAlerts([]);
    } finally {
      if (current === sequence.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [category, dateFilter]);

  useFocusEffect(
    useCallback(() => {
      loadAlerts();
      return () => { sequence.current += 1; };
    }, [loadAlerts])
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Admin Alerts</Text>
            <TouchableOpacity
              onPress={() => router.push('/profile')}
              style={styles.avatarBtn}
              accessibilityLabel="Profile"
            >
              <Text style={styles.avatarText}>{initials}</Text>
            </TouchableOpacity>
          </View>

          <Select2FilterBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search alert, ref #, customer..."
            dateFilter={dateFilter}
            onDateChange={setDateFilter}
            selectLabel="Category"
            selectOptions={ALERT_CATEGORIES}
            selectValue={category}
            onSelectChange={setCategory}
          />

          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadAlerts(true); }} />
            }
          >
            {loading ? (
              <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
            ) : (() => {
              const q = search.trim().toLowerCase();
              const filteredAlerts = alerts.filter((item) => {
                if (category !== 'all' && item.category !== category) return false;
                if (!matchesDateFilter(item.timestamp, dateFilter)) return false;
                if (!q) return true;
                return `${item.title || ''} ${item.subtitle || ''} ${item.badge || ''}`
                  .toLowerCase()
                  .includes(q);
              });

              if (filteredAlerts.length === 0) {
                return (
                  <View style={styles.emptyCard}>
                    <Ionicons name="checkmark-circle-outline" size={32} color={COLORS.primary} />
                    <Text style={styles.emptyTitle}>No matching alerts</Text>
                    <Text style={styles.sub}>Try adjusting your search, category, or date filter.</Text>
                  </View>
                );
              }

              return filteredAlerts.map((item) => {
                const isFinance = item.category === 'finance';
                const isWarranty = item.category === 'warranty';
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.card, styles.cardUnread]}
                    activeOpacity={0.8}
                    onPress={() => {
                      if (isFinance) {
                        router.push('/(tabs)/admin-review');
                      } else if (isWarranty && item.warranty_id) {
                        router.push({
                          pathname: '/admin-warranty-detail',
                          params: { type: item.warranty_type || 'registration', id: String(item.warranty_id) },
                        });
                      } else if (item.confirmation_id) {
                        router.push({ pathname: '/admin-job-detail', params: { id: String(item.confirmation_id) } });
                      } else {
                        router.push('/(tabs)/admin-assign');
                      }
                    }}
                  >
                    <View style={styles.rowBetween}>
                      <View style={[styles.badge, isFinance || isWarranty ? styles.badgeAmber : styles.badgeGreen]}>
                        <Text
                          style={[
                            styles.badgeText,
                            { color: isFinance || isWarranty ? COLORS.warning : COLORS.primary },
                          ]}
                        >
                          {item.badge}
                        </Text>
                      </View>
                      <Text style={styles.time}>
                        {item.timestamp ? String(item.timestamp).slice(0, 10) : ''}
                      </Text>
                    </View>
                    <Text style={styles.title}>{item.title}</Text>
                    <Text style={styles.sub}>{item.subtitle}</Text>
                  </TouchableOpacity>
                );
              });
            })()}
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
  shell: { flex: 1, width: '100%', maxWidth: 960, backgroundColor: COLORS.background },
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
  headerTitle: { fontSize: 19, fontWeight: '800', color: COLORS.text },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.mint,
    borderWidth: 1,
    borderColor: '#C5E1CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  content: { padding: SPACING.l, gap: 12 },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.divider,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    padding: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 4,
  },
  cardUnread: { borderLeftWidth: 3, borderLeftColor: COLORS.primary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeAmber: { backgroundColor: '#FDF0E0' },
  badgeGreen: { backgroundColor: COLORS.mint },
  badgeText: { fontSize: 10, fontWeight: '700' },
  time: { fontSize: 11, color: COLORS.textLight },
  title: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  sub: { fontSize: 12, color: COLORS.textLight },
});
