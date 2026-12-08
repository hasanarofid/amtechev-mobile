import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import ModernAlert from '../../src/components/ModernAlert';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

const PAYMENTS = [
  { id: '#EV-0239', customer: 'Siti Hajar', amount: 'RM500.00', date: '14 Jun 2026', ref: 'PAY-0614-012' },
  { id: '#EV-0228', customer: 'Daniel Lee', amount: 'RM350.00', date: '07 Jun 2026', ref: 'PAY-0607-009' },
  { id: '#EV-0216', customer: 'Azlan Ismail', amount: 'RM300.00', date: '02 Jun 2026', ref: 'PAY-0602-005' },
];

export default function PaymentsScreen() {
  const router = useRouter();
  const [proofModal, setProofModal] = useState({ visible: false, title: '', message: '' });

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

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.heroCard}>
              <Text style={styles.heroKicker}>TOTAL RECEIVED · JUN 2026</Text>
              <Text style={styles.heroAmount}>RM1,150.00</Text>
              <Text style={styles.heroSub}>3 payments received</Text>
            </View>

            <View style={styles.monthSelect}>
              <Text style={styles.monthText}>Jun 2026</Text>
              <Ionicons name="chevron-down" size={18} color={COLORS.text} />
            </View>

            <Text style={styles.sectionTitle}>Payments received</Text>

            {PAYMENTS.map((item) => (
              <View key={item.ref} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.amount}>{item.amount}</Text>
                  <View style={styles.badgeGreen}>
                    <Text style={styles.badgeGreenText}>Paid</Text>
                  </View>
                </View>
                <Text style={styles.jobTitle}>
                  {item.id} · {item.customer}
                </Text>
                <Text style={styles.metaText}>{item.date} · Bank transfer</Text>
                <Text style={styles.refMeta}>Reference: {item.ref}</Text>
                <TouchableOpacity
                  style={styles.proofBtn}
                  activeOpacity={0.8}
                  onPress={() =>
                    setProofModal({
                      visible: true,
                      title: `Payment Proof · ${item.amount}`,
                      message: `${item.id} (${item.customer})\nReference: ${item.ref}\nBank Transfer Slip · Verified by Finance`,
                    })
                  }
                >
                  <Text style={styles.proofText}>View payment proof</Text>
                  <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
            ))}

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
  monthSelect: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthText: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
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
