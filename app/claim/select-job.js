import React, { useEffect, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import StepHeader from '../../src/components/StepHeader';
import { installerService } from '../../src/services/api';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';

export default function SelectJobScreen() {
  const router = useRouter();
  const { jobId } = useLocalSearchParams();
  const [jobs, setJobs] = useState([]);
  const [rates, setRates] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [baseAddress, setBaseAddress] = useState('');

  useEffect(() => {
    installerService
      .getClaimableJobs()
      .then((res) => {
        const list = res.data?.jobs || [];
        setJobs(list);
        setRates(res.data?.claim_rates || []);
        setBaseAddress(res.data?.base_address || '');
        const selected = jobId ? list.find((entry) => String(entry.confirmation?.id) === jobId) : list[0];
        setSelectedId(selected?.confirmation?.id ?? null);
      })
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  }, [jobId]);

  const selectedJob = jobs.find((j) => j.confirmation?.id === selectedId)?.confirmation;

  const handleContinue = () => {
    if (!selectedJob) return;
    router.push({
      pathname: '/claim/details',
      params: {
        job: JSON.stringify({ ...selectedJob, base_address: baseAddress }),
        rates: JSON.stringify(rates),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <StepHeader title="Select a job" step={1} />

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.h2}>Select a completed job</Text>
            <Text style={styles.sub}>Only jobs verified by the admin are shown here.</Text>
            <Text style={styles.kicker}>{jobs.length} AVAILABLE JOBS</Text>

            {loading ? (
              <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
            ) : jobs.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="briefcase-outline" size={32} color={COLORS.textLight} />
                <Text style={styles.emptyTitle}>No verified jobs ready</Text>
                <Text style={styles.emptySub}>
                  Completed jobs verified by Installation Admin will appear here.
                </Text>
              </View>
            ) : (
              jobs.map((assignment) => {
                const c = assignment.confirmation;
                if (!c) return null;
                const isSelected = c.id === selectedId;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.jobCard, isSelected && styles.jobCardSelected]}
                    activeOpacity={0.85}
                    onPress={() => setSelectedId(c.id)}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={styles.ref}>#{c.confirmation_number || c.id}</Text>
                      <Text style={[styles.radio, isSelected && { color: COLORS.primary }]}>
                        {isSelected ? '◉' : '○'}
                      </Text>
                    </View>
                    <Text style={styles.name}>{c.customer_name}</Text>
                    <Text style={styles.meta}>
                      {c.installation_address}
                      {'\n'}
                      {c.installation_date}
                    </Text>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>Job verified</Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            <View style={styles.infoBanner}>
              <Text style={styles.infoTitle}>No need to enter details again</Text>
              <Text style={styles.infoSub}>
                Customer details are filled in from the installation record.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.bottom}>
            <TouchableOpacity
              style={[styles.primaryBtn, !selectedJob && { opacity: 0.5 }]}
              disabled={!selectedJob}
              onPress={handleContinue}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>Continue</Text>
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
  sub: { fontSize: 16, color: COLORS.textLight, lineHeight: 22 },
  kicker: { fontSize: 12, fontWeight: '700', color: COLORS.textLight },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 14, color: COLORS.textLight, textAlign: 'center' },
  jobCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  jobCardSelected: { borderWidth: 2, borderColor: COLORS.primary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { fontSize: 14, fontWeight: '600', color: COLORS.textLight },
  radio: { fontSize: 22, color: COLORS.textLight },
  name: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  meta: { fontSize: 15, color: COLORS.textLight, lineHeight: 22 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.mint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  badgeText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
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
  primaryBtnText: { fontSize: 17, fontWeight: '600', color: COLORS.white },
});
