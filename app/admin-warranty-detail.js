import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import ModernAlert from '../src/components/ModernAlert';
import { adminService } from '../src/services/api';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';
import { sanitizeUrl } from '../src/utils/security';

const REG_STATUSES = [
  { key: 'pending', label: 'Pending' },
  { key: 'verified', label: 'Verified' },
  { key: 'rejected', label: 'Rejected' },
];

const INSP_STATUSES = [
  { key: 'pending', label: 'Pending' },
  { key: 'in_review', label: 'In Review' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'rejected', label: 'Rejected' },
];

export default function AdminWarrantyDetailScreen() {
  const router = useRouter();
  const { type = 'registration', id } = useLocalSearchParams();
  const warrantyType = String(type) === 'inspection' ? 'inspection' : 'registration';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [warranty, setWarranty] = useState(null);
  const [status, setStatus] = useState('pending');
  const [adminNotes, setAdminNotes] = useState('');
  const [installers, setInstallers] = useState([]);
  const [selectedInstallerId, setSelectedInstallerId] = useState(null);
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [assigning, setAssigning] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [alertState, setAlertState] = useState({ visible: false, tone: 'success', title: '', message: '' });

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [res, jobsRes] = await Promise.all([
        adminService.getWarrantyDetail(warrantyType, id),
        warrantyType === 'inspection' ? adminService.getJobs('all', { per_page: 1 }) : Promise.resolve(null),
      ]);
      const data = res.data?.warranty || null;
      setWarranty(data);
      if (data?.status) setStatus(data.status);
      if (data?.admin_notes) setAdminNotes(data.admin_notes);
      if (data?.scheduled_inspection_date) setVisitDate(String(data.scheduled_inspection_date).slice(0, 10));
      if (jobsRes?.data?.installers) setInstallers(jobsRes.data.installers);
    } catch {
      setWarranty(null);
    } finally {
      setLoading(false);
    }
  }, [warrantyType, id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleAssignInspection = async () => {
    if (!selectedInstallerId || !visitDate.trim()) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Incomplete Details',
        message: 'Please choose an installer and visit date (YYYY-MM-DD).',
      });
      return;
    }
    setAssigning(true);
    try {
      const res = await adminService.assignWarrantyInspection(id, {
        installer_id: selectedInstallerId,
        visit_date: visitDate.trim(),
      });
      await loadDetail();
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Inspection Assigned',
        message: res.data?.message || 'Charger inspection assigned to installer.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Assign Failed',
        message: err?.response?.data?.message || 'Unable to assign charger inspection.',
      });
    } finally {
      setAssigning(false);
    }
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      await adminService.updateWarrantyStatus(warrantyType, id, {
        status,
        admin_notes: adminNotes.trim() || undefined,
      });
      await loadDetail();
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Status Updated',
        message: 'Warranty status has been updated and customer notification email sent.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Update Failed',
        message: err?.response?.data?.message || 'Unable to update warranty status.',
      });
    } finally {
      setSaving(false);
    }
  };

  const statusOptions = warrantyType === 'inspection' ? INSP_STATUSES : REG_STATUSES;
  const mediaList =
    warrantyType === 'registration'
      ? warranty?.receipt_url
        ? [warranty.receipt_url]
        : []
      : warranty?.media_urls || [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {warrantyType === 'inspection' ? 'Warranty Inspection' : 'Warranty Registration'}
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : !warranty ? (
            <View style={styles.centerBox}>
              <Text style={styles.emptyText}>Warranty record not found.</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={styles.card}>
                <Text style={styles.kicker}>CUSTOMER &amp; PRODUCT DETAILS</Text>
                <View style={styles.row}><Text style={styles.label}>Customer</Text><Text style={styles.val}>{warranty.name}</Text></View>
                <View style={styles.row}><Text style={styles.label}>Phone</Text><Text style={styles.val}>{warranty.phone_number}</Text></View>
                <View style={styles.row}><Text style={styles.label}>Email</Text><Text style={styles.val}>{warranty.email || '-'}</Text></View>
                <View style={styles.row}><Text style={styles.label}>Receipt No.</Text><Text style={styles.val}>{warranty.receipt_number}</Text></View>
                <View style={styles.row}><Text style={styles.label}>Charger</Text><Text style={styles.val}>{warranty.charger_brand_model}</Text></View>
                {warrantyType === 'registration' ? (
                  <>
                    <View style={styles.row}><Text style={styles.label}>Serial No.</Text><Text style={styles.val}>{warranty.serial_number || '-'}</Text></View>
                    <View style={styles.row}><Text style={styles.label}>Purchase Date</Text><Text style={styles.val}>{warranty.purchase_date || '-'}</Text></View>
                  </>
                ) : (
                  <>
                    <View style={styles.row}><Text style={styles.label}>Issue Type</Text><Text style={styles.val}>{warranty.issue_type}</Text></View>
                    <View style={styles.row}><Text style={styles.label}>Address</Text><Text style={styles.val}>{warranty.address}</Text></View>
                    <Text style={styles.descText}>{warranty.issue_description}</Text>
                  </>
                )}
              </View>

              <View style={styles.card}>
                <Text style={styles.kicker}>
                  {warrantyType === 'registration' ? 'PURCHASE RECEIPT' : 'INSPECTION MEDIA'}
                </Text>
                {mediaList.length === 0 ? (
                  <Text style={styles.emptyText}>No attachment uploaded.</Text>
                ) : (
                  mediaList.map((url, idx) => {
                    const safe = sanitizeUrl(url);
                    const isPdf = String(url).toLowerCase().includes('.pdf');
                    return isPdf ? (
                      <TouchableOpacity
                        key={idx}
                        style={styles.pdfBtn}
                        onPress={() => safe && Linking.openURL(safe)}
                      >
                        <Ionicons name="document-text-outline" size={18} color={COLORS.primary} />
                        <Text style={styles.pdfBtnText}>Open Receipt PDF</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        key={idx}
                        activeOpacity={0.9}
                        onPress={() => safe && setPreviewUrl(safe)}
                      >
                        <Image source={{ uri: url }} style={styles.receiptImg} resizeMode="cover" />
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>

              <View style={styles.card}>
                <Text style={styles.kicker}>UPDATE STATUS &amp; NOTIFY CUSTOMER</Text>
                <View style={styles.chipWrap}>
                  {statusOptions.map((opt) => {
                    const active = status === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setStatus(opt.key)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TextInput
                  style={[styles.input, { minHeight: 74, textAlignVertical: 'top' }]}
                  multiline
                  placeholder="Admin notes (optional)..."
                  placeholderTextColor={COLORS.textLight}
                  value={adminNotes}
                  onChangeText={setAdminNotes}
                />

                <TouchableOpacity
                  style={[styles.primaryBtn, saving && { opacity: 0.6 }]}
                  disabled={saving}
                  onPress={handleUpdate}
                >
                  <Text style={styles.primaryBtnText}>
                    {saving ? 'Updating...' : 'Save & Notify Customer'}
                  </Text>
                </TouchableOpacity>
              </View>

              {warrantyType === 'inspection' ? (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>ASSIGN CHARGER INSPECTION (RM150 FLAT)</Text>
                  <View style={styles.chipWrap}>
                    {installers.map((inst) => {
                      const active = selectedInstallerId === inst.id;
                      return (
                        <TouchableOpacity
                          key={inst.id}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setSelectedInstallerId(inst.id)}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {inst.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <TextInput
                    style={styles.input}
                    value={visitDate}
                    onChangeText={setVisitDate}
                    placeholder="Visit Date (YYYY-MM-DD)"
                    placeholderTextColor={COLORS.textLight}
                  />
                  <TouchableOpacity
                    style={[styles.primaryBtn, assigning && { opacity: 0.6 }]}
                    disabled={assigning}
                    onPress={handleAssignInspection}
                  >
                    <Text style={styles.primaryBtnText}>
                      {assigning ? 'Assigning...' : 'Assign Inspection Job to Installer'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </ScrollView>
          )}
        </View>
      </View>

      <Modal visible={Boolean(previewUrl)} transparent animationType="fade" onRequestClose={() => setPreviewUrl(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.viewerCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.headerTitle}>Attachment Preview</Text>
              <TouchableOpacity onPress={() => setPreviewUrl(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            {previewUrl ? (
              <Image source={{ uri: previewUrl }} style={styles.viewerImg} resizeMode="contain" />
            ) : null}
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
  safeArea: { flex: 1, backgroundColor: COLORS.white },
  viewport: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? COLORS.canvas : COLORS.background,
    alignItems: 'center',
  },
  shell: { flex: 1, width: '100%', maxWidth: 800, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: SPACING.m,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyText: { fontSize: 13, color: COLORS.textLight },
  content: { padding: SPACING.m, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  kicker: { fontSize: 11, fontWeight: '700', color: COLORS.textLight, letterSpacing: 0.7 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  label: { fontSize: 13, color: COLORS.textLight },
  val: { fontSize: 13, fontWeight: '600', color: COLORS.text, flex: 1, textAlign: 'right' },
  descText: { fontSize: 13, color: COLORS.text, marginTop: 4, lineHeight: 19 },
  receiptImg: { width: '100%', height: 190, borderRadius: RADIUS.m, backgroundColor: '#F3F4F6' },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADIUS.m,
    backgroundColor: '#E6F2E9',
  },
  pdfBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  chipTextActive: { color: COLORS.white },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
    backgroundColor: COLORS.white,
    marginTop: 4,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.m,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  viewerCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  viewerImg: { width: '100%', height: 340, borderRadius: RADIUS.m, backgroundColor: '#F3F4F6' },
});
