import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api from '../src/services/api';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';

export default function NotificationDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get(`/v1/installer/jobs/${id}`);
        if (mounted) setJob(res.data?.data || null);
      } catch {
        if (mounted) setJob(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id]);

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
            <Text style={styles.headerTitle}>Job Details</Text>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {loading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={COLORS.primary} />
              </View>
            ) : !job ? (
              <View style={styles.centerBox}>
                <Text style={styles.emptyText}>Job details not found.</Text>
              </View>
            ) : (
              <>
                <View style={styles.card}>
                  <DetailRow label="Reference" value={`#${job.reference_number}`} />
                  <DetailRow label="Customer" value={job.customer_name} />
                  <DetailRow label="WhatsApp" value={job.whatsapp_number || '-'} />
                  <DetailRow
                    label="EV / Charger"
                    value={`${job.ev_model || '-'} · ${job.wallbox_power || '-'}`}
                  />
                  <DetailRow
                    label="Schedule"
                    value={`${job.installation_date ? String(job.installation_date).slice(0, 10) : '-'} (${job.installation_time || '-'})`}
                  />
                  <DetailRow label="Address" value={job.installation_address || '-'} />
                </View>

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() =>
                    router.push({ pathname: '/tracking-maps', params: { id: String(job.id) } })
                  }
                >
                  <Text style={styles.primaryBtnText}>Open Tracking Maps</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#EEF2F5' },
  viewport: { flex: 1, alignItems: 'center' },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 430 : '100%',
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  content: { padding: SPACING.lg, gap: 16 },
  centerBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 14, color: COLORS.muted },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  detailRow: { gap: 2 },
  detailLabel: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  detailValue: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});

