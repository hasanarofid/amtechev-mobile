import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import ModernAlert from '../src/components/ModernAlert';
import { useTranslation } from '../src/i18n/translations';
import { installerService } from '../src/services/api';
import { enqueueOfflineAction, isNetworkOfflineError } from '../src/services/offlineQueue';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';

const COMPLETION_CATS = [
  { key: 'before', label: 'Before' },
  { key: 'after', label: 'After' },
  { key: 'completion_video', label: 'Completion Video' },
  { key: 'serial_number', label: 'Serial No.' },
  { key: 'commissioning', label: 'Commissioning' },
  { key: 'vehicle_screen', label: 'Vehicle Screen' },
];

export default function CompletionReportScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [job, setJob] = useState(null);
  const [evidences, setEvidences] = useState([]);
  const [selectedCat, setSelectedCat] = useState('after');
  const [alertState, setAlertState] = useState({ visible: false, tone: 'success', title: '', message: '' });

  const [form, setForm] = useState({
    actual_cable_length_m: '',
    actual_extra_holes: '0',
    actual_hacking_length_m: '0',
    actual_grounding_rods: '0',
    actual_enclosure_boxes: '0',
    additional_work_notes: '',
    completion_remarks: '',
    wallbox_source: 'amtechev',
    wallbox_serial_number: '',
    commissioning_result: 'not_tested',
    electrical_test_results: '',
    charger_functionality: '',
    communication_status: '',
    commissioning_remarks: '',
    wallbox_configured_current_a: '',
    wallbox_max_power_kw: '',
    wallbox_phase: 'single_phase',
    wallbox_operating_status: '',
    vehicle_brand: '',
    vehicle_model: '',
    vehicle_selected_current_a: '',
    vehicle_max_current_a: '',
    charging_mode: '',
    actual_test_status: 'not_tested',
    not_tested_reason: '',
    actual_measured_current_a: '',
    actual_charging_power_kw: '',
    actual_phase_used: 'single_phase',
    actual_charging_status: '',
    remarks: '',
  });

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const res = await installerService.getCompletionReport(id);
      setJob(res.data?.job || null);
      setEvidences(res.data?.evidences || []);
      const comp = res.data?.completion;
      const cfg = res.data?.charging_config;
      setForm((prev) => {
        const next = { ...prev };
        [comp, cfg].forEach((src) => {
          if (!src) return;
          Object.keys(prev).forEach((k) => {
            if (src[k] !== null && src[k] !== undefined) {
              next[k] = String(src[k]);
            }
          });
        });
        return next;
      });
    } catch {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Load Failed',
        message: 'Unable to load Completion Report details.',
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const uploadPhoto = async (source) => {
    if (!id) return;
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Permission Required',
        message: 'Please allow camera/gallery access to upload completion photos.',
      });
      return;
    }

    const isVideo = selectedCat === 'completion_video';
    const pickerOpts = isVideo
      ? { mediaTypes: ['videos'], videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium }
      : { quality: 0.6, mediaTypes: ['images'] };

    const res =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(pickerOpts)
        : await ImagePicker.launchImageLibraryAsync(pickerOpts);

    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const formData = new FormData();
    formData.append(
      'stage',
      isVideo
        ? 'completion'
        : selectedCat === 'vehicle_screen'
          ? 'charging_test'
          : selectedCat === 'commissioning'
            ? 'commissioning'
            : 'completion'
    );
    formData.append('evidence_type', isVideo ? 'completion_video' : 'work_photo');
    formData.append('category', selectedCat);
    if (Platform.OS === 'web' && asset.file) {
      formData.append('file', asset.file);
    } else {
      formData.append('file', {
        uri: asset.uri,
        name: asset.fileName || `${selectedCat}-${Date.now()}.${isVideo ? 'mp4' : 'jpg'}`,
        type: asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg'),
      });
    }

    setUploading(true);
    try {
      await installerService.uploadEvidence(id, formData);
      await loadData();
      setAlertState({
        visible: true,
        tone: 'success',
        title: isVideo ? 'Video Uploaded' : 'Photo Uploaded',
        message: isVideo ? 'Completion video uploaded successfully.' : 'Completion photo uploaded successfully.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Upload Failed',
        message: err?.response?.data?.message || (isVideo ? 'Unable to upload video.' : 'Unable to upload photo.'),
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const numericKeys = [
        'actual_cable_length_m', 'actual_extra_holes', 'actual_hacking_length_m',
        'actual_grounding_rods', 'actual_enclosure_boxes',
        'wallbox_configured_current_a', 'wallbox_max_power_kw',
        'vehicle_selected_current_a', 'vehicle_max_current_a',
        'actual_measured_current_a', 'actual_charging_power_kw',
      ];
      const payload = { ...form };
      numericKeys.forEach((k) => {
        if (payload[k] === '' || payload[k] === null) {
          payload[k] = null;
        } else {
          payload[k] = Number(payload[k]);
        }
      });

      const res = await installerService.saveCompletionReport(id, payload);
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Completion Report Saved',
        message: res.data?.message || 'Completion Report & EV Charging Configuration saved.',
      });
    } catch (err) {
      if (isNetworkOfflineError(err)) {
        await enqueueOfflineAction({
          type: 'completion_report',
          confirmationId: id,
          payload: form,
        });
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
        title: 'Submission Failed',
        message: err?.response?.data?.message || 'Please check required fields (Actual Cable, Serial Number, Test Results).',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={22} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('completion_title')}</Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
          ) : (
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              {/* 1. Actual Installation Quantities */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>1. Actual Installation Quantities</Text>
                <Text style={styles.subInfo}>
                  #{job?.reference_number} · {job?.customer_name} (Claims use actual quantities, not inspection estimates)
                </Text>
                <View style={styles.grid2}>
                  <Field label="Actual Cable Installed (m) *" numeric value={form.actual_cable_length_m} onChangeText={(v) => setField('actual_cable_length_m', v)} />
                  <Field label="Extra Holes" numeric value={form.actual_extra_holes} onChangeText={(v) => setField('actual_extra_holes', v)} />
                  <Field label="Hacking & Conceal (m)" numeric value={form.actual_hacking_length_m} onChangeText={(v) => setField('actual_hacking_length_m', v)} />
                  <Field label="Grounding Rods" numeric value={form.actual_grounding_rods} onChangeText={(v) => setField('actual_grounding_rods', v)} />
                  <Field label="Enclosure Boxes" numeric value={form.actual_enclosure_boxes} onChangeText={(v) => setField('actual_enclosure_boxes', v)} />
                </View>
                <Field label="Completion Remarks" multiline value={form.completion_remarks} onChangeText={(v) => setField('completion_remarks', v)} />
              </View>

              {/* 2. Wallbox Information (2 Mandatory Fields Only) */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>2. Wallbox Information</Text>
                <Text style={styles.fieldLabel}>Wallbox Source *</Text>
                <View style={styles.pillRow}>
                  {[
                    { key: 'amtechev', label: 'Supplied by Amtech EV' },
                    { key: 'external', label: 'Externally Sourced' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.key}
                      style={[styles.choicePill, form.wallbox_source === opt.key && styles.choicePillActive]}
                      onPress={() => setField('wallbox_source', opt.key)}
                    >
                      <Text style={[styles.choiceText, form.wallbox_source === opt.key && styles.choiceTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Field
                  label="Wallbox Serial Number *"
                  value={form.wallbox_serial_number}
                  onChangeText={(v) => setField('wallbox_serial_number', v)}
                  placeholder="Enter charger serial number"
                />
              </View>

              {/* 3. Testing & Commissioning */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>3. Testing &amp; Commissioning</Text>
                <View style={styles.pillRow}>
                  {[
                    { key: 'passed', label: 'Passed' },
                    { key: 'failed', label: 'Failed' },
                    { key: 'not_tested', label: 'Not Tested' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.key}
                      style={[styles.choicePill, form.commissioning_result === opt.key && styles.choicePillActive]}
                      onPress={() => setField('commissioning_result', opt.key)}
                    >
                      <Text style={[styles.choiceText, form.commissioning_result === opt.key && styles.choiceTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Field
                  label={form.commissioning_result === 'not_tested' ? 'Electrical Test Results (Optional)' : 'Electrical Test Results *'}
                  multiline
                  value={form.electrical_test_results}
                  onChangeText={(v) => setField('electrical_test_results', v)}
                  placeholder="e.g. Earth loop, RCD trip time, polarity"
                />
                <View style={styles.grid2}>
                  <Field label="Charger Functionality" value={form.charger_functionality} onChangeText={(v) => setField('charger_functionality', v)} placeholder="Normal / Fault" />
                  <Field label="Communication Status" value={form.communication_status} onChangeText={(v) => setField('communication_status', v)} placeholder="Online / Offline" />
                </View>
              </View>

              {/* 4. EV Charging Configuration */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>4. EV Charging Configuration</Text>
                <Text style={styles.subTitle}>A. Wallbox Settings</Text>
                <View style={styles.grid2}>
                  <Field label="Configured Current (A)" numeric value={form.wallbox_configured_current_a} onChangeText={(v) => setField('wallbox_configured_current_a', v)} />
                  <Field label="Max Power (kW)" numeric value={form.wallbox_max_power_kw} onChangeText={(v) => setField('wallbox_max_power_kw', v)} />
                </View>

                <Text style={styles.subTitle}>B. Vehicle Settings</Text>
                <View style={styles.grid2}>
                  <Field label="EV Brand" value={form.vehicle_brand} onChangeText={(v) => setField('vehicle_brand', v)} />
                  <Field label="EV Model" value={form.vehicle_model} onChangeText={(v) => setField('vehicle_model', v)} />
                  <Field label="Vehicle Selected (A)" numeric value={form.vehicle_selected_current_a} onChangeText={(v) => setField('vehicle_selected_current_a', v)} />
                  <Field label="Vehicle Max (A)" numeric value={form.vehicle_max_current_a} onChangeText={(v) => setField('vehicle_max_current_a', v)} />
                </View>

                <Text style={styles.subTitle}>C. Actual Charging Test</Text>
                <View style={styles.pillRow}>
                  {[
                    { key: 'tested', label: 'Tested' },
                    { key: 'not_tested', label: 'Not Tested' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.key}
                      style={[styles.choicePill, form.actual_test_status === opt.key && styles.choicePillActive]}
                      onPress={() => setField('actual_test_status', opt.key)}
                    >
                      <Text style={[styles.choiceText, form.actual_test_status === opt.key && styles.choiceTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {form.actual_test_status === 'tested' ? (
                  <View style={styles.grid2}>
                    <Field label="Actual Measured (A) *" numeric value={form.actual_measured_current_a} onChangeText={(v) => setField('actual_measured_current_a', v)} />
                    <Field label="Actual Power (kW)" numeric value={form.actual_charging_power_kw} onChangeText={(v) => setField('actual_charging_power_kw', v)} />
                  </View>
                ) : (
                  <Field
                    label="Reason Not Tested *"
                    multiline
                    value={form.not_tested_reason}
                    onChangeText={(v) => setField('not_tested_reason', v)}
                    placeholder="e.g. Customer vehicle not on site"
                  />
                )}
              </View>

              {/* 5. Completion & Charging Photos & Video */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>5. Completion Photos &amp; Video ({evidences.length})</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {COMPLETION_CATS.map((c) => (
                    <TouchableOpacity
                      key={c.key}
                      style={[styles.catChip, selectedCat === c.key && styles.choicePillActive]}
                      onPress={() => setSelectedCat(c.key)}
                    >
                      <Text style={[styles.smallChipText, selectedCat === c.key && styles.choiceTextActive]}>
                        {c.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                {selectedCat === 'completion_video' ? (
                  <Text style={styles.subInfo}>
                    Record or select a video of the completed EV charger installation ({evidences.filter((e) => e.category === 'completion_video' || e.media_type === 'video').length} video uploaded).
                  </Text>
                ) : null}
                <View style={styles.pillRow}>
                  <TouchableOpacity style={styles.mediaBtn} disabled={uploading} onPress={() => uploadPhoto('camera')}>
                    <Ionicons
                      name={selectedCat === 'completion_video' ? 'videocam-outline' : 'camera-outline'}
                      size={18}
                      color={COLORS.primary}
                    />
                    <Text style={styles.mediaBtnText}>
                      {uploading ? 'Uploading...' : selectedCat === 'completion_video' ? 'Record Video' : 'Camera'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.mediaBtn} disabled={uploading} onPress={() => uploadPhoto('gallery')}>
                    <Ionicons
                      name={selectedCat === 'completion_video' ? 'film-outline' : 'images-outline'}
                      size={18}
                      color={COLORS.primary}
                    />
                    <Text style={styles.mediaBtnText}>
                      {selectedCat === 'completion_video' ? 'Video Gallery' : 'Gallery'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.submitBtn, saving && { opacity: 0.6 }]}
                disabled={saving}
                onPress={handleSubmit}
              >
                <Text style={styles.submitBtnText}>
                  {saving ? 'Submitting...' : 'Submit Completion Report'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </View>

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

function Field({ label, value, onChangeText, placeholder, numeric = false, multiline = false }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || ''}
        placeholderTextColor={COLORS.textLight}
        keyboardType={numeric ? 'numeric' : 'default'}
        multiline={multiline}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.canvas },
  viewport: { flex: 1, alignItems: 'center' },
  shell: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 430 : '100%', backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: SPACING.l, paddingVertical: SPACING.m, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.divider },
  backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  content: { padding: SPACING.l, gap: 14, paddingBottom: 36 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.l, padding: SPACING.m, borderWidth: 1, borderColor: COLORS.divider, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  subTitle: { fontSize: 13, fontWeight: '800', color: COLORS.primary, marginTop: 4 },
  subInfo: { fontSize: 12, color: COLORS.textLight },
  fieldWrap: { flex: 1, minWidth: '46%', gap: 4 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textLight },
  input: { borderWidth: 1, borderColor: COLORS.divider, borderRadius: RADIUS.m, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: COLORS.text, backgroundColor: '#FAFDFB' },
  inputMultiline: { minHeight: 62, textAlignVertical: 'top' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pillRow: { flexDirection: 'row', gap: 8 },
  choicePill: { flex: 1, height: 38, borderRadius: RADIUS.m, borderWidth: 1, borderColor: COLORS.divider, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC', paddingHorizontal: 8 },
  choicePillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  choiceText: { fontSize: 12, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
  choiceTextActive: { color: COLORS.white },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: COLORS.divider, backgroundColor: '#F8FAFC', marginRight: 6 },
  smallChipText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  mediaBtn: { flex: 1, height: 42, borderRadius: RADIUS.m, borderWidth: 1, borderColor: COLORS.primary, backgroundColor: '#F3FAF5', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  mediaBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  submitBtn: { height: 50, borderRadius: RADIUS.m, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  submitBtnText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
});
