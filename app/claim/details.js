import React, { useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import StepHeader from '../../src/components/StepHeader';
import { COLORS, RADIUS, SPACING } from '../../src/styles/theme';
import { formatCurrency } from '../../src/utils/format';

export default function ClaimDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const job = useMemo(() => JSON.parse(params.job || '{}'), [params.job]);
  const rates = useMemo(() => JSON.parse(params.rates || '[]'), [params.rates]);

  const [amounts, setAmounts] = useState({});
  const [quantities, setQuantities] = useState({});

  const fixedBase = rates.filter((r) => r.pricing_type === 'fixed' && r.code === 'basic_installation');
  const actualCosts = rates.filter((r) => r.pricing_type === 'actual_cost');
  const perUnits = rates.filter(
    (r) => r.pricing_type !== 'actual_cost' && !(r.pricing_type === 'fixed' && r.code === 'basic_installation')
  );

  const total = useMemo(() => {
    let sum = 0;
    fixedBase.forEach((r) => {
      sum += Number(r.default_rate || 0);
    });
    actualCosts.forEach((r) => {
      sum += Number(amounts[r.id] || 0);
    });
    perUnits.forEach((r) => {
      const q = Number(quantities[r.id] || 0);
      sum += q * Number(r.default_rate || 0);
    });
    return sum;
  }, [fixedBase, actualCosts, perUnits, amounts, quantities]);

  const handleContinue = () => {
    const items = [];
    fixedBase.forEach((r) => {
      items.push({ claim_rate_id: r.id, name: r.name, quantity: 1, unit_rate: Number(r.default_rate) });
    });
    actualCosts.forEach((r) => {
      const val = Number(amounts[r.id] || 0);
      if (val > 0) {
        items.push({ claim_rate_id: r.id, name: r.name, quantity: 1, unit_rate: val });
      }
    });
    perUnits.forEach((r) => {
      const q = Number(quantities[r.id] || 0);
      if (q > 0) {
        items.push({ claim_rate_id: r.id, code: r.code, name: r.name, quantity: q, unit_rate: Number(r.default_rate) });
      }
    });

    router.push({
      pathname: '/claim/photos',
      params: {
        job: JSON.stringify(job),
        items: JSON.stringify(items),
        total: total.toFixed(2),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <StepHeader title="Claim details" step={2} />

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.jobBox}>
              <Text style={styles.jobTitle}>
                #{job.confirmation_number || job.id} · {job.customer_name}
              </Text>
              <Text style={styles.jobMeta}>
                {job.installation_address} · {job.installation_date}
              </Text>
            </View>

            <Text style={styles.h2}>Claim details</Text>
            <Text style={styles.sub}>
              Adjust only the quantities you need. Amounts are calculated automatically.
            </Text>

            {fixedBase.map((r) => (
              <View key={r.id} style={styles.baseBanner}>
                <View style={styles.rowBetween}>
                  <Text style={styles.baseTitle}>{r.name}</Text>
                  <Text style={styles.baseVal}>{formatCurrency(r.default_rate)}</Text>
                </View>
                <Text style={styles.baseSub}>
                  {r.code === 'basic_installation'
                    ? 'Includes up to 5m cable coverage (after 5m: RM20/meter)'
                    : 'Standard installation base rate'}
                </Text>
              </View>
            ))}

            {actualCosts.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Actual costs</Text>
                {actualCosts.map((r) => (
                  <View key={r.id} style={{ gap: 6 }}>
                    <Text style={styles.label}>{r.name}</Text>
                    <View style={styles.moneyWrap}>
                      <Text style={styles.prefix}>RM</Text>
                      <TextInput
                        style={styles.moneyInput}
                        keyboardType="numeric"
                        placeholder="0.00"
                        placeholderTextColor={COLORS.textLight}
                        value={amounts[r.id] || ''}
                        onChangeText={(v) => setAmounts((prev) => ({ ...prev, [r.id]: v }))}
                      />
                    </View>
                  </View>
                ))}
              </View>
            ) : null}

            {perUnits.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Additional work</Text>
                {perUnits.map((r) => {
                  const qty = Number(quantities[r.id] || 0);
                  const sub = qty * Number(r.default_rate || 0);
                  return (
                    <View key={r.id} style={{ gap: 8 }}>
                      <Text style={styles.label}>{r.name}</Text>
                      <Text style={styles.unitMeta}>
                        {formatCurrency(r.default_rate)} / {r.unit_label || 'unit'}
                        {r.code === 'extra_cable' ? ' · After first 5m basic coverage' : ''}
                      </Text>
                      <View style={styles.stepperRow}>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() =>
                            setQuantities((prev) => ({ ...prev, [r.id]: Math.max(0, qty - 1) }))
                          }
                        >
                          <Text style={styles.stepBtnText}>−</Text>
                        </TouchableOpacity>
                        <Text style={styles.stepVal}>{qty}</Text>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => setQuantities((prev) => ({ ...prev, [r.id]: qty + 1 }))}
                        >
                          <Text style={styles.stepBtnText}>+</Text>
                        </TouchableOpacity>
                        <Text style={styles.stepAmt}>{formatCurrency(sub)}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.bottom}>
            <View style={styles.rowBetween}>
              <Text style={styles.totalLabel}>Total claim</Text>
              <Text style={styles.totalVal}>{formatCurrency(total)}</Text>
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleContinue} activeOpacity={0.85}>
              <Text style={styles.primaryBtnText}>Continue to photos &amp; receipts</Text>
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
  shell: { flex: 1, width: '100%', maxWidth: 800, backgroundColor: COLORS.background },
  content: { padding: SPACING.l, gap: 16 },
  jobBox: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    padding: 16,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  jobTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  jobMeta: { fontSize: 13, color: COLORS.textLight },
  h2: { fontSize: 24, fontWeight: '700', color: COLORS.text },
  sub: { fontSize: 15, color: COLORS.textLight, lineHeight: 22 },
  baseBanner: { backgroundColor: COLORS.mint, borderRadius: RADIUS.l, padding: 16, gap: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  baseTitle: { fontSize: 16, color: COLORS.text },
  baseVal: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  baseSub: { fontSize: 13, color: COLORS.primary },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 14,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  label: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  unitMeta: { fontSize: 13, color: COLORS.textLight },
  moneyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.s,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  prefix: { fontSize: 15, fontWeight: '600', color: COLORS.textLight },
  moneyInput: { flex: 1, textAlign: 'right', fontSize: 17, fontWeight: '600', color: COLORS.text },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.s,
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 20, fontWeight: '700', color: COLORS.primary },
  stepVal: { width: 32, textAlign: 'center', fontSize: 18, fontWeight: '700', color: COLORS.primary },
  stepAmt: { flex: 1, textAlign: 'right', fontSize: 16, fontWeight: '600', color: COLORS.text },
  bottom: {
    backgroundColor: COLORS.white,
    padding: SPACING.l,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  totalLabel: { fontSize: 17, color: COLORS.text },
  totalVal: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  primaryBtn: {
    minHeight: 54,
    borderRadius: RADIUS.l,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
});
