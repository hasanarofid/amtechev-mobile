import React, { useCallback, useEffect, useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ModernAlert from '../src/components/ModernAlert';
import api, { installerService } from '../src/services/api';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';

export default function NotificationDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [job, setJob] = useState(null);
  const [evidences, setEvidences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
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
            <Text style={styles.headerTitle}>Job Details</Text>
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
                  <DetailRow label="Reference" value={`#${job.reference_number}`} />
                  <DetailRow label="Customer" value={job.customer_name} />
                  <DetailRow label="WhatsApp" value={job.whatsapp_number || '-'} />
                  <DetailRow
                    label="EV / Charger"
                    value={`${job.ev_model || '-'} · ${job.wallbox_power || '-'}`}
                  />
                  <DetailRow
                    label="Schedule"
                    value={`${job.installation_date ? String(job.installation_date).slice(0, 10) : '-'} (${job.installation_time || '-'})`}
                  />
                  <DetailRow label="Address" value={job.installation_address || '-'} />
                  <DetailRow
                    label="Status"
                    value={(job.operational_status || 'assigned').replace(/_/g, ' ').toUpperCase()}
                  />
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

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() =>
                    router.push({ pathname: '/tracking-maps', params: { id: String(job.id) } })
                  }
                >
                  <Text style={styles.primaryBtnText}>Open Tracking Maps</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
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
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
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
  content: { padding: SPACING.lg, gap: 16 },
  centerBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 14, color: COLORS.muted },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  detailRow: { gap: 2 },
  detailLabel: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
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
  evidenceSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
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
});

