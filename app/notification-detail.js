import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ModernAlert from '../src/components/ModernAlert';
import { useTranslation } from '../src/i18n/translations';
import api, { installerService } from '../src/services/api';
import { enqueueOfflineAction, isNetworkOfflineError } from '../src/services/offlineQueue';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';

export default function NotificationDetailScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams();
  const [job, setJob] = useState(null);
  const [evidences, setEvidences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('in_progress');
  const [statusReason, setStatusReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [alertState, setAlertState] = useState({ visible: false, tone: 'warning', title: '', message: '' });

  const loadEvidences = useCallback(async () => {
    if (!id) return;
    try {
      const res = await installerService.getEvidences(id);
      setEvidences(res.data?.evidences || []);
    } catch {
      setEvidences([]);
    }
  }, [id]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [jobRes, evRes] = await Promise.all([
          api.get(`/v1/installer/jobs/${id}`),
          installerService.getEvidences(id).catch(() => ({ data: { evidences: [] } })),
        ]);
        if (mounted) {
          setJob(jobRes.data?.data || null);
          setEvidences(evRes.data?.evidences || []);
        }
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

  const workPhotos = evidences.filter((e) => e.evidence_type === 'work_photo' || !e.evidence_type);

  const pickAndUpload = async (source) => {
    if (!job?.id) return;
    let pickedAsset = null;
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setAlertState({
            visible: true,
            tone: 'warning',
            title: 'Camera Permission',
            message: 'Please allow camera access to take installation photos.',
          });
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setAlertState({
            visible: true,
            tone: 'warning',
            title: 'Gallery Permission',
            message: 'Please allow photo library access to select files.',
          });
          return;
        }
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ quality: 0.6, mediaTypes: ['images'] })
          : await ImagePicker.launchImageLibraryAsync({ quality: 0.6, mediaTypes: ['images'] });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      pickedAsset = asset;
      const fileName = asset.fileName || `work_photo-${Date.now()}.jpg`;
      const mimeType = asset.mimeType || 'image/jpeg';

      setUploading(true);
      const formData = new FormData();
      formData.append('evidence_type', 'work_photo');
      if (Platform.OS === 'web' && asset.file) {
        formData.append('file', asset.file);
      } else {
        formData.append('file', {
          uri: asset.uri,
          name: fileName,
          type: mimeType,
        });
      }

      await installerService.uploadEvidence(job.id, formData);
      await loadEvidences();
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Photo Uploaded',
        message: 'Installation evidence has been uploaded for Installation Admin verification.',
      });
    } catch (err) {
      if (isNetworkOfflineError(err) && Platform.OS !== 'web') {
        if (pickedAsset?.uri) {
          await enqueueOfflineAction({
            type: 'evidence_upload',
            confirmationId: job.id,
            refNo: job.ref_no,
            file: {
              uri: pickedAsset.uri,
              name: pickedAsset.fileName || `work_photo-${Date.now()}.jpg`,
              type: pickedAsset.mimeType || 'image/jpeg',
            },
            evidence_type: 'work_photo',
          });
          setAlertState({
            visible: true,
            tone: 'warning',
            title: t('offline_saved_title'),
            message: t('offline_saved_msg'),
          });
          return;
        }
      }
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Upload Failed',
        message: err?.response?.data?.message || 'Unable to upload file. Max 10 MB (JPG/PNG).',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteEvidence = async (evidenceId) => {
    try {
      await installerService.deleteEvidence(evidenceId);
      setEvidences((prev) => prev.filter((item) => item.id !== evidenceId));
    } catch {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Delete Failed',
        message: 'Could not remove file. Please try again.',
      });
    }
  };

  const handleCheckIn = async () => {
    if (!job?.id) return;
    setCheckingIn(true);
    try {
      let coords = {};
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.granted) {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      }
      const res = await installerService.checkInJob(job.id, coords);
      setJob((prev) => ({
        ...prev,
        check_in_at: res.data?.data?.check_in_at || new Date().toISOString(),
        operational_status: res.data?.data?.operational_status || 'in_progress',
      }));
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Check-In Recorded',
        message: 'Arrival has been logged. You may now proceed with Site Inspection.',
      });
    } catch (err) {
      if (isNetworkOfflineError(err)) {
        await enqueueOfflineAction({
          type: 'check_in',
          confirmationId: job.id,
          refNo: job.ref_no,
          payload: {},
        });
        setJob((prev) => ({
          ...prev,
          check_in_at: new Date().toISOString(),
          operational_status: 'in_progress',
        }));
        setAlertState({
          visible: true,
          tone: 'warning',
          title: t('offline_saved_title'),
          message: t('offline_saved_msg'),
        });
        return;
      }
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Check-In Failed',
        message: err?.response?.data?.message || 'Unable to record check-in right now.',
      });
    } finally {
      setCheckingIn(false);
    }
  };

  const handleSaveStatus = async () => {
    if (!job?.id) return;
    const needsReason = ['postponed', 'cancelled', 'further_assessment_required'].includes(selectedStatus);
    if (needsReason && !statusReason.trim()) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Reason Required',
        message: 'Please provide a reason for Postponed, Cancelled, or Further Assessment Required.',
      });
      return;
    }

    setUpdatingStatus(true);
    try {
      const res = await installerService.updateJobStatus(job.id, {
        operational_status: selectedStatus,
        status_reason: statusReason.trim() || undefined,
      });
      setJob((prev) => ({
        ...prev,
        operational_status: res.data?.operational_status || selectedStatus,
        status_reason: res.data?.status_reason || statusReason.trim(),
      }));
      setStatusModal(false);
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Status Updated',
        message: `Job status updated to ${selectedStatus.replace(/_/g, ' ').toUpperCase()}.`,
      });
    } catch (err) {
      if (isNetworkOfflineError(err)) {
        await enqueueOfflineAction({
          type: 'job_status',
          confirmationId: job.id,
          refNo: job.ref_no,
          payload: {
            operational_status: selectedStatus,
            status_reason: statusReason.trim() || undefined,
          },
        });
        setJob((prev) => ({
          ...prev,
          operational_status: selectedStatus,
          status_reason: statusReason.trim(),
        }));
        setStatusModal(false);
        setAlertState({
          visible: true,
          tone: 'warning',
          title: t('offline_saved_title'),
          message: t('offline_saved_msg'),
        });
        return;
      }
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Update Failed',
        message: err?.response?.data?.message || 'Unable to update job status.',
      });
    } finally {
      setUpdatingStatus(false);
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
            <Text style={styles.headerTitle}>{t('job_details_title')}</Text>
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
                  <DetailRow label={t('reference')} value={`#${job.reference_number}`} />
                  <DetailRow label={t('customer')} value={job.customer_name} />
                  <DetailRow label={t('whatsapp')} value={job.whatsapp_number || '-'} />
                  <DetailRow
                    label={t('ev_charger')}
                    value={`${job.ev_model || '-'} · ${job.wallbox_power || '-'}`}
                  />
                  <DetailRow
                    label={t('schedule')}
                    value={`${job.installation_date ? String(job.installation_date).slice(0, 10) : '-'} (${job.installation_time || '-'})`}
                  />
                  <DetailRow label={t('address')} value={job.installation_address || '-'} />
                  <DetailRow
                    label={t('status')}
                    value={(job.operational_status || 'assigned').replace(/_/g, ' ').toUpperCase()}
                  />
                  {job.check_in_at ? (
                    <DetailRow
                      label={t('checked_in')}
                      value={String(job.check_in_at).replace('T', ' ').slice(0, 16)}
                    />
                  ) : null}
                </View>

                <View style={styles.actionCard}>
                  <Text style={styles.evidenceTitle}>{t('field_ops_workflow')}</Text>
                  <View style={styles.uploadActionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.checkInBtn,
                        (checkingIn || Boolean(job.check_in_at)) && styles.checkedInBtn,
                      ]}
                      disabled={checkingIn}
                      onPress={handleCheckIn}
                    >
                      <Ionicons
                        name={job.check_in_at ? 'checkmark-circle' : 'location-outline'}
                        size={18}
                        color="#FFFFFF"
                      />
                      <Text style={styles.primaryBtnText}>
                        {checkingIn
                          ? t('checking_in_btn')
                          : job.check_in_at
                          ? t('checked_in_btn')
                          : t('check_in_btn')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.statusBtn}
                      onPress={() => {
                        setSelectedStatus(job.operational_status || 'in_progress');
                        setStatusReason(job.status_reason || '');
                        setStatusModal(true);
                      }}
                    >
                      <Ionicons name="sync-outline" size={18} color={COLORS.text} />
                      <Text style={styles.statusBtnText}>{t('update_status_btn')}</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={styles.inspectionBtn}
                    onPress={() =>
                      router.push({ pathname: '/site-inspection', params: { id: String(job.id) } })
                    }
                  >
                    <Ionicons name="clipboard-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.uploadBtnText}>{t('open_site_inspection')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.inspectionBtn}
                    onPress={() =>
                      router.push({ pathname: '/completion-report', params: { id: String(job.id) } })
                    }
                  >
                    <Ionicons name="checkmark-done-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.uploadBtnText}>{t('open_completion_report')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.inspectionBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/claim/auto-claim',
                        params: { id: String(job.id), ref_no: job.ref_no || '' },
                      })
                    }
                  >
                    <Ionicons name="receipt-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.uploadBtnText}>Submit Auto-Claim</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.card}>
                  <View style={styles.evidenceHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.evidenceTitle}>Upload Report and Site Photo</Text>
                      <Text style={styles.evidenceSub}>
                        Upload installation report &amp; site photos for admin verification.
                      </Text>
                    </View>
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>{workPhotos.length} uploaded</Text>
                    </View>
                  </View>

                  <View style={styles.uploadActionsRow}>
                    <TouchableOpacity
                      style={[styles.uploadBtn, uploading && { opacity: 0.6 }]}
                      activeOpacity={0.85}
                      disabled={uploading}
                      onPress={() => pickAndUpload('camera')}
                    >
                      <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
                      <Text style={styles.uploadBtnText}>{uploading ? 'Uploading...' : 'Camera'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.uploadBtn, uploading && { opacity: 0.6 }]}
                      activeOpacity={0.85}
                      disabled={uploading}
                      onPress={() => pickAndUpload('gallery')}
                    >
                      <Ionicons name="images-outline" size={18} color={COLORS.primary} />
                      <Text style={styles.uploadBtnText}>{uploading ? 'Uploading...' : 'Gallery'}</Text>
                    </TouchableOpacity>
                  </View>

                  {workPhotos.length > 0 && (
                    <View style={styles.fileList}>
                      {workPhotos.map((item) => (
                        <View key={item.id} style={styles.fileRow}>
                          <Ionicons name="image-outline" size={18} color={COLORS.primary} />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.fileName} numberOfLines={1}>
                              {item.original_name || 'Installation photo'}
                            </Text>
                            <Text style={styles.fileMeta}>Uploaded ✓</Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => handleDeleteEvidence(item.id)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Ionicons name="trash-outline" size={18} color="#A03B38" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

              </>
            )}
          </ScrollView>
        </View>
      </View>

      <Modal visible={statusModal} transparent animationType="fade" onRequestClose={() => setStatusModal(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.evidenceHeader}>
              <Text style={styles.evidenceTitle}>Update Job Status</Text>
              <TouchableOpacity onPress={() => setStatusModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.statusGrid}>
              {[
                { key: 'in_progress', label: 'In Progress' },
                { key: 'completed', label: 'Completed' },
                { key: 'pending', label: 'Pending' },
                { key: 'postponed', label: 'Postponed' },
                { key: 'cancelled', label: 'Cancelled' },
                { key: 'further_assessment_required', label: 'Further Assessment' },
              ].map((st) => {
                const active = selectedStatus === st.key;
                return (
                  <TouchableOpacity
                    key={st.key}
                    style={[styles.statusChip, active && styles.statusChipActive]}
                    onPress={() => setSelectedStatus(st.key)}
                  >
                    <Text style={[styles.statusChipText, active && styles.statusChipTextActive]}>
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              style={styles.reasonInput}
              multiline
              placeholder="Reason (required for Postponed, Cancelled, or Further Assessment)"
              placeholderTextColor={COLORS.textLight}
              value={statusReason}
              onChangeText={setStatusReason}
            />

            <TouchableOpacity
              style={[styles.primaryBtn, updatingStatus && { opacity: 0.6 }]}
              disabled={updatingStatus}
              onPress={handleSaveStatus}
            >
              <Text style={styles.primaryBtnText}>
                {updatingStatus ? 'Saving...' : 'Save Status'}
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
        onConfirm={() => setAlertState((prev) => ({ ...prev, visible: false }))}
      />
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
    paddingHorizontal: SPACING.l,
    paddingVertical: SPACING.m,
    backgroundColor: COLORS.white,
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
  content: { padding: SPACING.l, gap: 16 },
  centerBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 14, color: COLORS.textLight },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  detailRow: { gap: 2 },
  detailLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textLight },
  detailValue: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  evidenceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  evidenceTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  evidenceSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  countBadge: {
    backgroundColor: '#E6F2E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  uploadActionsRow: { flexDirection: 'row', gap: 10 },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: '#F3FAF5',
  },
  uploadBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  fileList: { gap: 8, marginTop: 4 },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fileName: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  fileMeta: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  actionCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  checkInBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  checkedInBtn: { backgroundColor: '#1E3A5F' },
  statusBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  statusBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  inspectionBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: '#F3FAF5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#F8FAFC',
  },
  statusChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  statusChipText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  statusChipTextActive: { color: '#FFFFFF' },
  reasonInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    minHeight: 72,
    textAlignVertical: 'top',
    fontSize: 13,
    color: COLORS.text,
  },
});

