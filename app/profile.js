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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import ModernAlert from '../src/components/ModernAlert';
import { authService } from '../src/services/api';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const performLogout = async () => {
    setConfirmLogout(false);
    try {
      await authService.logout();
    } catch (_e) {
      // Ignore network failure during logout cleanup
    } finally {
      await AsyncStorage.removeItem('token');
      router.replace('/');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="chevron-back" size={24} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Profile</Text>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.heroCard}>
              <View style={styles.avatarLg}>
                <Text style={styles.avatarLgText}>AR</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroName}>Ahmad Razak</Text>
                <Text style={styles.heroRole}>Field Installer · 017-3392841</Text>
                <Text style={styles.heroCoverage}>Coverage: Selangor &amp; KL</Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.kicker}>PAYOUT BANK ACCOUNT</Text>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Bank</Text>
                <Text style={styles.rowVal}>Maybank</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Account No.</Text>
                <Text style={styles.rowVal}>5123 4567 8901</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Holder</Text>
                <Text style={styles.rowVal}>Ahmad Razak</Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.kicker}>PREFERENCES</Text>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Firebase Push Alerts</Text>
                <View style={styles.badgeGreen}>
                  <Text style={styles.badgeGreenText}>Enabled</Text>
                </View>
              </View>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>App Language</Text>
                <Text style={styles.rowVal}>English / BM</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.logoutBtn}
              activeOpacity={0.85}
              onPress={() => setConfirmLogout(true)}
            >
              <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
              <Text style={styles.logoutText}>Log out</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>

      <ModernAlert
        visible={confirmLogout}
        tone="danger"
        title="Log out"
        message="Are you sure you want to log out from Installer Portal?"
        confirmText="Log out"
        cancelText="Cancel"
        onConfirm={performLogout}
        onCancel={() => setConfirmLogout(false)}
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
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    backgroundColor: COLORS.background,
  },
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
  content: { padding: SPACING.l, gap: 18 },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarLg: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLgText: { fontSize: 20, fontWeight: '700', color: COLORS.white },
  heroName: { fontSize: 19, fontWeight: '700', color: COLORS.white },
  heroRole: { fontSize: 13, color: '#D6EEE0', marginTop: 2 },
  heroCoverage: { fontSize: 12, color: '#B8DFC8', marginTop: 2 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 12,
  },
  kicker: { fontSize: 12, fontWeight: '700', color: COLORS.textLight },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { fontSize: 15, color: COLORS.textLight },
  rowVal: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  badgeGreen: {
    backgroundColor: COLORS.mint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeGreenText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  logoutBtn: {
    minHeight: 54,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { fontSize: 16, fontWeight: '600', color: COLORS.danger },
});
