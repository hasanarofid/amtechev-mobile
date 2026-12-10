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
import ModernAlert from '../../src/components/ModernAlert';
import ModernDateFilter from '../../src/components/ModernDateFilter';
import { installerService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

export default function PaymentsScreen() {
  const router = useRouter();
  const [payments, setPayments] = useState([]);
  const [totalReceived, setTotalReceived] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateFilter, setDateFilter] = useState({ month: '', from: '', to: '' });
  const [proofModal, setProofModal] = useState({ visible: false, title: '', message: '' });

  const loadPayments = useCallback(async (isRefresh = false) => {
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
      const res = await installerService.getPayments(params);
      setPayments(res.data?.payments || []);
      setTotalReceived(Number(res.data?.total_received || 0));
    } catch (_e) {
      setPayments([]);
      setTotalReceived(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dateFilter]);

  useEffect(() => {
    loadPayments(false);
  }, [loadPayments]);

  useFocusEffect(
    useCallback(() => {
      loadPayments(true);
    }, [loadPayments])
  );

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const sub = Notifications.addNotificationReceivedListener(() => {
      loadPayments(true);
    });
    return () => sub.remove();
  }, [loadPayments]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Payment history</Text>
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
                onRefresh={() => loadPayments(true)}
                tintColor={COLORS.primary}
                colors={[COLORS.primary]}
              />
            }
          >
            <View style={styles.heroCard}>
              <Text style={styles.heroKicker}>TOTAL RECEIVED</Text>
              <Text style={styles.heroAmount}>RM{totalReceived.toFixed(2)}</Text>
              <Text style={styles.heroSub}>
                {payments.length} {payments.length === 1 ? 'payment' : 'payments'} received
              </Text>
            </View>

            <ModernDateFilter value={dateFilter} onChange={setDateFilter} />

            <Text style={styles.sectionTitle}>Payments received</Text>

            {loading ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="large" color={COLORS.primary} />
              </View>
            ) : payments.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="wallet-outline" size={32} color={COLORS.textLight} />
                <Text style={styles.emptyTitle}>No payments yet</Text>
                <Text style={styles.emptySub}>
                  Approved claims paid by Finance will appear here.
                </Text>
              </View>
            ) : (
              payments.map((item) => {
                const refNo = item.confirmation?.confirmation_number || item.claim_number;
                const customer = item.confirmation?.customer_name || 'Customer';
                const paidDate = item.paid_at
                  ? new Date(item.paid_at).toLocaleDateString('en-MY', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })
                  : '';

                return (
                  <View key={item.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.amount}>
                        RM{Number(item.total_amount || 0).toFixed(2)}
                      </Text>
                      <View style={styles.badgeGreen}>
                        <Text style={styles.badgeGreenText}>Paid</Text>
                      </View>
                    </View>
                    <Text style={styles.jobTitle}>
                      #{refNo} · {customer}
                    </Text>
                    <Text style={styles.metaText}>{paidDate} · Bank transfer</Text>
                    {item.payment_reference ? (
                      <Text style={styles.refMeta}>Reference: {item.payment_reference}</Text>
                    ) : null}
                    <TouchableOpacity
                      style={styles.proofBtn}
                      activeOpacity={0.8}
                      onPress={() =>
                        setProofModal({
                          visible: true,
                          title: `Payment Proof · RM${Number(item.total_amount || 0).toFixed(2)}`,
                          message: `#${refNo} (${customer})\nReference: ${
                            item.payment_reference || '-'
                          }\nVerified by Finance`,
                        })
                      }
                    >
                      <Text style={styles.proofText}>View payment proof</Text>
                      <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                );
              })
            )}

            <Text style={styles.footerNote}>
              Payments are recorded by Finance. Contact admin if a payment is missing.
            </Text>
          </ScrollView>
        </View>
      </View>

      <ModernAlert
        visible={proofModal.visible}
        tone="success"
        title={proofModal.title}
        message={proofModal.message}
        onConfirm={() => setProofModal({ visible: false, title: '', message: '' })}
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
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 22,
    gap: 8,
  },
  heroKicker: { fontSize: 12, fontWeight: '700', color: '#E4F1E8' },
  heroAmount: { fontSize: 32, fontWeight: '700', color: COLORS.white },
  heroSub: { fontSize: 15, color: '#E4F1E8' },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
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
  amount: { fontSize: 19, fontWeight: '700', color: COLORS.text },
  badgeGreen: {
    backgroundColor: COLORS.mint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  badgeGreenText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  jobTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  metaText: { fontSize: 14, color: COLORS.textLight },
  refMeta: { fontSize: 13, color: COLORS.textLight },
  proofBtn: {
    marginTop: 4,
    padding: 12,
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  proofText: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  footerNote: { fontSize: 13, color: COLORS.textLight, lineHeight: 19 },
});
