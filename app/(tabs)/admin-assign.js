import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  useWindowDimensions,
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAdminFilters, useAdminList } from '../../src/hooks/useAdminList';
import ModernAlert from '../../src/components/ModernAlert';
import Select2FilterBar from '../../src/components/Select2FilterBar';
import { adminService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';
import { getInitials } from '../../src/utils/format';
import { sanitizeUrl } from '../../src/utils/security';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'completed_jobs', label: 'Completed + Verified' },
  { key: 'active_jobs', label: 'Active / Pending' },
  { key: 'tnb_upgrade', label: 'TNB Upgrades' },
  { key: 'pending_assignment', label: 'Pending' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'revision_required', label: 'Revision' },
  { key: 'verified', label: 'Verified' },
];

const STATUS_META = {
  pending_assignment: { label: 'Pending Assign', bg: '#F3F4F6', color: '#4B5563' },
  assigned: { label: 'Assigned', bg: '#E0F2FE', color: '#0369A1' },
  on_the_way: { label: 'On The Way', bg: '#E0E7FF', color: '#4338CA' },
  arrived: { label: 'Arrived', bg: '#FEF3C7', color: '#B45309' },
  in_progress: { label: 'In Progress', bg: '#FEF3C7', color: '#B45309' },
  completed: { label: 'Completed', bg: '#ECFDF5', color: '#047857' },
  revision_required: { label: 'Revision', bg: '#FEE2E2', color: '#B91C1C' },
  verified: { label: 'Verified', bg: '#E6F2E9', color: COLORS.primary },
};

