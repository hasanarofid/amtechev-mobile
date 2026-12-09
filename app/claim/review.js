import React, { useMemo, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import ModernAlert from '../../src/components/ModernAlert';
import StepHeader from '../../src/components/StepHeader';
import { installerService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

export default function ReviewClaimScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const job = useMemo(() => JSON.parse(params.job || '{}'), [params.job]);
  const items = useMemo(() => JSON.parse(params.items || '[]'), [params.items]);
  const total = params.total || '0.00';

  const [submitting, setSubmitting] = useState(false);
  const [alertState, setAlertState] = useState({
    visible: false,
    tone: 'success',
    title: '',
    message: '',
    done: false,
  });

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        items: items.map((i) => ({
          claim_rate_id: i.claim_rate_id,
          quantity: i.quantity,
          unit_rate: i.unit_rate,
        })),
      };
      const res = await installerService.submitClaim(job.id, payload);
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Claim Submitted',
        message: `Claim ${res.data?.claim?.claim_number || ''} submitted for Finance review.`,
        done: true,
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Submission Failed',
        message: err?.response?.data?.message || 'Unable to submit claim. Please try again.',
        done: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <StepHeader title="Review claim" step={4} />

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.h2}>Review before submitting</Text>
            <Text style={styles.sub}>Make sure your details and claim amount are correct.</Text>

            <View style={styles.card}>
              <Text style={styles.kicker}>SELECTED JOB</Text>
              <Text style={styles.jobName}>{job.customer_name}</Text>
              <Text style={styles.meta}>
                #{job.confirmation_number || job.id} · {job.installation_date}
              </Text>
              <Text style={styles.meta}>{job.installation_address}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.kicker}>CLAIM BREAKDOWN</Text>
              {items.map((item, idx) => (
                <View key={idx} style={styles.rowBetween}>
                  <Text style={styles.itemLabel}>
                    {item.name} × {item.quantity}
                  </Text>
                  <Text style={styles.itemVal}>
                    RM{(Number(item.quantity) * Number(item.unit_rate)).toFixed(2)}
                  </Text>
                </View>
              ))}
              <View style={styles.totalBox}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalVal}>RM{total}</Text>
              </View>
            </View>
          </ScrollView>

          <View style={styles.bottom}>
            <TouchableOpacity
              style={[styles.primaryBtn, submitting && { opacity: 0.7 }]}
              disabled={submitting}
              onPress={handleSubmit}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Submit claim</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ModernAlert
        visible={alertState.visible}
        tone={alertState.tone}
        title={alertState.title}
        message={alertState.message}
        onConfirm={() => {
          const wasDone = alertState.done;
          setAlertState((prev) => ({ ...prev, visible: false }));
          if (wasDone) router.replace('/(tabs)/history');
        }}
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
  content: { padding: SPACING.l, gap: 16 },
  h2: { fontSize: 24, fontWeight: '700', color: COLORS.text },
  sub: { fontSize: 15, color: COLORS.textLight, lineHeight: 22 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 10,
  },
  kicker: { fontSize: 12, fontWeight: '700', color: COLORS.textLight },
  jobName: { fontSize: 19, fontWeight: '700', color: COLORS.text },
  meta: { fontSize: 14, color: COLORS.textLight },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemLabel: { fontSize: 15, color: COLORS.text },
  itemVal: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  totalBox: {
    backgroundColor: COLORS.mint,
    borderRadius: RADIUS.s,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  totalLabel: { fontSize: 18, color: COLORS.text },
  totalVal: { fontSize: 19, fontWeight: '700', color: COLORS.text },
  bottom: {
    backgroundColor: COLORS.white,
    padding: SPACING.l,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  primaryBtn: {
    minHeight: 54,
    borderRadius: RADIUS.l,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
});
