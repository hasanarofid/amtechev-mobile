import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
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
import ModernAlert from '../../src/components/ModernAlert';
import StepHeader from '../../src/components/StepHeader';
import { installerService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';
import { findMileageProof, mileageRouteUrl, requiresMileageProof } from '../../src/utils/mileage.mjs';

export default function PhotosReceiptsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const job = useMemo(() => JSON.parse(params.job || '{}'), [params.job]);
  const items = useMemo(() => JSON.parse(params.items || '[]'), [params.items]);
  const needsMileage = requiresMileageProof(items);
  const routeUrl = mileageRouteUrl(job.base_address, job.installation_address);

  const [evidences, setEvidences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingType, setUploadingType] = useState(null);
  const [alertState, setAlertState] = useState({ visible: false, tone: 'warning', title: '', message: '' });

  const loadEvidences = useCallback(async () => {
    if (!job.id) return;
    try {
      const res = await installerService.getEvidences(job.id);
      setEvidences(res.data?.evidences || []);
    } catch (_e) {
      setEvidences([]);
    } finally {
      setLoading(false);
    }
  }, [job.id]);

  useEffect(() => {
    loadEvidences();
  }, [loadEvidences]);

  const workPhotos = evidences.filter((e) => e.evidence_type === 'work_photo');
  const receipts = evidences.filter((e) => e.evidence_type === 'material_receipt');
  const mileageProof = findMileageProof(evidences);

  const pickAndUpload = async (source, evidenceType) => {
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
      const fileName = asset.fileName || `${evidenceType}-${Date.now()}.jpg`;
      const mimeType = asset.mimeType || 'image/jpeg';

      setUploadingType(evidenceType);
      const formData = new FormData();
      formData.append('evidence_type', evidenceType);
      if (Platform.OS === 'web' && asset.file) {
        formData.append('file', asset.file);
      } else {
        formData.append('file', {
          uri: asset.uri,
          name: fileName,
          type: mimeType,
        });
      }

      const response = await installerService.uploadEvidence(job.id, formData);
      if (evidenceType === 'mileage_proof') {
        const proof = response.data?.evidence;
        if (!proof?.id || !proof.file_path) throw new Error('Missing mileage proof');
        setEvidences((prev) => [{ ...proof, is_mine: true }, ...prev]);
        return;
      }
      await loadEvidences();
    } catch (err) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Upload Failed',
        message: err?.response?.data?.message || 'Unable to upload file. Max 10 MB (JPG/PNG).',
      });
    } finally {
      setUploadingType(null);
    }
  };

  const handleDelete = async (evidenceId) => {
    try {
      await installerService.deleteEvidence(evidenceId);
      setEvidences((prev) => prev.filter((item) => item.id !== evidenceId));
    } catch (_e) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Delete Failed',
        message: 'Could not remove file. Please try again.',
      });
    }
  };

  const handleContinue = () => {
    if (needsMileage && !mileageProof) {
      setAlertState({
        visible: true, tone: 'warning', title: 'Mileage proof required',
        message: 'Upload a Google Maps or Waze screenshot showing the one-way route from your installer base to the customer site and the distance in km.',
      });
      return;
    }
    if (workPhotos.length === 0) {
      setAlertState({
        visible: true,
        tone: 'warning',
        title: 'Photo Required',
        message: 'Please upload at least 1 installation photo before reviewing your claim.',
      });
      return;
    }

    router.push({
      pathname: '/claim/review',
      params: {
        job: params.job,
        items: params.items,
        total: params.total,
        ...(needsMileage ? { mileageProofId: String(mileageProof.id) } : {}),
      },
    });
  };

  const renderFileRow = (item) => (
    <View key={item.id} style={styles.fileRow}>
      <Ionicons name="document-outline" size={22} color={COLORS.primary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.fileName} numberOfLines={1}>
          {item.original_name || 'Uploaded file'}
        </Text>
        <Text style={styles.fileMeta}>Uploaded ✓</Text>
      </View>
      <TouchableOpacity onPress={() => handleDelete(item.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <StepHeader title="Photos & receipts" step={3} />

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.h2}>Upload report &amp; site photo</Text>
            <Text style={styles.sub}>
              Take photos with your phone or choose from gallery for #{job.confirmation_number || job.id}.
            </Text>

            {loading ? (
              <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 20 }} />
            ) : (
              <>
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.label}>Report &amp; site photos</Text>
                    <Text style={styles.count}>{workPhotos.length} uploaded</Text>
                  </View>

                  {workPhotos.map(renderFileRow)}

                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={[styles.outlineBtn, { flex: 1 }]}
                      disabled={Boolean(uploadingType)}
                      onPress={() => pickAndUpload('camera', 'work_photo')}
                    >
                      {uploadingType === 'work_photo' ? (
                        <ActivityIndicator size="small" color={COLORS.primary} />
                      ) : (
                        <>
                          <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
                          <Text style={styles.outlineText}>Camera</Text>
                        </>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.outlineBtn, { flex: 1 }]}
                      disabled={Boolean(uploadingType)}
                      onPress={() => pickAndUpload('gallery', 'work_photo')}
                    >
                      <Ionicons name="images-outline" size={18} color={COLORS.primary} />
                      <Text style={styles.outlineText}>Gallery</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {needsMileage && (
                  <View style={styles.card}>
                    <Text style={styles.label}>Mileage proof · Required</Text>
                    <Text style={styles.sub}>Upload a Google Maps or Waze screenshot showing both locations and the one-way distance in km.</Text>
                    <Text style={styles.fileName}>From: {job.base_address || 'Installer base — confirm with admin'}</Text>
                    <Text style={styles.fileName}>To: {job.installation_address || 'Customer site — confirm with admin'}</Text>
                    {mileageProof && renderFileRow(mileageProof)}
                    {routeUrl && (
                      <TouchableOpacity style={styles.outlineBtn} onPress={() => Linking.openURL(routeUrl).catch(() => {
                        setAlertState({ visible: true, tone: 'warning', title: 'Unable to Open Maps', message: 'Open Google Maps or Waze manually and enter both addresses.' });
                      })}>
                        <Ionicons name="navigate-outline" size={18} color={COLORS.primary} />
                        <Text style={styles.outlineText}>Open Google Maps</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity style={styles.outlineBtn} disabled={Boolean(uploadingType)} onPress={() => pickAndUpload('gallery', 'mileage_proof')}>
                      <Ionicons name="images-outline" size={18} color={COLORS.primary} />
                      <Text style={styles.outlineText}>{uploadingType === 'mileage_proof' ? 'Uploading...' : mileageProof ? 'Replace screenshot' : 'Upload screenshot'}</Text>
                    </TouchableOpacity>
                  </View>
                )}
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.label}>Material receipts</Text>
                    <Text style={styles.count}>{receipts.length} uploaded</Text>
                  </View>

                  {receipts.map(renderFileRow)}

                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={[styles.outlineBtn, { flex: 1 }]}
                      disabled={Boolean(uploadingType)}
                      onPress={() => pickAndUpload('camera', 'material_receipt')}
                    >
                      {uploadingType === 'material_receipt' ? (
                        <ActivityIndicator size="small" color={COLORS.primary} />
                      ) : (
                        <>
                          <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
                          <Text style={styles.outlineText}>Camera</Text>
                        </>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.outlineBtn, { flex: 1 }]}
                      disabled={Boolean(uploadingType)}
                      onPress={() => pickAndUpload('gallery', 'material_receipt')}
                    >
                      <Ionicons name="document-attach-outline" size={18} color={COLORS.primary} />
                      <Text style={styles.outlineText}>Gallery</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}

            <View style={styles.infoBanner}>
              <Text style={styles.infoTitle}>Make sure photos are clear</Text>
              <Text style={styles.infoSub}>
                JPG, PNG or PDF · Max 10 MB per file. Receipt amounts must be readable.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.bottom}>
            <TouchableOpacity style={styles.primaryBtn} disabled={loading || Boolean(uploadingType)} onPress={handleContinue} activeOpacity={0.85}>
              <Text style={styles.primaryBtnText}>Review claim</Text>
            </TouchableOpacity>
          </View>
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

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.white },
  viewport: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? COLORS.canvas : COLORS.background,
    alignItems: 'center',
  },
  shell: { flex: 1, width: '100%', maxWidth: 800, backgroundColor: COLORS.background },
  content: { padding: SPACING.l, gap: 16 },
  h2: { fontSize: 24, fontWeight: '700', color: COLORS.text },
  sub: { fontSize: 15, color: COLORS.textLight, lineHeight: 22 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 12,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  count: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  fileName: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  fileMeta: { fontSize: 12, color: COLORS.primary },
  btnRow: { flexDirection: 'row', gap: 10 },
  outlineBtn: {
    minHeight: 46,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  outlineText: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  infoBanner: { backgroundColor: COLORS.mint, borderRadius: RADIUS.l, padding: 16, gap: 4 },
  infoTitle: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  infoSub: { fontSize: 14, color: COLORS.primary, lineHeight: 20 },
  bottom: {
    backgroundColor: COLORS.white,
    padding: SPACING.l,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  primaryBtn: {
    minHeight: 54,
    borderRadius: RADIUS.l,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
});
