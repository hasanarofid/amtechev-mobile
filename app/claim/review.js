import React, { useEffect, useMemo, useState } from 'react';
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
import ModernAlert from '../../src/components/ModernAlert';
import StepHeader from '../../src/components/StepHeader';
import { installerService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';
import { findMileageProof, requiresMileageProof } from '../../src/utils/mileage.mjs';

export default function ReviewClaimScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const job = useMemo(() => JSON.parse(params.job || '{}'), [params.job]);
  const items = useMemo(() => JSON.parse(params.items || '[]'), [params.items]);
  const total = params.total || '0.00';

  const [evidences, setEvidences] = useState([]);
  const [loadingEvidences, setLoadingEvidences] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alertState, setAlertState] = useState({
    visible: false,
    tone: 'success',
    title: '',
    message: '',
    done: false,
  });

  useEffect(() => {
    if (!job.id) {
      setLoadingEvidences(false);
      return;
    }
    installerService
      .getEvidences(job.id)
      .then((res) => setEvidences(res.data?.evidences || []))
      .catch(() => setEvidences([]))
      .finally(() => setLoadingEvidences(false));
  }, [job.id]);

  const workPhotos = evidences.filter((e) => e.evidence_type === 'work_photo');
  const receipts = evidences.filter((e) => e.evidence_type === 'material_receipt');
  const needsMileage = requiresMileageProof(items);
  const mileageProof = needsMileage && params.mileageProofId ? findMileageProof(evidences, params.mileageProofId) : null;

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        ...(mileageProof ? { mileage_proof_path: mileageProof.file_path } : {}),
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
              <View style={styles.rowBetween}>
                <Text style={styles.kicker}>SELECTED JOB</Text>
                <TouchableOpacity onPress={() => router.back()}>
                  <Text style={styles.editLink}>Edit</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.jobName}>{job.customer_name}</Text>
              <Text style={styles.meta}>
                #{job.confirmation_number || job.id} · {job.installation_date}
              </Text>
              <Text style={styles.meta}>{job.installation_address}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.kicker}>CLAIM DETAILS</Text>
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

            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.kicker}>PHOTOS &amp; RECEIPTS</Text>
                <TouchableOpacity onPress={() => router.back()}>
                  <Text style={styles.editLink}>Edit</Text>
                </TouchableOpacity>
              </View>
              {loadingEvidences ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <>
                  <View style={styles.attachSummary}>
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                    <Text style={styles.attachText}>
                      {workPhotos.length} installation {workPhotos.length === 1 ? 'photo' : 'photos'} ·{' '}
                      {receipts.length} {receipts.length === 1 ? 'receipt' : 'receipts'}
                    </Text>
                  </View>
                  {needsMileage && !mileageProof && <Text style={styles.meta}>Mileage proof unavailable. Go back and upload the route screenshot.</Text>}
                  {[...workPhotos, ...receipts, ...(mileageProof ? [mileageProof] : [])].map((ev) => (
                    <Text key={ev.id} style={styles.fileChip} numberOfLines={1}>
                      • {ev.original_name} ({ev.evidence_type === 'mileage_proof' ? 'Mileage proof' : ev.evidence_type === 'material_receipt' ? 'Receipt' : 'Photo'})
                    </Text>
                  ))}
                </>
              )}
            </View>
          </ScrollView>

          <View style={styles.bottom}>
            <TouchableOpacity
              style={[styles.primaryBtn, submitting && { opacity: 0.7 }]}
              disabled={submitting || loadingEvidences || (needsMileage && !mileageProof)}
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
  shell: { flex: 1, width: '100%', maxWidth: 800, backgroundColor: COLORS.background },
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
  editLink: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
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
  attachSummary: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  attachText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  fileChip: { fontSize: 13, color: COLORS.textLight },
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
