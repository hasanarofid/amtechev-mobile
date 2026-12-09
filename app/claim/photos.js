import React, { useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import StepHeader from '../../src/components/StepHeader';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

export default function PhotosReceiptsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const job = useMemo(() => JSON.parse(params.job || '{}'), [params.job]);
  const [photosCount, setPhotosCount] = useState(1);
  const [receiptsCount, setReceiptsCount] = useState(1);

  const handleContinue = () => {
    router.push({
      pathname: '/claim/review',
      params: {
        job: params.job,
        items: params.items,
        total: params.total,
        photosCount: String(photosCount),
        receiptsCount: String(receiptsCount),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <StepHeader title="Photos & receipts" step={3} />

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.h2}>Add proof of work</Text>
            <Text style={styles.sub}>
              Attach installation photos and material receipts for #{job.confirmation_number || job.id}.
            </Text>

            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.label}>Installation photos</Text>
                <Text style={styles.count}>{photosCount} attached</Text>
              </View>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => setPhotosCount((c) => c + 1)}
              >
                <Ionicons name="camera-outline" size={20} color={COLORS.primary} />
                <Text style={styles.outlineText}>Take / add photos</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.label}>Material receipts</Text>
                <Text style={styles.count}>{receiptsCount} attached</Text>
              </View>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => setReceiptsCount((c) => c + 1)}
              >
                <Ionicons name="document-attach-outline" size={20} color={COLORS.primary} />
                <Text style={styles.outlineText}>Add receipt</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.infoBanner}>
              <Text style={styles.infoTitle}>Make sure photos are clear</Text>
              <Text style={styles.infoSub}>
                Photos must show the completed installation. Receipt amounts must be readable.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.bottom}>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleContinue} activeOpacity={0.85}>
              <Text style={styles.primaryBtnText}>Review claim</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
  shell: { flex: 1, width: '100%', maxWidth: 430, backgroundColor: COLORS.background },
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
  outlineBtn: {
    minHeight: 50,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  outlineText: { fontSize: 16, fontWeight: '600', color: COLORS.primary },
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
