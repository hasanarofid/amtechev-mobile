import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import ModernAlert from '../../src/components/ModernAlert';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

export default function AdminAssignScreen() {
  const router = useRouter();
  const [alertState, setAlertState] = useState({ visible: false, title: '', message: '' });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Assign Job</Text>
            <View style={styles.headerActions}>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>Installation Admin</Text>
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
                <Text style={styles.avatarText}>AD</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.card}>
              <Text style={styles.kicker}>INSTALLATION CONFIRMATION</Text>
              <Text style={styles.jobTitle}>#EV-0249 · Faridah Hassan</Text>
              <Text style={styles.meta}>Bandar Utama, PJ · 19 Jun 2026</Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Assign Installer</Text>
              <View style={styles.selectBox}>
                <Text style={styles.selectText}>Ahmad Razak (017-3392841)</Text>
                <Ionicons name="chevron-down" size={18} color={COLORS.text} />
              </View>
            </View>

            <View style={styles.infoBanner}>
              <Text style={styles.infoTitle}>✓ Send Firebase Push Notification</Text>
              <Text style={styles.infoSub}>
                Installer receives an instant pop-up to accept this job.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.85}
              onPress={() =>
                setAlertState({
                  visible: true,
                  title: 'Job Assigned & Push Sent',
                  message: '#EV-0249 assigned to Ahmad Razak. Firebase push notification queued.',
                })
              }
            >
              <Text style={styles.primaryBtnText}>Assign &amp; Send Push</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>

      <ModernAlert
        visible={alertState.visible}
        tone="success"
        title={alertState.title}
        message={alertState.message}
        onConfirm={() => setAlertState({ visible: false, title: '', message: '' })}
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
  roleBadge: { backgroundColor: '#E4EFF8', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  roleBadgeText: { fontSize: 11, fontWeight: '700', color: '#1C6090' },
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
  content: { padding: SPACING.l, gap: 18 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 6,
  },
  kicker: { fontSize: 12, fontWeight: '700', color: COLORS.textLight },
  jobTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  meta: { fontSize: 14, color: COLORS.textLight },
  fieldGroup: { gap: 8 },
  label: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  selectBox: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  infoBanner: { backgroundColor: COLORS.mint, borderRadius: RADIUS.l, padding: 16, gap: 4 },
  infoTitle: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  infoSub: { fontSize: 13, color: COLORS.primary },
  primaryBtn: {
    minHeight: 54,
    borderRadius: RADIUS.l,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
});
