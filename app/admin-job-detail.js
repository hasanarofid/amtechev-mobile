import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import InspectionReportModal from '../src/components/InspectionReportModal';
import ModernAlert from '../src/components/ModernAlert';
import { adminService } from '../src/services/api';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';
import { sanitizeUrl } from '../src/utils/security';

export default function AdminJobDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const [job, setJob] = useState(null);
  const [installers, setInstallers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [assignModal, setAssignModal] = useState(false);
  const [selectedInstallerId, setSelectedInstallerId] = useState(null);
  const [assignNotes, setAssignNotes] = useState('');

  const [reviewModal, setReviewModal] = useState(null); // { mode: 'inspection' | 'verify', decision: string }
  const [reviewNotes, setReviewNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const [zoomImageUrl, setZoomImageUrl] = useState(null);
  const [alertState, setAlertState] = useState({ visible: false, tone: 'success', title: '', message: '' });

  const loadDetail = useCallback(async (isRefresh = false) => {
    if (!id) return;
    if (!isRefresh) setLoading(true);
    try {
      const res = await adminService.getJobDetail(id);
      const data = res.data?.job || null;
      setJob(data);
      setInstallers(res.data?.installers || []);
      const lead = data?.assignments?.find((a) => a.job_role === 'lead') || data?.assignments?.[0];
      setSelectedInstallerId(lead?.installer_id || res.data?.installers?.[0]?.id || null);
    } catch {
      if (!isRefresh) setJob(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleAssignSubmit = async () => {
    if (!job || !selectedInstallerId) return;
    setSubmitting(true);
    try {
      const res = await adminService.assignInstaller(job.id, {
        installer_id: selectedInstallerId,
        job_role: 'lead',
        notes: assignNotes.trim() || undefined,
      });
      setAssignModal(false);
      await loadDetail(true);
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Installer Assigned',
        message: res.data?.message || 'Installer assigned and notified.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Assignment Failed',
        message: err?.response?.data?.message || 'Unable to assign installer.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const submitReviewAction = async () => {
    if (!job || !reviewModal) return;
    const needsNotes = reviewModal.decision !== 'approved' && reviewModal.decision !== 'verified';
    if (needsNotes && !reviewNotes.trim()) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Notes Required',
        message: 'Please provide clear notes for revision or rejection.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res =
        reviewModal.mode === 'inspection'
          ? await adminService.reviewSiteInspection(job.id, {
              decision: reviewModal.decision,
              review_notes: reviewNotes.trim() || undefined,
            })
          : await adminService.verifyInstallation(job.id, {
              decision: reviewModal.decision,
              verification_notes: reviewNotes.trim() || undefined,
            });
      setReviewModal(null);
      setReviewNotes('');
      await loadDetail(true);
      setAlertState({
        visible: true,
        tone: needsNotes ? 'warning' : 'success',
        title: 'Status Updated',
        message: res.data?.message || 'Updated successfully.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Action Failed',
        message: err?.response?.data?.message || 'Unable to update status.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const insp = job?.site_inspection;
  const reportAvailable = ['submitted', 'approved', 'revision_required', 'rejected'].includes(insp?.review_status);
  const comp = job?.completion;
  const cfg = job?.charging_config;
  const evidences = job?.evidences || [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={22} color={COLORS.text} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>
                {job ? `#${job.reference_number}` : 'Job Operations'}
              </Text>
              {job ? (
                <Text style={styles.headerSub}>
                  {(job.operational_status || 'assigned').replace(/_/g, ' ').toUpperCase()}
                </Text>
              ) : null}
            </View>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 48 }} />
          ) : !job ? (
            <View style={styles.centerBox}>
              <Text style={styles.meta}>Job record not found.</Text>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    setRefreshing(true);
                    loadDetail(true);
                  }}
                />
              }
            >
              {/* 1. Customer & Schedule */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Customer &amp; Job Summary</Text>
                <Row label="Customer" value={job.customer_name} />
                <Row label="WhatsApp" value={job.whatsapp_number || '-'} />
                <Row label="EV / Charger" value={`${job.ev_model || '-'} · ${job.wallbox_power || '-'}`} />
                <Row label="Schedule" value={`${job.installation_date || '-'} (${job.installation_time || '-'})`} />
                <Row label="Address" value={job.installation_address || '-'} />
                {job.check_in_at ? (
                  <Row label="Checked In" value={String(job.check_in_at).replace('T', ' ').slice(0, 16)} />
                ) : null}
                {job.status_reason ? <Row label="Status Reason" value={job.status_reason} /> : null}
              </View>

              {/* 2. Assigned Installers */}
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Assigned Installers</Text>
                  <TouchableOpacity style={styles.smallOutlineBtn} onPress={() => setAssignModal(true)}>
                    <Text style={styles.smallOutlineText}>
                      {job.assignments?.length ? 'Reassign' : 'Assign'}
                    </Text>
                  </TouchableOpacity>
                </View>
                {!job.assignments?.length ? (
                  <Text style={styles.meta}>No installer assigned yet.</Text>
                ) : (
                  job.assignments.map((a) => (
                    <Text key={a.id} style={styles.infoLine}>
                      • {a.installer_name} ({String(a.job_role || 'lead').toUpperCase()}) · {a.installer_phone || '-'}
                    </Text>
                  ))
                )}
              </View>

              {/* 3. Site Inspection */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Site Inspection</Text>
                {insp ? (
                  <>
                    <Row label="Review Status" value={String(insp.review_status || 'submitted').replace(/_/g, ' ').toUpperCase()} />
                    <Row label="Supply Phase" value={insp.supply_phase === 'three_phase' ? 'Three Phase' : 'Single Phase'} />
                    <Row label="Wallbox Location" value={insp.proposed_wallbox_location || '-'} />
                    <Row
                      label="TNB & Main Fuse"
                      value={`${insp.tnb_fuse_unable_to_verify ? 'UNABLE TO VERIFY' : insp.tnb_main_fuse_rating || '-'} · ${String(insp.tnb_upgrade_assessment || '-').replace(/_/g, ' ').toUpperCase()}`}
                    />
                    <Row
                      label="Grounding"
                      value={insp.grounding_included ? `Included (${insp.grounding_reading_ohm ?? '-'} Ω)` : 'Not Required / Optional'}
                    />
                    <Row label="Est. Cable" value={insp.est_cable_length_m ? `${insp.est_cable_length_m} m` : '-'} />
                    {insp.review_notes ? <Row label="Review Notes" value={insp.review_notes} /> : null}

                    {reportAvailable && (
                      <TouchableOpacity accessibilityRole="button" style={styles.videoBtn} onPress={() => setReportOpen(true)}>
                        <Ionicons name="document-text-outline" size={18} color={COLORS.primary} />
                        <Text style={styles.videoBtnText}>Customer PDF Report</Text>
                      </TouchableOpacity>
                    )}
                    {reportAvailable ? <View style={styles.btnRow}>
                      <TouchableOpacity
                        style={styles.revisionBtn}
                        onPress={() => {
                          setReviewNotes(insp.review_notes || '');
                          setReviewModal({ mode: 'inspection', decision: 'revision_required' });
                        }}
                      >
                        <Text style={styles.revisionText}>Insp. Revision</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.primaryBtn}
                        onPress={() => {
                          setReviewNotes('');
                          setReviewModal({ mode: 'inspection', decision: 'approved' });
                        }}
                      >
                        <Text style={styles.primaryBtnText}>Approve Insp.</Text>
                      </TouchableOpacity>
                    </View> : <Text style={styles.meta}>Site Inspection is still a draft.</Text>}
                  </>
                ) : (
                  <Text style={styles.meta}>No Site Inspection submitted yet.</Text>
                )}
              </View>

              {/* 4. Completion Report & EV Charging Config */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Completion &amp; EV Charging Config</Text>
                {comp ? (
                  <>
                    {comp.has_actual_quantities === false ? (
                      <Row label="Installation quantities" value="Not recorded · Manual claim" />
                    ) : (
                      <>
                        <Row label="Actual Cable" value={`${comp.actual_cable_length_m} m`} />
                        <Row
                          label="Extra Work"
                          value={`Holes: ${comp.actual_extra_holes} · Hacking: ${comp.actual_hacking_length_m}m · Rods: ${comp.actual_grounding_rods} · Box: ${comp.actual_enclosure_boxes}`}
                        />
                      </>
                    )}
                    <Row
                      label="Wallbox"
                      value={`${comp.wallbox_source === 'amtechev' ? 'Amtech EV' : 'External'} · SN: ${comp.wallbox_serial_number}`}
                    />
                    <Row label="Commissioning" value={String(comp.commissioning_result || 'not_tested').toUpperCase()} />
                    {cfg ? (
                      <Row
                        label="Currents (W / V / A)"
                        value={`Wallbox: ${cfg.wallbox_configured_current_a ?? '-'}A | Vehicle: ${cfg.vehicle_selected_current_a ?? '-'}A | Actual: ${
                          cfg.actual_test_status === 'tested'
                            ? `${cfg.actual_measured_current_a ?? '-'}A (${cfg.actual_charging_power_kw ?? '-'} kW)`
                            : 'Not Tested'
                        }`}
                      />
                    ) : null}
                  </>
                ) : (
                  <Text style={styles.meta}>Completion Report has not been submitted yet.</Text>
                )}
              </View>

              {/* 5. Photos & Mandatory Video */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Photos &amp; Videos ({evidences.length})</Text>
                {evidences.length === 0 ? (
                  <Text style={styles.meta}>No photos or videos uploaded yet.</Text>
                ) : (
                  evidences.map((ev) => {
                    const isVideo = ev.media_type === 'video' || ev.category === 'routing_video';
                    return (
                      <View key={ev.id} style={styles.evBox}>
                        {isVideo && ev.file_url ? (
                          <TouchableOpacity
                            style={styles.videoBtn}
                            onPress={() => {
                              const safe = sanitizeUrl(ev.file_url);
                              if (safe) Linking.openURL(safe);
                            }}
                          >
                            <Ionicons name="videocam-outline" size={18} color={COLORS.primary} />
                            <Text style={styles.videoBtnText}>Watch Cable Routing Video</Text>
                          </TouchableOpacity>
                        ) : ev.file_url ? (
                          <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={() => {
                              const safe = sanitizeUrl(ev.file_url);
                              if (safe) setZoomImageUrl(safe);
                            }}
                          >
                            <Image source={{ uri: ev.file_url }} style={styles.evImg} resizeMode="cover" />
                            <Text style={styles.tapHint}>Tap photo to zoom</Text>
                          </TouchableOpacity>
                        ) : null}
                        <Text style={styles.metaSmall}>{ev.category_label || ev.category}</Text>
                      </View>
                    );
                  })
                )}
              </View>

              {/* 6. Installation Work Verification */}
              {job.operational_status !== 'verified' && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Installation Work Verification</Text>
                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={styles.revisionBtn}
                      onPress={() => {
                        setReviewNotes(job.verification_notes || '');
                        setReviewModal({ mode: 'verify', decision: 'revision_required' });
                      }}
                    >
                      <Text style={styles.revisionText}>Request Revision</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.primaryBtn, evidences.length === 0 && { opacity: 0.5 }]}
                      disabled={evidences.length === 0}
                      onPress={() => {
                        setReviewNotes('');
                        setReviewModal({ mode: 'verify', decision: 'verified' });
                      }}
                    >
                      <Text style={styles.primaryBtnText}>Verify Job</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* 7. Recent Audit Log */}
              {job.audit_logs?.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Activity Audit Log</Text>
                  {job.audit_logs.map((log) => (
                    <View key={log.id} style={styles.logItem}>
                      <Text style={styles.logSummary}>{log.summary}</Text>
                      <Text style={styles.metaSmall}>
                        {log.actor_name || 'System'} · {log.created_at ? String(log.created_at).replace('T', ' ').slice(0, 16) : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </View>

      {reportOpen && job && <InspectionReportModal jobId={job.id} onClose={() => setReportOpen(false)} />}

      {/* Assign Installer Center Modal */}
      <Modal visible={assignModal} transparent animationType="fade" onRequestClose={() => setAssignModal(false)}>
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Assign Installer</Text>
              <TouchableOpacity onPress={() => setAssignModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 200 }}>
              {installers.map((inst) => {
                const selected = inst.id === selectedInstallerId;
                return (
                  <TouchableOpacity
                    key={inst.id}
                    style={[styles.instOption, selected && styles.instOptionActive]}
                    onPress={() => setSelectedInstallerId(inst.id)}
                  >
                    <Text style={styles.infoLine}>{inst.name}</Text>
                    <Ionicons
                      name={selected ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={selected ? COLORS.primary : COLORS.textLight}
                    />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TextInput
              style={styles.input}
              placeholder="Dispatch notes (optional)"
              placeholderTextColor={COLORS.textLight}
              value={assignNotes}
              onChangeText={setAssignNotes}
            />
            <TouchableOpacity style={styles.modalBtn} disabled={submitting} onPress={handleAssignSubmit}>
              <Text style={styles.primaryBtnText}>{submitting ? 'Assigning...' : 'Assign & Send Push'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Review / Verify Confirmation Center Modal */}
      <Modal visible={Boolean(reviewModal)} transparent animationType="fade" onRequestClose={() => setReviewModal(null)}>
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>
                {reviewModal?.decision === 'approved' || reviewModal?.decision === 'verified'
                  ? 'Confirm Approval'
                  : 'Request Revision'}
              </Text>
              <TouchableOpacity onPress={() => setReviewModal(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
              multiline
              placeholder="Notes / instructions..."
              placeholderTextColor={COLORS.textLight}
              value={reviewNotes}
              onChangeText={setReviewNotes}
            />
            <TouchableOpacity style={styles.modalBtn} disabled={submitting} onPress={submitReviewAction}>
              <Text style={styles.primaryBtnText}>{submitting ? 'Saving...' : 'Confirm'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Full Photo Zoom Center Modal */}
      <Modal visible={Boolean(zoomImageUrl)} transparent animationType="fade" onRequestClose={() => setZoomImageUrl(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Photo Preview</Text>
              <TouchableOpacity onPress={() => setZoomImageUrl(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            {zoomImageUrl ? <Image source={{ uri: zoomImageUrl }} style={styles.zoomImg} resizeMode="contain" /> : null}
            <TouchableOpacity style={styles.modalBtn} onPress={() => zoomImageUrl && Linking.openURL(zoomImageUrl)}>
              <Text style={styles.primaryBtnText}>Open Full Image</Text>
            </TouchableOpacity>
          </View>
        </View>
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

function Row({ label, value }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.canvas },
  viewport: { flex: 1, alignItems: 'center' },
  shell: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 430 : '100%', backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: SPACING.l, paddingVertical: SPACING.m, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.divider },
  backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  headerSub: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: SPACING.l, gap: 14, paddingBottom: 36 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.l, padding: SPACING.m, borderWidth: 1, borderColor: COLORS.divider, gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textLight },
  rowVal: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  infoLine: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  meta: { fontSize: 13, color: COLORS.textLight },
  metaSmall: { fontSize: 11, color: COLORS.textLight },
  smallOutlineBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: COLORS.primary },
  smallOutlineText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  primaryBtn: { flex: 1, height: 42, borderRadius: RADIUS.m, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.white },
  revisionBtn: { flex: 1, height: 42, borderRadius: RADIUS.m, borderWidth: 1, borderColor: '#D97706', backgroundColor: '#FFFBEB', alignItems: 'center', justifyContent: 'center' },
  revisionText: { fontSize: 13, fontWeight: '700', color: '#B45309' },
  evBox: { gap: 4, marginBottom: 6 },
  evImg: { width: '100%', height: 170, borderRadius: RADIUS.m, backgroundColor: '#F3F4F6' },
  tapHint: { fontSize: 11, fontWeight: '600', color: COLORS.primary, marginTop: 3 },
  videoBtn: { height: 44, borderRadius: RADIUS.m, borderWidth: 1, borderColor: COLORS.primary, backgroundColor: '#F3FAF5', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  videoBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  logItem: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingBottom: 6, gap: 2 },
  logSummary: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: SPACING.l },
  modalCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.l, gap: 12, maxHeight: '85%' },
  instOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: RADIUS.m, borderWidth: 1, borderColor: COLORS.divider, marginBottom: 8 },
  instOptionActive: { borderColor: COLORS.primary, backgroundColor: '#F3FAF5' },
  input: { borderWidth: 1, borderColor: COLORS.divider, borderRadius: RADIUS.m, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: COLORS.text, backgroundColor: '#FAFDFB' },
  modalBtn: { height: 46, borderRadius: RADIUS.m, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  zoomImg: { width: '100%', height: 340, borderRadius: RADIUS.m, backgroundColor: '#F3F4F6' },
});
