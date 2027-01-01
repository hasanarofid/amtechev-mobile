import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  useWindowDimensions,
  Image,
  KeyboardAvoidingView,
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
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ModernAlert from '../../src/components/ModernAlert';
import { installerService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';
import { mileageRouteUrl } from '../../src/utils/mileage.mjs';
import { labourItems, quantityFields, validQuantities } from '../../src/utils/autoClaim.mjs';

export default function AutoClaimScreen() {
  const router = useRouter();
  const wide = useWindowDimensions().width >= 720;
  const { id, ref_no } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [quantities, setQuantities] = useState(null);
  const [editing, setEditing] = useState(false);

  const [alreadyClaimed, setAlreadyClaimed] = useState(false);
  const [existingClaimNumber, setExistingClaimNumber] = useState(null);
  const [breakdown, setBreakdown] = useState(null);
  const [installerNotes, setInstallerNotes] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [mileageRate, setMileageRate] = useState(0.7);
  const [mileageKmInput, setMileageKmInput] = useState('');
  const [mileageProofPath, setMileageProofPath] = useState('');
  const [mileageProofPreview, setMileageProofPreview] = useState('');
  const [uploadingMileageProof, setUploadingMileageProof] = useState(false);

  // Itemized material purchases
  const [materials, setMaterials] = useState([]);
  const [matModalVisible, setMatModalVisible] = useState(false);
  const [matName, setMatName] = useState('');
  const [matSupplier, setMatSupplier] = useState('');
  const [matQty, setMatQty] = useState('1');
  const [matUnitPrice, setMatUnitPrice] = useState('');
  const [matReason, setMatReason] = useState('');
  const [matReceiptPath, setMatReceiptPath] = useState('');
  const [matReceiptPreview, setMatReceiptPreview] = useState('');

  const [alertState, setAlertState] = useState({
    visible: false,
    tone: 'success',
    title: '',
    message: '',
    onDone: null,
  });

  const loadPreview = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await installerService.getAutoClaimPreview(id);
      setAlreadyClaimed(Boolean(res.data?.already_claimed));
      setExistingClaimNumber(res.data?.existing_claim_number || null);
      setBreakdown(res.data?.breakdown || null);
      const suggested = res.data?.suggested_quantities;
      setQuantities(suggested ? Object.fromEntries(quantityFields.map(([key]) => [key, String(suggested[key] ?? '')])) : null);
      setEditing(Boolean(suggested && !validQuantities(suggested)));
      setCustomerAddress(res.data?.installation_address || '');
      const rateFromServer = Number(res.data?.mileage_rate ?? res.data?.breakdown?.mileage?.rate_per_km ?? 0.7);
      setMileageRate(rateFromServer > 0 ? rateFromServer : 0.7);
      const initialKm = Number(res.data?.breakdown?.mileage?.distance_km || 0);
      if (initialKm > 0) {
        setMileageKmInput(String(initialKm));
      }
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          'Unable to load claim preview. Please complete the Completion Report first.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  const pickReceipt = async (source) => {
    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (perm.status !== 'granted') {
        setAlertState({
          visible: true,
          tone: 'danger',
          title: 'Permission Required',
          message: 'Please grant camera or gallery permission to upload a receipt.',
        });
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ quality: 0.75 })
          : await ImagePicker.launchImageLibraryAsync({ quality: 0.75 });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];

      setUploadingReceipt(true);
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        name: asset.fileName || `receipt_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      formData.append('evidence_type', 'material_receipt');
      formData.append('stage', 'material');
      formData.append('category', 'other');

      const uploadRes = await installerService.uploadEvidence(id, formData);
      const filePath = uploadRes.data?.evidence?.file_path;
      if (!filePath) throw new Error('Missing file path');

      setMatReceiptPath(filePath);
      setMatReceiptPreview(asset.uri);
    } catch (_e) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Upload Failed',
        message: 'Could not upload receipt photo. Please try again.',
      });
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleAddMaterial = () => {
    const qtyNum = parseFloat(matQty);
    const priceNum = parseFloat(matUnitPrice);
    if (!matName.trim() || !matSupplier.trim() || !matReason.trim() || !matReceiptPath) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Incomplete Material Item',
        message: 'Item name, supplier, reason, and receipt photo are required.',
      });
      return;
    }
    if (!Number.isFinite(qtyNum) || qtyNum <= 0 || !Number.isFinite(priceNum) || priceNum <= 0) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Invalid Quantity or Price',
        message: 'Quantity and unit price must be greater than zero.',
      });
      return;
    }

    setMaterials((prev) => [
      ...prev,
      {
        local_id: String(Date.now()),
        item_name: matName.trim(),
        supplier_name: matSupplier.trim(),
        quantity: qtyNum,
        unit_price: priceNum,
        subtotal: Math.round(qtyNum * priceNum * 100) / 100,
        purchase_reason: matReason.trim(),
        receipt_path: matReceiptPath,
        preview_uri: matReceiptPreview,
      },
    ]);

    setMatName('');
    setMatSupplier('');
    setMatQty('1');
    setMatUnitPrice('');
    setMatReason('');
    setMatReceiptPath('');
    setMatReceiptPreview('');
    setMatModalVisible(false);
  };

  const removeMaterial = (localId) => {
    setMaterials((prev) => prev.filter((m) => m.local_id !== localId));
  };

  const baseAddress = breakdown?.mileage?.base_address;
  const routeUrl = mileageRouteUrl(baseAddress, customerAddress);
  const openMapsRoute = () => {
    Linking.openURL(routeUrl).catch(() => {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Unable to Open Maps',
        message: 'Please open Google Maps or Waze manually to check the one-way distance.',
      });
    });
  };

  const pickMileageProof = async (source) => {
    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (perm.status !== 'granted') {
        setAlertState({
          visible: true,
          tone: 'danger',
          title: 'Permission Required',
          message: 'Please grant gallery or camera permission to upload the Maps/Waze screenshot.',
        });
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ quality: 0.75, mediaTypes: ['images'] })
          : await ImagePicker.launchImageLibraryAsync({ quality: 0.75, mediaTypes: ['images'] });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];

      setUploadingMileageProof(true);
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        name: asset.fileName || `mileage_proof_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      formData.append('evidence_type', 'mileage_proof');
      formData.append('stage', 'material');
      formData.append('category', 'other');

      const uploadRes = await installerService.uploadEvidence(id, formData);
      const filePath = uploadRes.data?.evidence?.file_path;
      if (!filePath) throw new Error('Missing file path');

      setMileageProofPath(filePath);
      setMileageProofPreview(asset.uri);
    } catch (_e) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Upload Failed',
        message: 'Could not upload Maps/Waze screenshot. Please try again.',
      });
    } finally {
      setUploadingMileageProof(false);
    }
  };

  const labour = quantities ? labourItems(quantities, breakdown?.rate_snapshot || {})
    : (breakdown?.items || []).filter((item) => item.item_group === 'labour');
  const labourTotal = labour.reduce((sum, item) => sum + Number(item.subtotal), 0);
  const parsedMileageKm = Math.max(0, parseFloat(mileageKmInput) || 0);
  const mileageAmount = Number((parsedMileageKm * mileageRate).toFixed(2));
  const materialTotal = materials.reduce((sum, m) => sum + Number(m.subtotal || 0), 0);
  const grandTotal = labourTotal + mileageAmount + materialTotal;

  const handleSubmit = async () => {
    if (quantities && !validQuantities(quantities)) {
      setEditing(true);
      setAlertState({ visible: true, tone: 'warning', title: 'Check quantities', message: 'Enter the installed cable length and check the work quantities before submitting.' });
      return;
    }
    if (parsedMileageKm > 0 && !mileageProofPath) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Maps/Waze Screenshot Required',
        message: 'Please upload a screenshot from Google Maps or Waze showing the one-way distance before submitting your transport claim.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...(quantities ? { quantities } : {}),
        installer_notes: installerNotes.trim() || undefined,
        mileage_km: parsedMileageKm,
        mileage_proof_path: mileageProofPath || undefined,
        materials: materials.map((m) => ({
          item_name: m.item_name,
          supplier_name: m.supplier_name,
          quantity: m.quantity,
          unit_price: m.unit_price,
          purchase_reason: m.purchase_reason,
          receipt_path: m.receipt_path,
        })),
      };
      const res = await installerService.submitAutoClaim(id, payload);
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Claim Submitted',
        message: `Claim #${res.data?.claim?.claim_number || ''} has been sent to Finance.`,
        onDone: () => router.replace('/(tabs)/claims'),
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Submission Failed',
        message: err?.response?.data?.message || 'Failed to submit automatic claim.',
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
              <Text style={styles.headerTitle}>Automatic Installer Claim</Text>
              {ref_no ? <Text style={styles.headerSub}>#{ref_no}</Text> : null}
            </View>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : errorMsg ? (
            <View style={styles.centerBox}>
              <Ionicons name="alert-circle-outline" size={44} color={COLORS.danger} />
              <Text style={styles.errorText}>{errorMsg}</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
                <Text style={styles.primaryBtnText}>Back to Job</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView contentContainerStyle={[styles.content, wide && styles.grid]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              {alreadyClaimed ? (
                <View style={[styles.claimedBanner, { width: '100%' }]}>
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                  <Text style={styles.claimedText}>
                    Claim #{existingClaimNumber} has already been submitted for this job.
                  </Text>
                </View>
              ) : null}

              {/* Labour Breakdown */}
              <View style={[styles.card, wide && styles.gridCard]}>
                <Text style={styles.sectionTitle}>LABOUR CLAIM</Text>
                {quantities && !alreadyClaimed && (
                  <>
                    <Text style={styles.emptyMeta}>Check the installed quantities. Inspection estimates are pre-filled when available. The first 5 m of cable are included.</Text>
                    <Text style={styles.itemSub}>{quantityFields.map(([key, label]) => `${label}: ${quantities[key] || '—'}`).join(' · ')}</Text>
                    <TouchableOpacity style={styles.secondaryBtn} onPress={() => setEditing(!editing)}>
                      <Text style={styles.secondaryBtnText}>{editing ? 'Done' : 'Edit quantities'}</Text>
                    </TouchableOpacity>
                    {editing && quantityFields.map(([key, label, max, decimal]) => (
                      <View key={key} style={styles.rowBetween}>
                        <Text style={styles.itemTitle}>{label}</Text>
                        <TextInput style={[styles.input, { width: 100, marginBottom: 0 }]} value={quantities[key]}
                          accessibilityLabel={label} keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
                          onChangeText={(value) => setQuantities((prev) => ({ ...prev, [key]: value.replace(',', '.') }))}
                          placeholder={`0–${max}`} />
                      </View>
                    ))}
                  </>
                )}
                {labour.map((item, idx) => (
                  <View key={`${item.code}-${idx}`} style={styles.rowItem}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.itemTitle}>{item.category_name}</Text>
                      <Text style={styles.itemSub}>
                        {item.quantity} × RM{Number(item.unit_rate || 0).toFixed(2)}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </Text>
                    </View>
                    <Text style={styles.itemAmt}>RM{Number(item.subtotal || 0).toFixed(2)}</Text>
                  </View>
                ))}
                <View style={styles.divider} />
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Labour Subtotal</Text>
                  <Text style={styles.totalValue}>RM{labourTotal.toFixed(2)}</Text>
                </View>
              </View>

              {/* One-Way Mileage / Transport Claim */}
              <View style={[styles.card, wide && styles.gridCard]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.sectionTitle, { flex: 1 }]}>TRANSPORT CLAIM (ONE-WAY · RM{mileageRate.toFixed(2)}/KM)</Text>
                  {routeUrl ? (
                    <TouchableOpacity style={styles.addChip} onPress={openMapsRoute}>
                      <Ionicons name="navigate-outline" size={14} color={COLORS.primary} />
                      <Text style={styles.addChipText}>Open Maps</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                <Text style={styles.emptyMeta}>
                  From: {baseAddress || 'Installer base — confirm with admin'}
                </Text>
                <Text style={styles.emptyMeta}>
                  To: {customerAddress || 'Customer site — confirm with admin'}
                </Text>
                <Text style={styles.emptyMeta}>
                  Enter the one-way distance in km and attach a Google Maps or Waze screenshot showing both locations and the distance.
                </Text>

                <View style={styles.mileageInputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.receiptLabel}>One-Way Distance (KM)</Text>
                    <TextInput
                      style={[styles.input, { marginBottom: 0 }]}
                      value={mileageKmInput}
                      onChangeText={setMileageKmInput}
                      placeholder="e.g. 50"
                      keyboardType="decimal-pad"
                      editable={!alreadyClaimed}
                    />
                  </View>
                  <View style={styles.mileageCalcBox}>
                    <Text style={styles.receiptLabel}>Transport Claim</Text>
                    <Text style={styles.itemAmt}>RM{mileageAmount.toFixed(2)}</Text>
                  </View>
                </View>

                {parsedMileageKm > 0 && !alreadyClaimed ? (
                  <View style={{ marginTop: 4 }}>
                    <Text style={styles.receiptLabel}>Google Maps / Waze Distance Screenshot (Required)</Text>
                    <View style={styles.twoCol}>
                      <TouchableOpacity
                        style={styles.secondaryBtn}
                        onPress={() => pickMileageProof('gallery')}
                        disabled={uploadingMileageProof}
                      >
                        <Ionicons name="images-outline" size={16} color={COLORS.primary} />
                        <Text style={styles.secondaryBtnText}>
                          {uploadingMileageProof ? 'Uploading...' : 'Upload Screenshot'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.secondaryBtn}
                        onPress={() => pickMileageProof('camera')}
                        disabled={uploadingMileageProof}
                      >
                        <Ionicons name="camera-outline" size={16} color={COLORS.primary} />
                        <Text style={styles.secondaryBtnText}>Camera</Text>
                      </TouchableOpacity>
                    </View>
                    {mileageProofPreview ? (
                      <Image source={{ uri: mileageProofPreview }} style={styles.receiptPreview} />
                    ) : null}
                  </View>
                ) : null}
              </View>

              {/* Material Purchases */}
              <View style={[styles.card, wide && styles.gridCard]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>MATERIAL PURCHASES (OPTIONAL)</Text>
                  {!alreadyClaimed ? (
                    <TouchableOpacity
                      style={styles.addChip}
                      onPress={() => setMatModalVisible(true)}
                    >
                      <Ionicons name="add" size={16} color={COLORS.primary} />
                      <Text style={styles.addChipText}>Add Item</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {materials.length === 0 ? (
                  <Text style={styles.emptyMeta}>
                    No additional materials added. Only claim items not supplied by Amtech EV.
                  </Text>
                ) : (
                  materials.map((m) => (
                    <View key={m.local_id} style={styles.materialRow}>
                      {m.preview_uri ? (
                        <Image source={{ uri: m.preview_uri }} style={styles.receiptThumb} />
                      ) : null}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{m.item_name}</Text>
                        <Text style={styles.itemSub}>
                          {m.supplier_name} · {m.quantity} × RM{m.unit_price.toFixed(2)}
                        </Text>
                        <Text style={styles.itemSub}>{m.purchase_reason}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <Text style={styles.itemAmt}>RM{m.subtotal.toFixed(2)}</Text>
                        {!alreadyClaimed ? (
                          <TouchableOpacity onPress={() => removeMaterial(m.local_id)}>
                            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>
                  ))
                )}
              </View>

              {/* Notes & Total */}
              <View style={[styles.card, wide && styles.gridCard]}>
                <Text style={styles.sectionTitle}>INSTALLER NOTES</Text>
                <TextInput
                  style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
                  multiline
                  editable={!alreadyClaimed}
                  placeholder="Optional remarks for Finance review..."
                  placeholderTextColor={COLORS.textLight}
                  value={installerNotes}
                  onChangeText={setInstallerNotes}
                />
                <View style={styles.divider} />
                <View style={styles.totalRow}>
                  <Text style={styles.grandLabel}>Estimated Total Claim</Text>
                  <Text style={styles.grandValue}>RM{grandTotal.toFixed(2)}</Text>
                </View>
              </View>

              {!alreadyClaimed ? (
                <TouchableOpacity
                  style={[styles.primaryBtn, { width: '100%' }, submitting && { opacity: 0.6 }]}
                  disabled={submitting || uploadingMileageProof || uploadingReceipt}
                  onPress={handleSubmit}
                >
                  <Text style={styles.primaryBtnText}>
                    {submitting ? 'Submitting Claim...' : quantities ? 'Confirm & Submit Automatic Claim' : 'Submit Automatic Claim'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </ScrollView>
          )}
        </View>
      </View>

      {/* Center Modal for Adding Material Item */}
      <Modal
        visible={matModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMatModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdropCenter}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Add Material Purchase</Text>
              <TouchableOpacity onPress={() => setMatModalVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              <TextInput
                style={styles.input}
                placeholder="Item name (e.g. PVC Conduit 25mm)"
                placeholderTextColor={COLORS.textLight}
                value={matName}
                onChangeText={setMatName}
              />
              <TextInput
                style={styles.input}
                placeholder="Supplier / shop name"
                placeholderTextColor={COLORS.textLight}
                value={matSupplier}
                onChangeText={setMatSupplier}
              />
              <View style={styles.twoCol}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Qty"
                  placeholderTextColor={COLORS.textLight}
                  keyboardType="decimal-pad"
                  value={matQty}
                  onChangeText={setMatQty}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Unit price (RM)"
                  placeholderTextColor={COLORS.textLight}
                  keyboardType="decimal-pad"
                  value={matUnitPrice}
                  onChangeText={setMatUnitPrice}
                />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Reason for purchase"
                placeholderTextColor={COLORS.textLight}
                value={matReason}
                onChangeText={setMatReason}
              />

              <Text style={styles.receiptLabel}>Receipt Photo (Required)</Text>
              <View style={styles.twoCol}>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  disabled={uploadingReceipt}
                  onPress={() => pickReceipt('camera')}
                >
                  <Ionicons name="camera-outline" size={16} color={COLORS.text} />
                  <Text style={styles.secondaryBtnText}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  disabled={uploadingReceipt}
                  onPress={() => pickReceipt('gallery')}
                >
                  <Ionicons name="images-outline" size={16} color={COLORS.text} />
                  <Text style={styles.secondaryBtnText}>Gallery</Text>
                </TouchableOpacity>
              </View>

              {uploadingReceipt ? (
                <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: 8 }} />
              ) : null}
              {matReceiptPreview ? (
                <Image source={{ uri: matReceiptPreview }} style={styles.receiptPreview} />
              ) : null}
            </ScrollView>

            <TouchableOpacity style={styles.primaryBtn} onPress={handleAddMaterial}>
              <Text style={styles.primaryBtnText}>Add Material Item</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ModernAlert
        visible={alertState.visible}
        tone={alertState.tone}
        title={alertState.title}
        message={alertState.message}
        onConfirm={() => {
          const cb = alertState.onDone;
          setAlertState({ visible: false, tone: 'success', title: '', message: '', onDone: null });
          if (cb) cb();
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
  headerSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 },
  errorText: { textAlign: 'center', color: COLORS.textLight, fontSize: 14, lineHeight: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start' },
  gridCard: { width: '48.5%' },
  content: { padding: SPACING.m, gap: 12, paddingBottom: 32 },
  claimedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E6F2E9',
    padding: 12,
    borderRadius: RADIUS.m,
  },
  claimedText: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.primary },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: COLORS.textLight, letterSpacing: 0.7 },
  rowItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  itemTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  itemSub: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  itemAmt: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 4 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textLight },
  totalValue: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  grandLabel: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  grandValue: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#E6F2E9',
  },
  addChipText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  emptyMeta: { fontSize: 12, color: COLORS.textLight },
  materialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  receiptThumb: { width: 44, height: 44, borderRadius: RADIUS.s, backgroundColor: '#F3F4F6' },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.m,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  modalBackdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 16,
    gap: 10,
    maxHeight: '85%',
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.white,
    marginBottom: 8,
  },
  twoCol: { flexDirection: 'row', gap: 8 },
  receiptLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textLight, marginBottom: 6 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    paddingVertical: 10,
    backgroundColor: '#F9FAFB',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  receiptPreview: {
    width: '100%',
    height: 140,
    borderRadius: RADIUS.m,
    marginTop: 8,
    marginBottom: 8,
  },
  mileageInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  mileageCalcBox: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingBottom: 8,
    minWidth: 96,
  },
});
