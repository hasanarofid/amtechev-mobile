import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ModernAlert from '../src/components/ModernAlert';
import { useTranslation } from '../src/i18n/translations';
import { installerService } from '../src/services/api';
import { enqueueOfflineAction, isNetworkOfflineError } from '../src/services/offlineQueue';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';
import {
  INSPECTION_VIDEO_TIMEOUT,
  inspectionFileSizeError,
  inspectionUploadError,
} from '../src/utils/inspectionUpload.mjs';

function getAssetSize(asset) {
  if (Platform.OS === 'web') return asset.file?.size ?? asset.fileSize;
  if (asset.fileSize > 0) return asset.fileSize;
  try {
    const file = new File(asset.uri);
    if (file.exists) return file.size;
  } catch {
    // Some picker URIs cannot be stat'ed. Let the server validate those files.
  }
  return undefined;
}

const PHOTO_CATEGORIES = [
  { key: 'db_panel', label: 'DB Panel' },
  { key: 'mcb', label: 'MCB' },
  { key: 'rccb', label: 'RCCB / RCD' },
  { key: 'incoming_supply', label: 'Incoming Supply' },
  { key: 'tnb_meter', label: 'TNB Meter' },
  { key: 'tnb_fuse', label: 'TNB Main Fuse' },
  { key: 'earthing', label: 'Earthing Point' },
  { key: 'wallbox_location', label: 'Wallbox Location' },
  { key: 'cable_route', label: 'Cable Route' },
  { key: 'obstacles', label: 'Obstacles / Defects' },
];

