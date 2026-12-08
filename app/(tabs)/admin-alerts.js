import React from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

export default function AdminAlertsScreen() {
  const router = useRouter();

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
              <Text style={styles.avatarText}>AD</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <TouchableOpacity
              style={[styles.card, styles.cardUnread]}
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/admin-review')}
            >
              <View style={styles.rowBetween}>
                <View style={[styles.badge, styles.badgeAmber]}>
                  <Text style={[styles.badgeText, { color: COLORS.warning }]}>New Claim</Text>
                </View>
                <Text style={styles.time}>5m ago</Text>
              </View>
              <Text style={styles.title}>#CLM-0268 · RM440.00 submitted</Text>
              <Text style={styles.sub}>Ahmad Razak · #EV-0248 · Tap to review</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/admin-assign')}
            >
              <View style={styles.rowBetween}>
                <View style={[styles.badge, styles.badgeGreen]}>
                  <Text style={[styles.badgeText, { color: COLORS.primary }]}>Job Accepted</Text>
                </View>
                <Text style={styles.time}>20m ago</Text>
              </View>
              <Text style={styles.title}>#EV-0249 accepted by Ahmad Razak</Text>
              <Text style={styles.sub}>Bandar Utama, PJ · 19 Jun 2026</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/admin-review')}
            >
              <View style={styles.rowBetween}>
                <View style={[styles.badge, styles.badgeBlue]}>
                  <Text style={[styles.badgeText, { color: '#1C6090' }]}>Receipt Re-uploaded</Text>
                </View>
                <Text style={styles.time}>2h ago</Text>
              </View>
              <Text style={styles.title}>#EV-0237 · Mohd Farid updated receipt</Text>
              <Text style={styles.sub}>Ready for Finance verification</Text>
            </TouchableOpacity>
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
  content: { padding: SPACING.l, gap: 14 },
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
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeAmber: { backgroundColor: COLORS.warningBg },
  badgeGreen: { backgroundColor: COLORS.mint },
  badgeBlue: { backgroundColor: '#E4EFF8' },
  badgeText: { fontSize: 12, fontWeight: '600' },
  time: { fontSize: 12, color: COLORS.textLight },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sub: { fontSize: 13, color: COLORS.textLight },
});
