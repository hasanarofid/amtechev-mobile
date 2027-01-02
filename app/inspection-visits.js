import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import ModernAlert from '../src/components/ModernAlert';
import { installerService } from '../src/services/api';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';

export default function InspectionVisitsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rate, setRate] = useState(150);
  const [visits, setVisits] = useState([]);

  const [activeVisit, setActiveVisit] = useState(null);
  const [findings, setFindings] = useState('');
  const [solution, setSolution] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [alertState, setAlertState] = useState({ visible: false, tone: 'success', title: '', message: '' });

  const loadVisits = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await installerService.getInspectionVisits();
      setRate(Number(res.data?.inspection_rate || 150));
      setVisits(res.data?.visits || []);
    } catch {
      setVisits([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadVisits();
  }, [loadVisits]);

  const handleUploadMedia = async (source, isVideo = false) => {
    if (!activeVisit) return;
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Permission Required',
        message: 'Please allow camera or gallery access to upload inspection evidence.',
      });
      return;
    }

    const opts = isVideo
      ? { mediaTypes: ['videos'], videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium }
      : { mediaTypes: ['images'], quality: 0.7 };
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync(opts);
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    const formData = new FormData();
    formData.append('file', {
      uri: asset.uri,
      name: asset.fileName || `insp-${Date.now()}.${isVideo ? 'mp4' : 'jpg'}`,
      type: asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg'),
    });

    setUploading(true);
    try {
      await installerService.uploadInspectionVisitMedia(activeVisit.id, formData);
      await loadVisits(true);
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Uploaded',
        message: 'Inspection evidence uploaded.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Upload Failed',
        message: err?.response?.data?.message || 'Unable to upload file.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitClaim = async () => {
    if (!activeVisit) return;
    if (!findings.trim() || !solution.trim()) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Report Required',
        message: 'Please enter inspection findings and recommended solution.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await installerService.submitInspectionVisit(activeVisit.id, {
        findings: findings.trim(),
        solution: solution.trim(),
      });
      setActiveVisit(null);
      setFindings('');
      setSolution('');
      await loadVisits(true);
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Inspection Claim Submitted',
        message: res.data?.message || `Claim submitted for RM${rate.toFixed(2)} (No Transport).`,
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Submission Failed',
        message: err?.response?.data?.message || 'Unable to submit inspection claim.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={COLORS.text} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Charger Inspection</Text>
              <Text style={styles.headerSub}>Flat RM{rate.toFixed(2)} per visit · No transport claim</Text>
            </View>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.content}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadVisits(true)} />}
            >
              {visits.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Ionicons name="build-outline" size={36} color={COLORS.textLight} />
                  <Text style={styles.emptyTitle}>No Inspection Jobs Assigned</Text>
                  <Text style={styles.emptySub}>
                    Charger inspection jobs assigned by Admin (RM{rate.toFixed(2)} flat) will appear here.
                  </Text>
                </View>
              ) : (
                visits.map((v) => (
                  <View key={v.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.refText}>#{v.reference_number}</Text>
                      <Text style={styles.dateText}>{v.visit_date}</Text>
                    </View>
                    <Text style={styles.customerName}>{v.customer_name}</Text>
                    {v.charger_brand_model ? (
                      <Text style={styles.metaText}>Charger: {v.charger_brand_model}</Text>
                    ) : null}
                    <Text style={styles.metaText}>{v.customer_address}</Text>
                    <Text style={styles.issueText}>Issue: {v.customer_issue}</Text>

                    {v.claim ? (
                      <View style={styles.claimedPill}>
                        <Ionicons name="checkmark-circle" size={16} color={COLORS.primary} />
                        <Text style={styles.claimedText}>
                          Claimed {v.claim.claim_number} · RM{Number(v.claim.total_amount).toFixed(2)} ({v.claim.status})
                        </Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.primaryBtn}
                        onPress={() => {
                          setActiveVisit(v);
                          setFindings(v.findings || '');
                          setSolution(v.solution || '');
                        }}
                      >
                        <Text style={styles.primaryBtnText}>
                          Submit Inspection &amp; Claim RM{rate.toFixed(2)}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          )}
        </View>
      </View>

      <Modal visible={Boolean(activeVisit)} transparent animationType="fade" onRequestClose={() => setActiveVisit(null)}>
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Inspection Report (RM{rate.toFixed(2)})</Text>
              <TouchableOpacity onPress={() => setActiveVisit(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.metaText}>
              {activeVisit?.customer_name} · Inspection Only (No Transport)
            </Text>

            <TextInput
              style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
              multiline
              placeholder="Inspection findings (faulty MCB, loose cable, charger error)..."
              value={findings}
              onChangeText={setFindings}
            />
            <TextInput
              style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
              multiline
              placeholder="Recommended solution / action taken..."
              value={solution}
              onChangeText={setSolution}
            />

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={styles.secondaryBtn} disabled={uploading} onPress={() => handleUploadMedia('camera', false)}>
                <Ionicons name="camera-outline" size={16} color={COLORS.primary} />
                <Text style={styles.secondaryBtnText}>{uploading ? 'Uploading...' : 'Photo'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} disabled={uploading} onPress={() => handleUploadMedia('camera', true)}>
                <Ionicons name="videocam-outline" size={16} color={COLORS.primary} />
                <Text style={styles.secondaryBtnText}>Video</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} disabled={uploading} onPress={() => handleUploadMedia('gallery', false)}>
                <Ionicons name="images-outline" size={16} color={COLORS.primary} />
                <Text style={styles.secondaryBtnText}>Gallery</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, submitting && { opacity: 0.6 }]}
              disabled={submitting}
              onPress={handleSubmitClaim}
            >
              <Text style={styles.primaryBtnText}>
                {submitting ? 'Submitting...' : `Submit Claim (Inspection Only · RM${rate.toFixed(2)})`}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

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
  safeArea: { flex: 1, backgroundColor: COLORS.canvas },
  viewport: { flex: 1, alignItems: 'center' },
  shell: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 480 : '100%', backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: SPACING.l, paddingVertical: SPACING.m, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.divider },
  backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  headerSub: { fontSize: 12, color: COLORS.textLight },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: SPACING.l, gap: 12, paddingBottom: 32 },
  emptyCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.l, padding: 24, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: COLORS.divider },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 12, color: COLORS.textLight, textAlign: 'center' },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.l, padding: SPACING.m, borderWidth: 1, borderColor: COLORS.divider, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refText: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  dateText: { fontSize: 12, color: COLORS.textLight, fontWeight: '600' },
  customerName: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  metaText: { fontSize: 12, color: COLORS.textLight },
  issueText: { fontSize: 12, color: COLORS.text, backgroundColor: '#F8FAFC', padding: 8, borderRadius: 8 },
  claimedPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E6F2E9', padding: 10, borderRadius: RADIUS.m },
  claimedText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.m, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  primaryBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  input: { borderWidth: 1, borderColor: COLORS.divider, borderRadius: RADIUS.m, padding: 10, fontSize: 13, color: COLORS.text, backgroundColor: '#FAFDFB' },
  secondaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, borderColor: COLORS.primary, borderRadius: RADIUS.m, paddingVertical: 8, backgroundColor: '#F3FAF5' },
  secondaryBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
});
