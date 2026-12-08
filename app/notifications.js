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
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';

export default function NotificationsScreen() {
  const router = useRouter();
  const [jobAccepted, setJobAccepted] = useState(false);
  const [showPushBanner, setShowPushBanner] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          {showPushBanner ? (
            <TouchableOpacity
              style={styles.pushBanner}
              activeOpacity={0.9}
              onPress={() => setShowPushBanner(false)}
            >
              <View style={styles.pushHead}>
                <Text style={styles.pushTag}>FIREBASE PUSH · AMTECH EV</Text>
                <Text style={styles.pushTag}>NOW</Text>
              </View>
              <Text style={styles.pushTitle}>New Job Assigned (#EV-0249)</Text>
              <Text style={styles.pushBody}>
                Faridah Hassan · Bandar Utama · 19 Jun 2026. Tap to dismiss.
              </Text>
            </TouchableOpacity>
          ) : null}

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

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <TouchableOpacity
              style={styles.outlineBtn}
              activeOpacity={0.85}
              onPress={() => setShowPushBanner(true)}
            >
              <Ionicons name="notifications-outline" size={20} color={COLORS.primary} />
              <Text style={styles.outlineBtnText}>Simulate Firebase Push Pop-up</Text>
            </TouchableOpacity>

            <View style={[styles.card, styles.cardUnread]}>
              <View style={styles.rowBetween}>
                <View style={[styles.badge, jobAccepted ? styles.badgeGreen : styles.badgeAmber]}>
                  <Text style={[styles.badgeText, { color: jobAccepted ? COLORS.primary : COLORS.warning }]}>
                    {jobAccepted ? 'Accepted · In Progress' : 'New Job · Pending Accept'}
                  </Text>
                </View>
                <Text style={styles.timeText}>Just now</Text>
              </View>
              <Text style={styles.cardTitle}>#EV-0249 · Faridah Hassan</Text>
              <Text style={styles.cardSub}>Bandar Utama, PJ · 19 Jun 2026</Text>
              <TouchableOpacity
                style={[styles.primaryBtn, jobAccepted && styles.primaryBtnDone]}
                disabled={jobAccepted}
                onPress={() => setJobAccepted(true)}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryBtnText}>
                  {jobAccepted ? '✓ Job Accepted' : 'Accept Job'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/history')}
            >
              <View style={styles.rowBetween}>
                <View style={[styles.badge, styles.badgeRed]}>
                  <Text style={[styles.badgeText, { color: COLORS.danger }]}>Action required</Text>
                </View>
                <Text style={styles.timeText}>1h ago</Text>
              </View>
              <Text style={styles.cardTitle}>#EV-0237 · Receipt unclear</Text>
              <Text style={styles.cardSub}>Tap to view claim status &amp; re-upload receipt.</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/payments')}
            >
              <View style={styles.rowBetween}>
                <View style={[styles.badge, styles.badgeGreen]}>
                  <Text style={[styles.badgeText, { color: COLORS.primary }]}>Payment received</Text>
                </View>
                <Text style={styles.timeText}>Yesterday</Text>
              </View>
              <Text style={styles.cardTitle}>RM500.00 paid · #EV-0239</Text>
              <Text style={styles.cardSub}>Reference: PAY-0614-012</Text>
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
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    backgroundColor: COLORS.background,
    position: 'relative',
  },
  pushBanner: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    zIndex: 20,
    backgroundColor: COLORS.text,
    borderRadius: 16,
    padding: 14,
    gap: 4,
  },
  pushHead: { flexDirection: 'row', justifyContent: 'space-between' },
  pushTag: { fontSize: 11, fontWeight: '700', color: '#8EE0AD' },
  pushTitle: { fontSize: 15, fontWeight: '700', color: COLORS.white },
  pushBody: { fontSize: 13, color: '#DCE7EC', lineHeight: 18 },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.l,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  backBtn: { padding: 2 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  content: { padding: SPACING.l, gap: 16 },
  outlineBtn: {
    minHeight: 50,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  outlineBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 8,
  },
  cardUnread: { borderLeftWidth: 4, borderLeftColor: COLORS.primary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  badgeAmber: { backgroundColor: COLORS.warningBg },
  badgeGreen: { backgroundColor: COLORS.mint },
  badgeRed: { backgroundColor: COLORS.dangerBg },
  badgeText: { fontSize: 12, fontWeight: '600' },
  timeText: { fontSize: 12, color: COLORS.textLight },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cardSub: { fontSize: 14, color: COLORS.textLight },
  primaryBtn: {
    minHeight: 46,
    borderRadius: RADIUS.l,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnDone: { opacity: 0.7 },
  primaryBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.white },
});