export default function AdminAssignScreen() {
  const router = useRouter();
  const wide = useWindowDimensions().width >= 720;
  const [initials, setInitials] = useState('AD');
  const [search, setSearch] = useState('');
  const [installerFilter, setInstallerFilter] = useState('all');
  const reset = useCallback(() => { setSearch(''); setInstallerFilter('all'); }, []);
  const { filter, setFilter, dateFilter, setDateFilter } = useAdminFilters(reset);
  const filterScroll = React.useRef(null);
  useEffect(() => {
    if (['completed_jobs', 'active_jobs', 'tnb_upgrade'].includes(filter)) {
      filterScroll.current?.scrollTo({ x: 0, animated: false });
    }
  }, [filter]);
  const { rows: jobs, installers, loading, refreshing, hasMore, error, load: loadJobs } = useAdminList(
    adminService.getJobs, 'jobs', filter, dateFilter
  );

  const [assignJob, setAssignJob] = useState(null);
  const [selectedInstallerId, setSelectedInstallerId] = useState(null);
  const [assignNotes, setAssignNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [verifyJob, setVerifyJob] = useState(null);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [revisionMode, setRevisionMode] = useState(false);
  const [revisionNotes, setRevisionNotes] = useState('');

  const [alertState, setAlertState] = useState({ visible: false, tone: 'success', title: '', message: '' });

  useEffect(() => {
    AsyncStorage.getItem('user').then((raw) => {
      if (!raw) return;
      try {
        const u = JSON.parse(raw);
        setInitials(getInitials(u?.name, 'AD'));
      } catch {
        // keep default
      }
    });
  }, []);


  const openAssignModal = (job) => {
    setAssignJob(job);
    const currentLead = job.assignments?.find((a) => a.job_role === 'lead') || job.assignments?.[0];
    setSelectedInstallerId(currentLead?.installer_id || installers[0]?.id || null);
    setAssignNotes('');
  };

  const handleAssignSubmit = async () => {
    if (!assignJob || !selectedInstallerId) return;
    setSubmitting(true);
    try {
      const res = await adminService.assignInstaller(assignJob.id, {
        installer_id: selectedInstallerId,
        job_role: 'lead',
        notes: assignNotes.trim() || undefined,
      });
      setAssignJob(null);
      await loadJobs(true);
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Job Assigned & Push Sent',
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

  const openVerifyModal = (job) => {
    setVerifyJob(job);
    setRevisionMode(false);
    setRevisionNotes('');
  };

  const handleVerifyDecision = async (decision) => {
    if (!verifyJob) return;
    if (decision === 'revision_required' && !revisionNotes.trim()) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Notes Required',
        message: 'Please enter clear revision instructions for the installer.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminService.verifyInstallation(verifyJob.id, {
        decision,
        verification_notes: decision === 'revision_required' ? revisionNotes.trim() : undefined,
      });
      setVerifyJob(null);
      await loadJobs(true);
      setAlertState({
        visible: true,
        tone: decision === 'verified' ? 'success' : 'warning',
        title: decision === 'verified' ? 'Installation Verified' : 'Revision Requested',
        message: res.data?.message || 'Status updated and installer notified.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Verification Failed',
        message: err?.response?.data?.message || 'Unable to verify job.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInspectionReview = async (decision) => {
    if (!verifyJob) return;
    if ((decision === 'revision_required' || decision === 'rejected') && !revisionNotes.trim()) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Notes Required',
        message: 'Please enter review notes before requesting revision or rejecting.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminService.reviewSiteInspection(verifyJob.id, {
        decision,
        review_notes: revisionNotes.trim() || undefined,
      });
      setVerifyJob(null);
      await loadJobs(true);
      setAlertState({
        visible: true,
        tone: decision === 'approved' ? 'success' : 'warning',
        title: 'Site Inspection Updated',
        message: res.data?.message || 'Site Inspection review saved.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Review Failed',
        message: err?.response?.data?.message || 'Unable to update Site Inspection.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Operations</Text>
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
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/profile')}
                style={styles.avatarBtn}
                accessibilityLabel="Profile"
              >
                <Text style={styles.avatarText}>{initials}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.filterWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              ref={filterScroll}
              contentContainerStyle={styles.filterContent}
            >
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <TouchableOpacity
                    key={f.key}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                    onPress={() => setFilter(f.key)}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <Select2FilterBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search ref #, customer, address..."
            dateFilter={dateFilter}
            onDateChange={setDateFilter}
            selectLabel="Installer"
            selectOptions={[
              { key: 'all', label: 'All Installers' },
              { key: 'unassigned', label: 'Unassigned Only' },
              ...installers.map((inst) => ({ key: String(inst.id), label: inst.name })),
            ]}
            selectValue={installerFilter}
            onSelectChange={setInstallerFilter}
          />

          <ScrollView
            contentContainerStyle={[styles.content, wide && styles.grid]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => { loadJobs(true); }} />
            }
          >
            {error ? (
              <TouchableOpacity style={[styles.emptyCard, { width: '100%' }]} onPress={() => loadJobs()}><Text style={styles.emptySub}>{error}</Text></TouchableOpacity>
            ) : loading ? (
              <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
            ) : (() => {
              const q = search.trim().toLowerCase();
              const filteredJobs = jobs.filter((job) => {
                if (installerFilter === 'unassigned') {
                  if ((job.assignments || []).length > 0) return false;
                } else if (installerFilter !== 'all') {
                  const hasInst = (job.assignments || []).some(
                    (a) => String(a.installer_id) === String(installerFilter)
                  );
                  if (!hasInst) return false;
                }
                if (!q) return true;
                return `${job.reference_number || ''} ${job.customer_name || ''} ${job.installation_address || ''}`
                  .toLowerCase()
                  .includes(q);
              });

              if (filteredJobs.length === 0) {
                return (
                  <View style={[styles.emptyCard, { width: '100%' }]}>
                    <Ionicons name="briefcase-outline" size={32} color={COLORS.textLight} />
                    <Text style={styles.emptyTitle}>No installation jobs</Text>
                    <Text style={styles.emptySub}>Try adjusting your search, date, or installer filter.</Text>
                  </View>
                );
              }

              return filteredJobs.map((job) => {
                const st = STATUS_META[job.operational_status] || STATUS_META.pending_assignment;
                const lead = job.assignments?.find((a) => a.job_role === 'lead') || job.assignments?.[0];
                const evCount = job.evidences?.length || 0;

                return (
                  <View key={job.id} style={[styles.card, wide && styles.gridCard]}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() =>
                        router.push({ pathname: '/admin-job-detail', params: { id: String(job.id) } })
                      }
                    >
                      <View style={styles.rowBetween}>
                        <Text style={styles.kicker}>#{job.reference_number || job.id} · View Full Details →</Text>
                        <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                          <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                        </View>
                      </View>

                      <Text style={styles.jobTitle}>{job.customer_name || 'Customer'}</Text>
                      <Text style={styles.meta} numberOfLines={2}>
                        {job.installation_address || '-'}
                      </Text>
                    </TouchableOpacity>
                    <Text style={styles.metaSmall}>
                      {job.installation_date || '-'} · {job.wallbox_power || '-'} · {evCount} file(s)
                      {job.site_inspection ? ` · Insp: ${String(job.site_inspection.review_status || 'submitted').toUpperCase()}` : ''}
                    </Text>

                    <View style={styles.assignedRow}>
                      <Ionicons name="person-outline" size={14} color={COLORS.textLight} />
                      <Text style={styles.assignedText}>
                        {lead ? `${lead.installer_name} (${lead.installer_phone || '-'})` : 'Unassigned'}
                      </Text>
                    </View>

                    <View style={styles.btnRow}>
                      <TouchableOpacity
                        style={styles.secondaryBtn}
                        activeOpacity={0.85}
                        onPress={() => openAssignModal(job)}
                      >
                        <Text style={styles.secondaryBtnText}>
                          {lead ? 'Reassign' : 'Assign Installer'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.primaryBtn, job.operational_status === 'verified' && styles.verifiedBtn]}
                        activeOpacity={0.85}
                        onPress={() => openVerifyModal(job)}
                      >
                        <Text style={styles.primaryBtnText}>
                          {job.operational_status === 'verified' ? 'View Evidence' : 'Verify Job'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              });
            })()}
            {hasMore && !loading && !error && (
              <TouchableOpacity disabled={refreshing} style={[styles.primaryBtn, { width: '100%' }]} onPress={() => loadJobs(false, true)}>
                <Text style={styles.primaryBtnText}>{refreshing ? 'Loading…' : 'Load more'}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </View>

      {/* Assign Installer Modal */}
      <Modal visible={Boolean(assignJob)} transparent animationType="fade" onRequestClose={() => setAssignJob(null)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Assign Installer</Text>
              <TouchableOpacity onPress={() => setAssignJob(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.meta}>
              #{assignJob?.reference_number} · {assignJob?.customer_name}
            </Text>

            <ScrollView style={styles.installerList} showsVerticalScrollIndicator={false}>
              {installers.map((inst) => {
                const selected = inst.id === selectedInstallerId;
                return (
                  <TouchableOpacity
                    key={inst.id}
                    style={[styles.installerOption, selected && styles.installerOptionActive]}
                    onPress={() => setSelectedInstallerId(inst.id)}
                  >
                    <View>
                      <Text style={styles.installerName}>{inst.name}</Text>
                      <Text style={styles.metaSmall}>{inst.phone || inst.email}</Text>
                    </View>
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
              placeholder="Dispatch instructions (optional)"
              placeholderTextColor={COLORS.textLight}
              value={assignNotes}
              onChangeText={setAssignNotes}
            />

            <TouchableOpacity
              style={[styles.modalPrimaryBtn, submitting && { opacity: 0.6 }]}
              disabled={submitting || !selectedInstallerId}
              onPress={handleAssignSubmit}
            >
              <Text style={styles.primaryBtnText}>
                {submitting ? 'Assigning...' : 'Assign & Send Push'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Verify Installation Modal */}
      <Modal visible={Boolean(verifyJob)} transparent animationType="fade" onRequestClose={() => setVerifyJob(null)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Installation Evidence</Text>
              <TouchableOpacity onPress={() => setVerifyJob(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.meta}>
              #{verifyJob?.reference_number} · {verifyJob?.customer_name}
            </Text>

            <ScrollView style={styles.evidenceList} showsVerticalScrollIndicator={false}>
              {verifyJob?.site_inspection ? (
                <View style={styles.inspBox}>
                  <Text style={styles.inspTitle}>
                    Site Inspection ({String(verifyJob.site_inspection.review_status || 'submitted').toUpperCase()})
                  </Text>
                  <Text style={styles.metaSmall}>
                    Phase: {verifyJob.site_inspection.supply_phase === 'three_phase' ? 'Three Phase' : 'Single Phase'} · TNB: {String(verifyJob.site_inspection.tnb_upgrade_assessment || '-').replace(/_/g, ' ').toUpperCase()}
                  </Text>
                  <Text style={styles.metaSmall}>
                    Wallbox: {verifyJob.site_inspection.proposed_wallbox_location || '-'} · Est: {verifyJob.site_inspection.est_cable_length_m || '-'}m
                  </Text>
                  {['submitted', 'revision_required', 'rejected'].includes(verifyJob.site_inspection.review_status) && (
                    <View style={[styles.btnRow, { marginTop: 8 }]}>
                      <TouchableOpacity
                        style={styles.revisionBtn}
                        disabled={submitting}
                        onPress={() => {
                          if (!revisionMode) {
                            setRevisionMode(true);
                          } else {
                            handleInspectionReview('revision_required');
                          }
                        }}
                      >
                        <Text style={styles.revisionBtnText}>
                          {revisionMode ? 'Submit Insp. Rev' : 'Insp. Revision'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.modalVerifyBtn}
                        disabled={submitting}
                        onPress={() => handleInspectionReview('approved')}
                      >
                        <Text style={styles.primaryBtnText}>Approve Insp.</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ) : null}

              {!verifyJob?.evidences?.length ? (
                <View style={styles.emptyEvidence}>
                  <Ionicons name="images-outline" size={28} color={COLORS.textLight} />
                  <Text style={styles.metaSmall}>
                    No site photos uploaded by installer yet.
                  </Text>
                </View>
              ) : (
                verifyJob.evidences.map((ev) => {
                  const isVideo = ev.media_type === 'video' || ev.category === 'routing_video';
                  return (
                    <View key={ev.id} style={styles.evidenceItem}>
                      {isVideo && ev.file_url ? (
                        <TouchableOpacity
                          style={styles.videoLinkBtn}
                          onPress={() => {
                            const safe = sanitizeUrl(ev.file_url);
                            if (safe) Linking.openURL(safe);
                          }}
                        >
                          <Ionicons name="videocam-outline" size={18} color={COLORS.primary} />
                          <Text style={styles.videoLinkText}>Watch Cable Routing Video</Text>
                        </TouchableOpacity>
                      ) : ev.file_url ? (
                        <TouchableOpacity
                          activeOpacity={0.9}
                          onPress={() => {
                            const safe = sanitizeUrl(ev.file_url);
                            if (safe) setPreviewImageUrl(safe);
                          }}
                        >
                          <Image source={{ uri: ev.file_url }} style={styles.evidenceImg} resizeMode="cover" />
                          <Text style={styles.tapPreviewHint}>Tap photo to zoom</Text>
                        </TouchableOpacity>
                      ) : null}
                      <Text style={styles.metaSmall} numberOfLines={1}>
                        {ev.original_name || (isVideo ? 'Cable Routing Video' : 'Site photo')}
                      </Text>
                    </View>
                  );
                })
              )}
            </ScrollView>

            {verifyJob?.operational_status !== 'verified' && (
              <>
                {revisionMode && (
                  <TextInput
                    style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
                    multiline
                    placeholder="Reason / revision instructions for installer..."
                    placeholderTextColor={COLORS.textLight}
                    value={revisionNotes}
                    onChangeText={setRevisionNotes}
                  />
                )}

                <View style={styles.btnRow}>
                  <TouchableOpacity
                    style={styles.revisionBtn}
                    disabled={submitting}
                    onPress={() => {
                      if (!revisionMode) {
                        setRevisionMode(true);
                      } else {
                        handleVerifyDecision('revision_required');
                      }
                    }}
                  >
                    <Text style={styles.revisionBtnText}>
                      {revisionMode ? 'Submit Revision' : 'Request Revision'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.modalVerifyBtn,
                      (!verifyJob?.evidences?.length || submitting) && { opacity: 0.5 },
                    ]}
                    disabled={!verifyJob?.evidences?.length || submitting}
                    onPress={() => handleVerifyDecision('verified')}
                  >
                    <Text style={styles.primaryBtnText}>
                      {submitting ? 'Saving...' : 'Verify Job'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={Boolean(previewImageUrl)} transparent animationType="fade" onRequestClose={() => setPreviewImageUrl(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Photo Preview</Text>
              <TouchableOpacity onPress={() => setPreviewImageUrl(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            {previewImageUrl ? (
              <Image source={{ uri: previewImageUrl }} style={styles.zoomImg} resizeMode="contain" />
            ) : null}
            <TouchableOpacity
              style={styles.modalPrimaryBtn}
              onPress={() => {
                if (previewImageUrl) Linking.openURL(previewImageUrl);
              }}
            >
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
        onConfirm={() => setAlertState({ visible: false, tone: 'success', title: '', message: '' })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.canvas },
  viewport: { flex: 1, alignItems: 'center' },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 960,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.l,
    paddingVertical: SPACING.m,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 19, fontWeight: '800', color: COLORS.text },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  roleBadge: {
    backgroundColor: COLORS.mint,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  roleBadgeText: { fontSize: 10, fontWeight: '700', color: COLORS.primary },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.mint,
    borderWidth: 1,
    borderColor: '#C5E1CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  filterWrap: {
    height: 54,
    flexGrow: 0,
    flexShrink: 0,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    justifyContent: 'center',
  },
  filterContent: { paddingHorizontal: SPACING.l, gap: 8, alignItems: 'center' },
  filterPill: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#F3F6F4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterPillActive: { backgroundColor: COLORS.primary },
  filterText: { fontSize: 12, fontWeight: '700', color: COLORS.textLight },
  filterTextActive: { color: COLORS.white },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start' },
  gridCard: { width: '48.5%' },
  content: { padding: SPACING.l, gap: 12, paddingBottom: 32 },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.divider,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 12, color: COLORS.textLight },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    padding: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 6,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  statusPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  jobTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 13, color: COLORS.textLight },
  metaSmall: { fontSize: 12, color: COLORS.textLight },
  assignedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  assignedText: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  secondaryBtn: {
    flex: 1,
    height: 40,
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: COLORS.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  primaryBtn: {
    flex: 1,
    height: 40,
    borderRadius: RADIUS.m,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedBtn: { backgroundColor: '#1E3A5F' },
  primaryBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.white },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: SPACING.l,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.l,
    gap: 12,
    maxHeight: '85%',
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  installerList: { maxHeight: 220 },
  installerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: COLORS.divider,
    marginBottom: 8,
  },
  installerOptionActive: { borderColor: COLORS.primary, backgroundColor: '#F3FAF5' },
  installerName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  input: {
    borderWidth: 1,
    borderColor: COLORS.divider,
    borderRadius: RADIUS.m,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
    backgroundColor: '#FAFDFB',
  },
  modalPrimaryBtn: {
    height: 48,
    borderRadius: RADIUS.m,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  evidenceList: { maxHeight: 280 },
  emptyEvidence: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  evidenceItem: { marginBottom: 12, gap: 4 },
  evidenceImg: { width: '100%', height: 180, borderRadius: RADIUS.m, backgroundColor: '#F3F4F6' },
  revisionBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: '#D97706',
    backgroundColor: '#FFFBEB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  revisionBtnText: { fontSize: 13, fontWeight: '700', color: '#B45309' },
  modalVerifyBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.m,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inspBox: {
    backgroundColor: '#F3FAF5',
    borderWidth: 1,
    borderColor: '#C5E1CE',
    borderRadius: RADIUS.m,
    padding: 12,
    marginBottom: 12,
    gap: 4,
  },
  inspTitle: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  videoLinkBtn: {
    height: 44,
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: '#F3FAF5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  videoLinkText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  tapPreviewHint: { fontSize: 11, fontWeight: '600', color: COLORS.primary, marginTop: 4 },
  zoomImg: { width: '100%', height: 340, borderRadius: RADIUS.m, backgroundColor: '#F3F4F6' },
});
