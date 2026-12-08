import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import ModernAlert from '../../src/components/ModernAlert';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

export default function AdminReviewScreen() {
  const router = useRouter();
  const [alertState, setAlertState] = useState({ visible: false, tone: 'success', title: '', message: '' });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Claim Review</Text>
            <View style={styles.headerActions}>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>Finance Admin</Text>
              </View>
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/admin-alerts')}
                style={styles.iconBtn}
                accessibilityLabel="Alerts"
              >
                <Ionicons name="notifications-outline" size={20} color={COLORS.text} />
                <View style={styles.bellDot} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/profile')}
                style={styles.avatarBtn}
                accessibilityLabel="Profile"
              >
                <Text style={styles.avatarText}>FN</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.jobTitle}>#EV-0248 · Nur Aisyah</Text>
                <Text style={styles.amount}>RM440.00</Text>
              </View>
              <Text style={styles.meta}>Installer: Ahmad Razak · 18 Jun 2026</Text>
              <View style={styles.badgeAmber}>
                <Text style={styles.badgeAmberText}>Under review</Text>
              </View>
              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={styles.approveBtn}
                  activeOpacity={0.85}
                  onPress={() =>
                    setAlertState({
                      visible: true,
                      tone: 'success',
                      title: 'Claim Approved',
                      message: '#EV-0248 (RM440.00) approved. Notification sent to Ahmad Razak.',
                    })
                  }
                >
                  <Text style={styles.approveText}>Approve &amp; Notify</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.revisionBtn}
                  activeOpacity={0.85}
                  onPress={() =>
                    setAlertState({
                      visible: true,
                      tone: 'warning',
                      title: 'Revision Requested',
                      message: 'Installer notified to re-upload a clearer material receipt.',
                    })
                  }
                >
                  <Text style={styles.revisionText}>Request Revision</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>

      <ModernAlert
        visible={alertState.visible}
        tone={alertState.tone}
        title={alertState.title}
        message={alertState.message}
        onConfirm={() => setAlertState({ visible: false, tone: 'success', title: '', message: '' })}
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
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  roleBadge: { backgroundColor: COLORS.mint, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  roleBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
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
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  jobTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  amount: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  meta: { fontSize: 14, color: COLORS.textLight },
  badgeAmber: { alignSelf: 'flex-start', backgroundColor: COLORS.warningBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  badgeAmberText: { fontSize: 12, fontWeight: '600', color: COLORS.warning },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  approveBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.l,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  approveText: { fontSize: 14, fontWeight: '600', color: COLORS.white },
  revisionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  revisionText: { fontSize: 14, fontWeight: '600', color: COLORS.danger },
});
