import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SPACING } from '../styles/theme';

export default function StepHeader({ title, step, total = 4 }) {
  const router = useRouter();

  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.stepLabel}>STEP {step} OF {total}</Text>
      <View style={styles.track}>
        {Array.from({ length: total }).map((_, idx) => (
          <View
            key={idx}
            style={[styles.seg, idx < step && styles.segFilled]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.l,
    paddingVertical: 18,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { padding: 2 },
  title: { flex: 1, fontSize: 22, fontWeight: '700', color: COLORS.text },
  stepLabel: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  track: { flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: COLORS.border },
  segFilled: { backgroundColor: COLORS.primary },
});
