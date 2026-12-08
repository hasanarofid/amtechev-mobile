import React from 'react';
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
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

export default function ClaimsHistoryScreen() {
  const router = useRouter();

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

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.successBanner}>
              <Text style={styles.successTitle}>✓  Claim submitted successfully</Text>
              <Text style={styles.successSub}>Reference: CLM-0268 · 18 Jun 2026</Text>
            </View>

            <View style={styles.monthSelect}>
              <Text style={styles.monthText}>Jun 2026</Text>
              <Ionicons name="chevron-down" size={18} color={COLORS.text} />
            </View>

            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.refText}>#EV-0248</Text>
                <Text style={styles.amountText}>RM440.00</Text>
              </View>
              <Text style={styles.customerName}>Nur Aisyah</Text>
              <View style={[styles.badge, styles.badgeAmber]}>
                <Text style={[styles.badgeText, { color: COLORS.warning }]}>Under review</Text>
              </View>
              <Text style={styles.metaText}>Submitted on 18 Jun 2026</Text>
              <View style={styles.timeline}>
                <Text style={{ fontSize: 14, fontWeight: '500', color: COLORS.primary }}>
                  ✓  Job verified by admin
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.warning }}>
                  ●  Awaiting Finance review
                </Text>
                <Text style={{ fontSize: 14, color: COLORS.textLight }}>
                  ○  Payment after approval
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.refText}>#EV-0246</Text>
                <Text style={styles.amountText}>RM350.00</Text>
              </View>
              <Text style={styles.metaText}>Tan Kok Seng · 17 Jun 2026</Text>
              <View style={[styles.badge, styles.badgeBlue]}>
                <Text style={[styles.badgeText, { color: '#1C6090' }]}>Approved</Text>
              </View>
              <Text style={styles.metaText}>Awaiting payment</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.refText}>#EV-0239</Text>
                <Text style={styles.amountText}>RM500.00</Text>
              </View>
              <Text style={styles.metaText}>Siti Hajar · 14 Jun 2026</Text>
              <View style={[styles.badge, styles.badgeGreen]}>
                <Text style={[styles.badgeText, { color: COLORS.primary }]}>Paid</Text>
              </View>
              <Text style={styles.metaText}>Payment received on 14 Jun 2026</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.refText}>#EV-0237</Text>
                <Text style={styles.amountText}>RM300.00</Text>
              </View>
              <Text style={styles.metaText}>Mohd Farid · 13 Jun 2026</Text>
              <View style={[styles.badge, styles.badgeRed]}>
                <Text style={[styles.badgeText, { color: COLORS.danger }]}>Action required</Text>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '500', color: COLORS.danger }}>
                Receipt is unclear. Please upload it again.
              </Text>
            </View>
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
  successBanner: {
    backgroundColor: COLORS.mint,
    borderRadius: RADIUS.l,
    padding: 16,
    gap: 4,
  },
  successTitle: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  successSub: { fontSize: 14, color: COLORS.primary },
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
  badgeAmber: { backgroundColor: COLORS.warningBg },
  badgeBlue: { backgroundColor: '#E4EFF8' },
  badgeGreen: { backgroundColor: COLORS.mint },
  badgeRed: { backgroundColor: COLORS.dangerBg },
  badgeText: { fontSize: 12, fontWeight: '600' },
  timeline: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.s,
    padding: 12,
    gap: 8,
    marginTop: 4,
  },
});
