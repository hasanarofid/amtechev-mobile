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
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useAdminFilters, useAdminList } from '../../src/hooks/useAdminList';
import { reportPeriod } from '../../src/utils/reportPeriod.mjs';
import ModernAlert from '../../src/components/ModernAlert';
import Select2FilterBar from '../../src/components/Select2FilterBar';
import { adminService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';
import { getInitials } from '../../src/utils/format';
import { sanitizeUrl } from '../../src/utils/security';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'outstanding', label: 'Outstanding' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'paid', label: 'Paid' },
];

const STATUS_META = {
  submitted: { label: 'Submitted', bg: '#FEF3C7', color: '#B45309' },
  under_review: { label: 'Under Review', bg: '#FEF3C7', color: '#B45309' },
  approved: { label: 'Approved', bg: '#E0F2FE', color: '#0369A1' },
  rejected: { label: 'Rejected', bg: '#FEE2E2', color: '#B91C1C' },
  paid: { label: 'Paid', bg: '#E6F2E9', color: COLORS.primary },
};

export default function AdminReviewScreen() {
  const router = useRouter();
  const wide = useWindowDimensions().width >= 720;
  const [initials, setInitials] = useState('FN');
  const [search, setSearch] = useState('');
  const reset = useCallback(() => { setSearch(''); }, []);
  const { filter, setFilter, dateFilter, setDateFilter } = useAdminFilters(reset);
  const filterScroll = React.useRef(null);
  useEffect(() => {
    if (filter === 'paid') filterScroll.current?.scrollToEnd({ animated: false });
    if (filter === 'all' || filter === 'outstanding') filterScroll.current?.scrollTo({ x: 0, animated: false });
  }, [filter]);
  const { rows: claims, setRows: setClaims, loading, refreshing, hasMore, error, load: loadClaims } = useAdminList(
    adminService.getClaims, 'claims', filter, dateFilter
  );

  const [reviewClaim, setReviewClaim] = useState(null);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const [payClaim, setPayClaim] = useState(null);
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [payProofAsset, setPayProofAsset] = useState(null);

  const [proofViewerUrl, setProofViewerUrl] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [alertState, setAlertState] = useState({ visible: false, tone: 'success', title: '', message: '' });

  const [deductModalVisible, setDeductModalVisible] = useState(false);
  const [deductDesc, setDeductDesc] = useState('');
  const [deductAmount, setDeductAmount] = useState('');

  const [itemRejectTarget, setItemRejectTarget] = useState(null);
  const [itemRejectReason, setItemRejectReason] = useState('');

  const [editItemTarget, setEditItemTarget] = useState(null);
  const [editItemQty, setEditItemQty] = useState('');
  const [editItemRate, setEditItemRate] = useState('');
  const [editItemNotes, setEditItemNotes] = useState('');

  useEffect(() => {
    AsyncStorage.getItem('user').then((raw) => {
      if (!raw) return;
      try {
        const u = JSON.parse(raw);
        setInitials(getInitials(u?.name, 'FN'));
      } catch {
        // keep default
      }
    });
  }, []);


  const openReviewModal = (claim) => {
    setReviewClaim(claim);
    setRejectMode(false);
    setRejectReason('');
  };

  const openEditItemModal = (it) => {
    setEditItemTarget(it);
    setEditItemQty(String(Number(it.quantity || 1)));
    setEditItemRate(String(Number(it.unit_rate || 0)));
    setEditItemNotes(it.notes || '');
  };

  const handleSaveEditItem = async () => {
    if (!reviewClaim || !editItemTarget) return;
    const qty = parseFloat(editItemQty);
    const rate = parseFloat(editItemRate);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(rate) || rate < 0) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Invalid Values',
        message: 'Quantity must be greater than 0 and Rate must be 0 or higher.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await adminService.updateClaimItem(reviewClaim.id, editItemTarget.id, {
        quantity: qty,
        unit_rate: rate,
        notes: editItemNotes.trim() || undefined,
      });
      setEditItemTarget(null);
      await refreshSelectedClaim(reviewClaim.id);
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Update Failed',
        message: err?.response?.data?.message || 'Unable to update claim item.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewDecision = async (decision) => {
    if (!reviewClaim) return;
    if (decision === 'rejected' && !rejectReason.trim()) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Reason Required',
        message: 'Please provide a rejection/revision reason for the installer.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminService.reviewClaim(reviewClaim.id, {
        decision,
        rejection_reason: decision === 'rejected' ? rejectReason.trim() : undefined,
      });
      setReviewClaim(null);
      await loadClaims(true);
      setAlertState({
        visible: true,
        tone: decision === 'approved' ? 'success' : 'warning',
        title: decision === 'approved' ? 'Claim Approved' : 'Revision Requested',
        message: res.data?.message || 'Claim status updated and installer notified.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Review Failed',
        message: err?.response?.data?.message || 'Unable to update claim status.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const refreshSelectedClaim = async (claimId) => {
    const res = await adminService.getClaims(filter, { ...reportPeriod('all', dateFilter), page: Math.floor(claims.findIndex((c) => c.id === claimId) / 25) + 1 });
    const updatedList = res.data?.claims || [];
    setClaims((prev) => prev.map((c) => updatedList.find((item) => item.id === c.id) || c));
    const found = updatedList.find((c) => c.id === claimId);
    if (found) setReviewClaim(found);
  };

  const handleItemDecision = async (item, itemStatus, reason = '') => {
    if (!reviewClaim) return;
    setSubmitting(true);
    try {
      await adminService.reviewClaimItem(reviewClaim.id, item.id, {
        item_status: itemStatus,
        rejection_reason: itemStatus === 'rejected' ? reason.trim() : undefined,
      });
      setItemRejectTarget(null);
      setItemRejectReason('');
      await refreshSelectedClaim(reviewClaim.id);
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Item Update Failed',
        message: err?.response?.data?.message || 'Unable to update claim item.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddDeduction = async () => {
    if (!reviewClaim) return;
    const amt = parseFloat(deductAmount);
    if (!deductDesc.trim() || !Number.isFinite(amt) || amt <= 0) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Invalid Deduction',
        message: 'Please enter a description and positive RM amount.',
      });
      return;
    }
    setSubmitting(true);
    try {
      await adminService.addClaimDeduction(reviewClaim.id, {
        description: deductDesc.trim(),
        amount: amt,
      });
      setDeductModalVisible(false);
      setDeductDesc('');
      setDeductAmount('');
      await refreshSelectedClaim(reviewClaim.id);
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Deduction Failed',
        message: err?.response?.data?.message || 'Unable to apply deduction.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pickPaymentProof = async (source) => {
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Permission Required',
        message: 'Please allow camera/gallery access to attach transfer proof.',
      });
      return;
    }

    const res =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.6, mediaTypes: ['images'] })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.6, mediaTypes: ['images'] });

    if (!res.canceled && res.assets?.[0]) {
      setPayProofAsset(res.assets[0]);
    }
  };

  const handlePaySubmit = async () => {
    if (!payClaim) return;
    if (!payRef.trim() || !payProofAsset) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Incomplete Payment',
        message: 'Please enter payment reference and attach transfer proof.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('payment_reference', payRef.trim());
      if (payNotes.trim()) formData.append('notes', payNotes.trim());

      if (Platform.OS === 'web' && payProofAsset.file) {
        formData.append('payment_proof', payProofAsset.file);
      } else {
        formData.append('payment_proof', {
          uri: payProofAsset.uri,
          name: payProofAsset.fileName || `payment-proof-${Date.now()}.jpg`,
          type: payProofAsset.mimeType || 'image/jpeg',
        });
      }

      const res = await adminService.payClaim(payClaim.id, formData);
      setPayClaim(null);
      setPayRef('');
      setPayNotes('');
      setPayProofAsset(null);
      await loadClaims(true);
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Payment Recorded',
        message: res.data?.message || 'Claim marked as Paid and installer notified.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Payment Failed',
        message: err?.response?.data?.message || 'Unable to record payment.',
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
            searchPlaceholder="Search claim #, installer, customer..."
            dateFilter={dateFilter}
            onDateChange={setDateFilter}
          />

          <ScrollView
            contentContainerStyle={[styles.content, wide && styles.grid]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => { loadClaims(true); }} />
            }
          >
            {error ? (
              <TouchableOpacity style={[styles.emptyCard, { width: '100%' }]} onPress={() => loadClaims()}><Text style={styles.emptySub}>{error}</Text></TouchableOpacity>
            ) : loading ? (
              <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
            ) : (() => {
              const q = search.trim().toLowerCase();
              const filteredClaims = claims.filter((claim) => {
                if (!q) return true;
                return `${claim.claim_number || ''} ${claim.customer_name || ''} ${claim.installer_name || ''} ${claim.reference_number || ''}`
                  .toLowerCase()
                  .includes(q);
              });

              if (filteredClaims.length === 0) {
                return (
                  <View style={[styles.emptyCard, { width: '100%' }]}>
                    <Ionicons name="receipt-outline" size={32} color={COLORS.textLight} />
                    <Text style={styles.emptyTitle}>No claims found</Text>
                    <Text style={styles.emptySub}>Try adjusting your search or date filter.</Text>
                  </View>
                );
              }

              return filteredClaims.map((claim) => {
                const st = STATUS_META[claim.status] || STATUS_META.submitted;
                return (
                  <View key={claim.id} style={[styles.card, wide && styles.gridCard]}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.kicker}>#{claim.claim_number}</Text>
                      <Text style={styles.amount}>RM{Number(claim.total_amount || 0).toFixed(2)}</Text>
                    </View>

                    <Text style={styles.jobTitle}>{claim.customer_name || '-'}</Text>
                    <Text style={styles.meta}>
                      Installer: {claim.installer_name || '-'} · {claim.reference_number || '-'}
                    </Text>

                    <View style={styles.rowBetween}>
                      <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                        <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                      </View>
                      <Text style={styles.metaSmall}>
                        {claim.submitted_at ? String(claim.submitted_at).slice(0, 10) : '-'}
                      </Text>
                    </View>

                    <View style={styles.btnRow}>
                      <TouchableOpacity
                        style={styles.secondaryBtn}
                        activeOpacity={0.85}
                        onPress={() => openReviewModal(claim)}
                      >
                        <Text style={styles.secondaryBtnText}>Inspect Details</Text>
                      </TouchableOpacity>

                      {claim.status === 'approved' && (
                        <TouchableOpacity
                          style={styles.approveBtn}
                          activeOpacity={0.85}
                          onPress={() => {
                            setPayClaim(claim);
                            setPayRef('');
                            setPayNotes('');
                            setPayProofAsset(null);
                          }}
                        >
                          <Text style={styles.approveText}>Record Payment</Text>
                        </TouchableOpacity>
                      )}

                      {claim.status === 'paid' && claim.payment_proof_url && (
                        <TouchableOpacity
                          style={styles.approveBtn}
                          activeOpacity={0.85}
                          onPress={() => setProofViewerUrl(claim.payment_proof_url)}
                        >
                          <Text style={styles.approveText}>View Proof</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              });
            })()}
            {hasMore && !loading && !error && (
              <TouchableOpacity disabled={refreshing} style={[styles.emptyCard, { width: '100%' }]} onPress={() => loadClaims(false, true)}>
                <Text style={styles.emptyTitle}>{refreshing ? 'Loading…' : 'Load more'}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </View>

      {/* Review Claim Modal */}
      <Modal visible={Boolean(reviewClaim)} transparent animationType="fade" onRequestClose={() => setReviewClaim(null)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>#{reviewClaim?.claim_number}</Text>
              <TouchableOpacity onPress={() => setReviewClaim(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.meta}>
              {reviewClaim?.installer_name} · RM{Number(reviewClaim?.total_amount || 0).toFixed(2)}
            </Text>

            <View style={styles.breakdownBar}>
              <Text style={styles.breakdownText}>
                Labour: RM{Number(reviewClaim?.labour_total || 0).toFixed(2)}
              </Text>
              <Text style={styles.breakdownText}>
                Material: RM{Number(reviewClaim?.material_total || 0).toFixed(2)}
              </Text>
              <Text style={styles.breakdownText}>
                Mileage ({Number(reviewClaim?.mileage_km || 0).toFixed(1)}km): RM
                {Number(reviewClaim?.mileage_amount || 0).toFixed(2)}
              </Text>
            </View>

            <ScrollView style={styles.detailScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionLabel}>CLAIM ITEMS</Text>
                {reviewClaim && reviewClaim.status !== 'paid' ? (
                  <TouchableOpacity
                    onPress={() => {
                      setDeductDesc('');
                      setDeductAmount('');
                      setDeductModalVisible(true);
                    }}
                  >
                    <Text style={styles.deductLink}>+ Add Deduction</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              {(reviewClaim?.items || []).map((it) => (
                <View key={it.id} style={styles.itemRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text
                      style={[
                        styles.itemDesc,
                        it.item_status === 'rejected' && { textDecorationLine: 'line-through', color: COLORS.textLight },
                      ]}
                    >
                      {it.description} ({it.quantity}×)
                    </Text>
                    {it.supplier_name ? (
                      <Text style={styles.metaSmall}>
                        {it.supplier_name} · {it.purchase_reason || 'Material purchase'}
                      </Text>
                    ) : null}
                    {it.item_status === 'rejected' && it.rejection_reason ? (
                      <Text style={[styles.metaSmall, { color: COLORS.danger }]}>
                        Rejected: {it.rejection_reason}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={styles.itemAmt}>RM{Number(it.subtotal || 0).toFixed(2)}</Text>
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      {!['paid', 'rejected'].includes(reviewClaim?.status) && it.pricing_type !== 'deduction' ? (
                        <TouchableOpacity disabled={submitting} onPress={() => openEditItemModal(it)}>
                          <Ionicons name="create-outline" size={17} color="#2563EB" />
                        </TouchableOpacity>
                      ) : null}
                      {reviewClaim?.status !== 'paid' && it.item_group === 'material' ? (
                        <>
                          <TouchableOpacity
                            disabled={submitting}
                            onPress={() => handleItemDecision(it, 'approved')}
                          >
                            <Ionicons
                              name={it.item_status === 'approved' ? 'checkmark-circle' : 'checkmark-circle-outline'}
                              size={18}
                              color={COLORS.primary}
                            />
                          </TouchableOpacity>
                          <TouchableOpacity
                            disabled={submitting}
                            onPress={() => {
                              setItemRejectTarget(it);
                              setItemRejectReason('');
                            }}
                          >
                            <Ionicons
                              name={it.item_status === 'rejected' ? 'close-circle' : 'close-circle-outline'}
                              size={18}
                              color={COLORS.danger}
                            />
                          </TouchableOpacity>
                        </>
                      ) : null}
                    </View>
                  </View>
                </View>
              ))}

              <Text style={[styles.sectionLabel, { marginTop: 12 }]}>PHOTOS & RECEIPTS</Text>
              {!reviewClaim?.evidences?.length ? (
                <Text style={styles.metaSmall}>No attachments uploaded.</Text>
              ) : (
                reviewClaim.evidences.map((ev) => (
                  <View key={ev.id} style={styles.evidenceItem}>
                    {ev.file_url ? (
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => {
                          const safe = sanitizeUrl(ev.file_url);
                          if (safe) setProofViewerUrl(safe);
                        }}
                      >
                        <Image source={{ uri: ev.file_url }} style={styles.evidenceImg} resizeMode="cover" />
                      </TouchableOpacity>
                    ) : null}
                    <Text style={styles.metaSmall} numberOfLines={1}>
                      {ev.evidence_type === 'mileage_proof' ? 'Mileage proof: ' : ev.evidence_type === 'material_receipt' ? 'Receipt: ' : 'Photo: '}
                      {ev.original_name || 'Attachment'}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>

            {reviewClaim && reviewClaim.status !== 'paid' && (
              <>
                {rejectMode && (
                  <TextInput
                    style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
                    multiline
                    placeholder="Reason for rejection / revision..."
                    placeholderTextColor={COLORS.textLight}
                    value={rejectReason}
                    onChangeText={setRejectReason}
                  />
                )}

                <View style={styles.btnRow}>
                  <TouchableOpacity
                    style={styles.revisionBtn}
                    disabled={submitting}
                    onPress={() => {
                      if (!rejectMode) {
                        setRejectMode(true);
                      } else {
                        handleReviewDecision('rejected');
                      }
                    }}
                  >
                    <Text style={styles.revisionText}>
                      {rejectMode ? 'Submit Reject' : 'Request Revision'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.approveBtn, submitting && { opacity: 0.6 }]}
                    disabled={submitting}
                    onPress={() => handleReviewDecision('approved')}
                  >
                    <Text style={styles.approveText}>
                      {submitting ? 'Saving...' : 'Approve & Notify'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Record Payment Modal */}
      <Modal visible={Boolean(payClaim)} transparent animationType="fade" onRequestClose={() => setPayClaim(null)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Record Payment</Text>
              <TouchableOpacity onPress={() => setPayClaim(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.meta}>
              #{payClaim?.claim_number} · RM{Number(payClaim?.total_amount || 0).toFixed(2)}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Payment reference (e.g. TXN-123456)"
              placeholderTextColor={COLORS.textLight}
              value={payRef}
              onChangeText={setPayRef}
            />

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => pickPaymentProof('camera')}>
                <Text style={styles.secondaryBtnText}>Camera Proof</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => pickPaymentProof('gallery')}>
                <Text style={styles.secondaryBtnText}>Gallery Proof</Text>
              </TouchableOpacity>
            </View>

            {payProofAsset ? (
              <Image source={{ uri: payProofAsset.uri }} style={styles.proofPreview} resizeMode="cover" />
            ) : null}

            <TextInput
              style={styles.input}
              placeholder="Payment notes (optional)"
              placeholderTextColor={COLORS.textLight}
              value={payNotes}
              onChangeText={setPayNotes}
            />

            <TouchableOpacity
              style={[styles.modalPrimaryBtn, submitting && { opacity: 0.6 }]}
              disabled={submitting}
              onPress={handlePaySubmit}
            >
              <Text style={styles.approveText}>
                {submitting ? 'Recording...' : 'Confirm & Mark Paid'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Payment Proof Viewer Modal */}
      <Modal visible={Boolean(proofViewerUrl)} transparent animationType="fade" onRequestClose={() => setProofViewerUrl(null)}>
        <View style={styles.modalBackdropCenter}>
          <View style={styles.viewerCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Payment Proof</Text>
              <TouchableOpacity onPress={() => setProofViewerUrl(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            {proofViewerUrl?.toLowerCase().endsWith('.pdf') ? (
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => {
                  const safe = sanitizeUrl(proofViewerUrl);
                  if (safe) Linking.openURL(safe);
                }}
              >
                <Text style={styles.approveText}>Open PDF Proof</Text>
              </TouchableOpacity>
            ) : (
              <Image source={{ uri: proofViewerUrl }} style={styles.viewerImg} resizeMode="contain" />
            )}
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

      {/* Edit Claim Item Center Modal (Finance & Master Admin) */}
      <Modal
        visible={Boolean(editItemTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditItemTarget(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdropCenter}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Edit Claim Item</Text>
              <TouchableOpacity onPress={() => setEditItemTarget(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.metaSmall}>{editItemTarget?.description}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionLabel}>Quantity</Text>
                <TextInput
                  style={styles.input}
                  value={editItemQty}
                  onChangeText={setEditItemQty}
                  keyboardType="decimal-pad"
                  placeholder="1"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionLabel}>Unit Rate (RM)</Text>
                <TextInput
                  style={styles.input}
                  value={editItemRate}
                  onChangeText={setEditItemRate}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                />
              </View>
            </View>
            <Text style={styles.metaSmall}>
              New Subtotal: RM
              {(Math.max(0, parseFloat(editItemQty) || 0) * Math.max(0, parseFloat(editItemRate) || 0)).toFixed(2)}
            </Text>
            <TextInput
              style={styles.input}
              value={editItemNotes}
              onChangeText={setEditItemNotes}
              placeholder="Adjustment note (optional)..."
            />
            <TouchableOpacity
              style={[styles.modalPrimaryBtn, submitting && { opacity: 0.6 }]}
              disabled={submitting}
              onPress={handleSaveEditItem}
            >
              <Text style={styles.approveText}>{submitting ? 'Saving...' : 'Save Item Changes'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Authorised Deduction Center Modal */}
      <Modal
        visible={deductModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeductModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdropCenter}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Apply Authorised Deduction</Text>
              <TouchableOpacity onPress={() => setDeductModalVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Deduction reason / description"
              placeholderTextColor={COLORS.textLight}
              value={deductDesc}
              onChangeText={setDeductDesc}
            />
            <TextInput
              style={styles.input}
              placeholder="Amount (RM)"
              placeholderTextColor={COLORS.textLight}
              keyboardType="decimal-pad"
              value={deductAmount}
              onChangeText={setDeductAmount}
            />
            <TouchableOpacity
              style={[styles.modalPrimaryBtn, submitting && { opacity: 0.6 }]}
              disabled={submitting}
              onPress={handleAddDeduction}
            >
              <Text style={styles.approveText}>{submitting ? 'Applying...' : 'Apply Deduction'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Reject Material Item Center Modal */}
      <Modal
        visible={Boolean(itemRejectTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setItemRejectTarget(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdropCenter}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Reject Material Item</Text>
              <TouchableOpacity onPress={() => setItemRejectTarget(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.meta}>{itemRejectTarget?.description}</Text>
            <TextInput
              style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
              multiline
              placeholder="Reason for rejecting this item..."
              placeholderTextColor={COLORS.textLight}
              value={itemRejectReason}
              onChangeText={setItemRejectReason}
            />
            <TouchableOpacity
              style={[styles.modalPrimaryBtn, { backgroundColor: COLORS.danger }, submitting && { opacity: 0.6 }]}
              disabled={submitting}
              onPress={() => handleItemDecision(itemRejectTarget, 'rejected', itemRejectReason)}
            >
              <Text style={styles.approveText}>{submitting ? 'Saving...' : 'Confirm Reject Item'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  roleBadge: { backgroundColor: COLORS.mint, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  jobTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  amount: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  meta: { fontSize: 13, color: COLORS.textLight },
  metaSmall: { fontSize: 12, color: COLORS.textLight },
  statusPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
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
  approveBtn: {
    flex: 1,
    height: 40,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.m,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  revisionBtn: {
    flex: 1,
    height: 40,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: RADIUS.m,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revisionText: { color: '#B45309', fontSize: 13, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: SPACING.l,
  },
  modalBackdropCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: SPACING.l },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.l,
    gap: 12,
    maxHeight: '85%',
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  detailScroll: { maxHeight: 290 },
  sectionLabel: { fontSize: 11, fontWeight: '800', color: COLORS.textLight, marginBottom: 6 },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  itemDesc: { fontSize: 13, color: COLORS.text, flex: 1, paddingRight: 8 },
  itemAmt: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  evidenceItem: { marginBottom: 10, gap: 4 },
  evidenceImg: { width: '100%', height: 170, borderRadius: RADIUS.m, backgroundColor: '#F3F4F6' },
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
  proofPreview: { width: '100%', height: 150, borderRadius: RADIUS.m, backgroundColor: '#F3F4F6' },
  modalPrimaryBtn: {
    height: 46,
    borderRadius: RADIUS.m,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.l,
    gap: 12,
  },
  viewerImg: { width: '100%', height: 320, borderRadius: RADIUS.m, backgroundColor: '#F3F4F6' },
  breakdownBar: {
    backgroundColor: '#F3F4F6',
    borderRadius: RADIUS.m,
    padding: 8,
    gap: 2,
  },
  breakdownText: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  deductLink: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
});