export default function SiteInspectionScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [job, setJob] = useState(null);
  const [evidences, setEvidences] = useState([]);
  const mediaBusyRef = useRef(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [uploadPct, setUploadPct] = useState(null);
  const [selectedPhotoCat, setSelectedPhotoCat] = useState('db_panel');
  const [alertState, setAlertState] = useState({ visible: false, tone: 'success', title: '', message: '' });

  const [form, setForm] = useState({
    proposed_wallbox_location: '',
    supply_phase: 'single_phase',
    voltage_not_taken: false,
    v_l1_n: '',
    v_l2_n: '',
    v_l3_n: '',
    v_l1_l2: '',
    v_l2_l3: '',
    v_l3_l1: '',
    v_l1_e: '',
    v_n_e: '',
    i_l1: '',
    i_l2: '',
    i_l3: '',
    main_incoming_current: '',
    current_is_estimated: false,
    remaining_capacity: '',
    load_observations: '',
    db_condition: '',
    main_switch_rating: '',
    existing_mcb_rating: '',
    existing_rccb_rating: '',
    rccb_type: '',
    existing_cable_size: '',
    available_electrical_space: '',
    electrical_remarks: '',
    tnb_supply_type: '',
    tnb_meter_condition: '',
    tnb_existing_capacity: '',
    tnb_main_fuse_rating: '',
    tnb_fuse_type: '',
    tnb_fuse_unable_to_verify: false,
    tnb_upgrade_assessment: 'no_upgrade_required',
    tnb_recommended_rating: '',
    tnb_upgrade_reason: '',
    tnb_recommended_action: 'No TNB Upgrade Required',
    tnb_remarks: '',
    grounding_included: false,
    grounding_system_condition: '',
    grounding_point_availability: '',
    grounding_test_type: 'earth_resistance',
    grounding_reading_ohm: '',
    grounding_test_status: 'not_applicable',
    grounding_condition: 'satisfactory',
    grounding_est_rods: '',
    grounding_remarks: '',
    est_cable_length_m: '',
    est_cable_size: '',
    proposed_cable_route: '',
    est_extra_holes: '',
    est_hacking_length_m: '',
    site_obstacles: '',
    routing_remarks: '',
  });

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const loadInspection = useCallback(async () => {
    if (!id) return;
    try {
      const res = await installerService.getSiteInspection(id);
      setJob(res.data?.job || null);
      setEvidences(res.data?.evidences || []);
      const insp = res.data?.inspection;
      if (insp) {
        setForm((prev) => {
          const next = { ...prev };
          Object.keys(prev).forEach((k) => {
            if (insp[k] !== null && insp[k] !== undefined) {
              next[k] = typeof prev[k] === 'boolean' ? Boolean(insp[k]) : String(insp[k]);
            }
          });
          return next;
        });
      } else if (res.data?.job?.proposed_wallbox_location) {
        setField('proposed_wallbox_location', res.data.job.proposed_wallbox_location);
      }
    } catch {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Load Failed',
        message: 'Unable to load Site Inspection details.',
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadInspection();
  }, [loadInspection]);

  const routingVideos = evidences.filter((e) => e.category === 'routing_video' || e.media_type === 'video');
  const inspectionPhotos = evidences.filter((e) => e.category !== 'routing_video' && e.media_type !== 'video');

  const uploadMedia = async (source, mediaKind) => {
    if (!id || saving || mediaBusyRef.current) return;
    mediaBusyRef.current = true;
    setMediaBusy(true);
    const isVideo = mediaKind === 'video';
    let uploading = false;
    try {
      const perm = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setAlertState({
          visible: true,
          tone: 'warning',
          title: 'Permission Required',
          message: 'Please allow camera/gallery access to upload inspection media.',
        });
        return;
      }

      const opts = isVideo
        ? { mediaTypes: ['videos'], videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium }
        : { mediaTypes: ['images'], quality: 0.6 };
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync(opts);
      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      const sizeError = inspectionFileSizeError(getAssetSize(asset));
      if (sizeError) {
        setAlertState({ visible: true, tone: 'warning', title: 'Cannot Upload File', message: sizeError });
        return;
      }

      const ext = isVideo ? 'mp4' : 'jpg';
      const fileName = asset.fileName || `${mediaKind}-${Date.now()}.${ext}`;
      const mimeType = asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg');
      const formData = new FormData();
      formData.append('stage', 'inspection');
      formData.append('evidence_type', isVideo ? 'routing_video' : 'inspection_photo');
      formData.append('category', isVideo ? 'routing_video' : selectedPhotoCat);
      formData.append('file', Platform.OS === 'web' && asset.file
        ? asset.file
        : { uri: asset.uri, name: fileName, type: mimeType });

      uploading = true;
      setUploadPct(0);
      const { data } = await installerService.uploadEvidence(
        id, formData, setUploadPct, isVideo ? INSPECTION_VIDEO_TIMEOUT : undefined,
      );
      const evidence = data?.evidence;
      if (evidence?.id == null) {
        setAlertState({
          visible: true,
          tone: 'warning',
          title: 'Upload Not Confirmed',
          message: 'Reopen the inspection to check whether the file was saved before retrying.',
        });
        return;
      }
      setEvidences((prev) => [evidence, ...prev.filter((item) => item.id !== evidence.id)]);
      setAlertState({
        visible: true,
        tone: 'success',
        title: isVideo ? 'Video Uploaded' : 'Photo Uploaded',
        message: isVideo ? 'Cable routing video has been uploaded.' : 'Inspection photo has been uploaded.',
      });
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: uploading ? 'Upload Failed' : 'Media Unavailable',
        message: uploading ? inspectionUploadError(err) : 'Unable to open the selected media. Try again.',
      });
    } finally {
      mediaBusyRef.current = false;
      setMediaBusy(false);
      setUploadPct(null);
    }
  };

  const handleSave = async (action) => {
    if (mediaBusyRef.current || saving) return;
    setSaving(true);
    try {
      const numericKeys = [
        'v_l1_n', 'v_l2_n', 'v_l3_n', 'v_l1_l2', 'v_l2_l3', 'v_l3_l1', 'v_l1_e', 'v_n_e',
        'i_l1', 'i_l2', 'i_l3', 'main_incoming_current', 'grounding_reading_ohm',
        'grounding_est_rods', 'est_cable_length_m', 'est_extra_holes', 'est_hacking_length_m',
      ];
      const payload = { ...form, action };
      numericKeys.forEach((k) => {
        if (payload[k] === '' || payload[k] === null) {
          payload[k] = null;
        } else {
          payload[k] = Number(payload[k]);
        }
      });

      const res = await installerService.saveSiteInspection(id, payload);
      setAlertState({
        visible: true,
        tone: 'success',
        title: action === 'submit' ? 'Site Inspection Submitted' : 'Draft Saved',
        message: res.data?.message || 'Site Inspection saved successfully.',
      });
    } catch (err) {
      if (isNetworkOfflineError(err)) {
        await enqueueOfflineAction({
          type: 'site_inspection',
          confirmationId: id,
          payload: { ...form, action },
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
        title: 'Submission Error',
        message: err?.response?.data?.message || 'Please check required fields and routing video.',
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
            <Text style={styles.headerTitle}>{t('site_inspection_title')}</Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
          ) : (
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              {/* 1. Customer & Site Information */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>1. Customer &amp; Site Information</Text>
                <Text style={styles.infoLine}>#{job?.reference_number} · {job?.customer_name}</Text>
                <Text style={styles.infoSub}>{job?.installation_address}</Text>
                <Text style={styles.infoSub}>
                  {job?.ev_model || '-'} · {job?.wallbox_power || '-'} · Inspector: {job?.installer_name}
                </Text>
                <Field
                  label="Proposed Wallbox Location *"
                  value={form.proposed_wallbox_location}
                  onChangeText={(v) => setField('proposed_wallbox_location', v)}
                  placeholder="e.g. Car porch right pillar"
                />
              </View>

              {/* 2. Electrical Supply & Voltage Readings */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>2. Electrical Supply &amp; Voltage (V)</Text>
                <View style={styles.pillRow}>
                  {[
                    { key: 'single_phase', label: 'Single Phase' },
                    { key: 'three_phase', label: 'Three Phase' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.key}
                      style={[styles.choicePill, form.supply_phase === opt.key && styles.choicePillActive]}
                      onPress={() => setField('supply_phase', opt.key)}
                    >
                      <Text style={[styles.choiceText, form.supply_phase === opt.key && styles.choiceTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Voltage measurements not taken</Text>
                  <Switch
                    value={form.voltage_not_taken}
                    onValueChange={(v) => setField('voltage_not_taken', v)}
                  />
                </View>

                {!form.voltage_not_taken && (
                  <View style={styles.grid2}>
                    <Field label="L1 - N (V)" numeric value={form.v_l1_n} onChangeText={(v) => setField('v_l1_n', v)} />
                    <Field label="L1 - E (V)" numeric value={form.v_l1_e} onChangeText={(v) => setField('v_l1_e', v)} />
                    <Field label="N - E (V)" numeric value={form.v_n_e} onChangeText={(v) => setField('v_n_e', v)} />
                    {form.supply_phase === 'three_phase' && (
                      <>
                        <Field label="L2 - N (V)" numeric value={form.v_l2_n} onChangeText={(v) => setField('v_l2_n', v)} />
                        <Field label="L3 - N (V)" numeric value={form.v_l3_n} onChangeText={(v) => setField('v_l3_n', v)} />
                        <Field label="L1 - L2 (V)" numeric value={form.v_l1_l2} onChangeText={(v) => setField('v_l1_l2', v)} />
                        <Field label="L2 - L3 (V)" numeric value={form.v_l2_l3} onChangeText={(v) => setField('v_l2_l3', v)} />
                        <Field label="L3 - L1 (V)" numeric value={form.v_l3_l1} onChangeText={(v) => setField('v_l3_l1', v)} />
                      </>
                    )}
                  </View>
                )}
              </View>

              {/* 3. Current & Load Assessment */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>3. Current &amp; Existing Load (A)</Text>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Readings are estimated (not measured)</Text>
                  <Switch
                    value={form.current_is_estimated}
                    onValueChange={(v) => setField('current_is_estimated', v)}
                  />
                </View>
                <View style={styles.grid2}>
                  <Field label="L1 Current (A)" numeric value={form.i_l1} onChangeText={(v) => setField('i_l1', v)} />
                  <Field label="Main Incoming (A)" numeric value={form.main_incoming_current} onChangeText={(v) => setField('main_incoming_current', v)} />
                  {form.supply_phase === 'three_phase' && (
                    <>
                      <Field label="L2 Current (A)" numeric value={form.i_l2} onChangeText={(v) => setField('i_l2', v)} />
                      <Field label="L3 Current (A)" numeric value={form.i_l3} onChangeText={(v) => setField('i_l3', v)} />
                    </>
                  )}
                </View>
                <Field label="Remaining Capacity (if established)" value={form.remaining_capacity} onChangeText={(v) => setField('remaining_capacity', v)} />
                <Field label="Load Observations" multiline value={form.load_observations} onChangeText={(v) => setField('load_observations', v)} />
              </View>

              {/* 4. Electrical Component Inspection */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>4. DB &amp; Electrical Components</Text>
                <View style={styles.grid2}>
                  <Field label="DB Condition" value={form.db_condition} onChangeText={(v) => setField('db_condition', v)} placeholder="Good / Needs upgrade" />
                  <Field label="Main Switch (A)" value={form.main_switch_rating} onChangeText={(v) => setField('main_switch_rating', v)} placeholder="e.g. 63A" />
                  <Field label="Existing MCB (A)" value={form.existing_mcb_rating} onChangeText={(v) => setField('existing_mcb_rating', v)} />
                  <Field label="RCCB / RCD" value={form.existing_rccb_rating} onChangeText={(v) => setField('existing_rccb_rating', v)} placeholder="e.g. 40A 30mA" />
                  <Field label="Cable Size" value={form.existing_cable_size} onChangeText={(v) => setField('existing_cable_size', v)} placeholder="e.g. 16mm2" />
                  <Field label="Available Space" value={form.available_electrical_space} onChangeText={(v) => setField('available_electrical_space', v)} placeholder="2 ways spare" />
                </View>
                <Field label="Electrical Remarks" multiline value={form.electrical_remarks} onChangeText={(v) => setField('electrical_remarks', v)} />
              </View>

              {/* 5. TNB Supply & Main Fuse Inspection */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>5. TNB Supply &amp; Main Fuse</Text>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Main fuse inaccessible / Unable to verify</Text>
                  <Switch
                    value={form.tnb_fuse_unable_to_verify}
                    onValueChange={(v) => {
                      setField('tnb_fuse_unable_to_verify', v);
                      if (v) setField('tnb_upgrade_assessment', 'unable_to_verify');
                    }}
                  />
                </View>
                <Field label="TNB Meter Condition" value={form.tnb_meter_condition} onChangeText={(v) => setField('tnb_meter_condition', v)} />
                {!form.tnb_fuse_unable_to_verify && (
                  <View style={styles.grid2}>
                    <Field label="Main Fuse Rating (A)" value={form.tnb_main_fuse_rating} onChangeText={(v) => setField('tnb_main_fuse_rating', v)} placeholder="e.g. 60A" />
                    <Field label="Fuse Type" value={form.tnb_fuse_type} onChangeText={(v) => setField('tnb_fuse_type', v)} />
                  </View>
                )}
                <Text style={styles.fieldLabel}>TNB Upgrade Assessment</Text>
                <View style={styles.pillWrap}>
                  {[
                    { key: 'no_upgrade_required', label: 'No Upgrade' },
                    { key: 'upgrade_required', label: 'Upgrade Required' },
                    { key: 'further_assessment_required', label: 'Further Assessment' },
                    { key: 'unable_to_verify', label: 'Unable to Verify' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.key}
                      style={[styles.smallChip, form.tnb_upgrade_assessment === opt.key && styles.choicePillActive]}
                      onPress={() => setField('tnb_upgrade_assessment', opt.key)}
                    >
                      <Text style={[styles.smallChipText, form.tnb_upgrade_assessment === opt.key && styles.choiceTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Field label="TNB Remarks" multiline value={form.tnb_remarks} onChangeText={(v) => setField('tnb_remarks', v)} />
              </View>

              {/* 6. Conditional Earthing / Grounding Inspection */}
              <View style={styles.card}>
                <View style={styles.switchRow}>
                  <Text style={styles.sectionTitle}>6. Earthing / Grounding (Optional)</Text>
                  <Switch
                    value={form.grounding_included}
                    onValueChange={(v) => setField('grounding_included', v)}
                  />
                </View>
                {form.grounding_included && (
                  <>
                    <Field label="Earthing System Condition" value={form.grounding_system_condition} onChangeText={(v) => setField('grounding_system_condition', v)} />
                    <Text style={styles.fieldLabel}>Test Type</Text>
                    <View style={styles.pillRow}>
                      {[
                        { key: 'earth_resistance', label: 'Earth Resistance' },
                        { key: 'earth_continuity', label: 'Earth Continuity' },
                      ].map((opt) => (
                        <TouchableOpacity
                          key={opt.key}
                          style={[styles.choicePill, form.grounding_test_type === opt.key && styles.choicePillActive]}
                          onPress={() => setField('grounding_test_type', opt.key)}
                        >
                          <Text style={[styles.choiceText, form.grounding_test_type === opt.key && styles.choiceTextActive]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={styles.grid2}>
                      <Field label="Reading (Ω)" numeric value={form.grounding_reading_ohm} onChangeText={(v) => setField('grounding_reading_ohm', v)} />
                      <Field label="Est. Grounding Rods" numeric value={form.grounding_est_rods} onChangeText={(v) => setField('grounding_est_rods', v)} />
                    </View>
                    <Field label="Grounding Remarks" multiline value={form.grounding_remarks} onChangeText={(v) => setField('grounding_remarks', v)} />
                  </>
                )}
              </View>

              {/* 7. Cable Routing Estimates & Mandatory Video */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>7. Cable Routing &amp; Mandatory Video</Text>
                <View style={styles.grid2}>
                  <Field label="Est. Cable Length (m)" numeric value={form.est_cable_length_m} onChangeText={(v) => setField('est_cable_length_m', v)} />
                  <Field label="Est. Extra Holes" numeric value={form.est_extra_holes} onChangeText={(v) => setField('est_extra_holes', v)} />
                  <Field label="Est. Hacking (m)" numeric value={form.est_hacking_length_m} onChangeText={(v) => setField('est_hacking_length_m', v)} />
                  <Field label="Est. Cable Size" value={form.est_cable_size} onChangeText={(v) => setField('est_cable_size', v)} placeholder="e.g. 6mm2" />
                </View>
                <Field label="Proposed Cable Route" multiline value={form.proposed_cable_route} onChangeText={(v) => setField('proposed_cable_route', v)} />
                <Field label="Site Obstacles" multiline value={form.site_obstacles} onChangeText={(v) => setField('site_obstacles', v)} />

                {uploadPct !== null && (
                  <View style={styles.progressBox}>
                    <Text style={styles.progressText}>
                      {uploadPct === 100 ? 'Waiting for server confirmation...' : `Uploading media... ${uploadPct}%`}
                    </Text>
                  </View>
                )}

                <Text style={[styles.fieldLabel, { marginTop: 8 }]}>
                  Mandatory Cable Routing Video ({routingVideos.length} uploaded)
                </Text>
                <View style={styles.pillRow}>
                  <TouchableOpacity style={styles.mediaBtn} disabled={mediaBusy || saving} onPress={() => uploadMedia('camera', 'video')}>
                    <Ionicons name="videocam-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.mediaBtnText}>Record Video</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.mediaBtn} disabled={mediaBusy || saving} onPress={() => uploadMedia('gallery', 'video')}>
                    <Ionicons name="film-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.mediaBtnText}>Choose Video</Text>
                  </TouchableOpacity>
                </View>

                <Text style={[styles.fieldLabel, { marginTop: 10 }]}>
                  Inspection Photos ({inspectionPhotos.length} uploaded)
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
                  {PHOTO_CATEGORIES.map((c) => (
                    <TouchableOpacity
                      key={c.key}
                      style={[styles.catChip, selectedPhotoCat === c.key && styles.choicePillActive]}
                      onPress={() => setSelectedPhotoCat(c.key)}
                    >
                      <Text style={[styles.smallChipText, selectedPhotoCat === c.key && styles.choiceTextActive]}>
                        {c.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <View style={styles.pillRow}>
                  <TouchableOpacity style={styles.mediaBtn} disabled={mediaBusy || saving} onPress={() => uploadMedia('camera', 'photo')}>
                    <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.mediaBtnText}>Take Photo</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.mediaBtn} disabled={mediaBusy || saving} onPress={() => uploadMedia('gallery', 'photo')}>
                    <Ionicons name="images-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.mediaBtnText}>Gallery Photo</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.footerRow}>
                <TouchableOpacity
                  style={styles.draftBtn}
                  disabled={saving || mediaBusy}
                  onPress={() => handleSave('draft')}
                >
                  <Text style={styles.draftBtnText}>Save Draft</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.submitBtn, (saving || mediaBusy) && { opacity: 0.6 }]}
                  disabled={saving || mediaBusy}
                  onPress={() => handleSave('submit')}
                >
                  <Text style={styles.submitBtnText}>{saving ? 'Submitting...' : 'Submit Inspection'}</Text>
                </TouchableOpacity>
              </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: SPACING.l,
    paddingVertical: SPACING.m,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  content: { padding: SPACING.l, gap: 14, paddingBottom: 36 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.l, padding: SPACING.m, borderWidth: 1, borderColor: COLORS.divider, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  infoLine: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  infoSub: { fontSize: 12, color: COLORS.textLight },
  fieldWrap: { flex: 1, minWidth: '46%', gap: 4 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textLight },
  input: { borderWidth: 1, borderColor: COLORS.divider, borderRadius: RADIUS.m, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: COLORS.text, backgroundColor: '#FAFDFB' },
  inputMultiline: { minHeight: 64, textAlignVertical: 'top' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pillRow: { flexDirection: 'row', gap: 10 },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choicePill: { flex: 1, height: 38, borderRadius: RADIUS.m, borderWidth: 1, borderColor: COLORS.divider, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC' },
  choicePillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  choiceText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  choiceTextActive: { color: COLORS.white },
  smallChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: COLORS.divider, backgroundColor: '#F8FAFC' },
  catChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: COLORS.divider, backgroundColor: '#F8FAFC', marginRight: 6 },
  smallChipText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  switchLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, flex: 1 },
  mediaBtn: { flex: 1, height: 42, borderRadius: RADIUS.m, borderWidth: 1, borderColor: COLORS.primary, backgroundColor: '#F3FAF5', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  mediaBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  progressBox: { backgroundColor: '#E6F2E9', padding: 10, borderRadius: RADIUS.m },
  progressText: { fontSize: 12, fontWeight: '700', color: COLORS.primary, textAlign: 'center' },
  footerRow: { flexDirection: 'row', gap: 10 },
  draftBtn: { flex: 1, height: 48, borderRadius: RADIUS.m, borderWidth: 1, borderColor: COLORS.divider, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center' },
  draftBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  submitBtn: { flex: 1.5, height: 48, borderRadius: RADIUS.m, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  submitBtnText: { fontSize: 14, fontWeight: '800', color: COLORS.white },
});
