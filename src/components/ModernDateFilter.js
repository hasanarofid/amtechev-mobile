import React, { useState } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../styles/theme';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatMonthLabel(monthStr) {
  if (!monthStr) return 'All Dates';
  const [y, m] = monthStr.split('-');
  const idx = parseInt(m, 10) - 1;
  return `${MONTHS[idx] || m} ${y}`;
}

export default function ModernDateFilter({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [fromDate, setFromDate] = useState(value?.from || '');
  const [toDate, setToDate] = useState(value?.to || '');

  const displayLabel = value?.from && value?.to
    ? `${value.from} → ${value.to}`
    : formatMonthLabel(value?.month);

  const selectMonth = (monthIndex) => {
    const m = String(monthIndex + 1).padStart(2, '0');
    onChange({ month: `${year}-${m}`, from: '', to: '' });
    setOpen(false);
  };

  const applyRange = () => {
    if (fromDate.trim() && toDate.trim()) {
      onChange({ month: '', from: fromDate.trim(), to: toDate.trim() });
      setOpen(false);
    }
  };

  const clearFilter = () => {
    setFromDate('');
    setToDate('');
    onChange({ month: '', from: '', to: '' });
    setOpen(false);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.trigger}
        activeOpacity={0.8}
        onPress={() => setOpen(true)}
      >
        <View style={styles.triggerLeft}>
          <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
          <Text style={styles.triggerText}>{displayLabel}</Text>
        </View>
        <Ionicons name="chevron-down" size={18} color={COLORS.textLight} />
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Filter by Date</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>

            <View style={styles.yearRow}>
              <TouchableOpacity style={styles.yearBtn} onPress={() => setYear((y) => y - 1)}>
                <Ionicons name="chevron-back" size={18} color={COLORS.primary} />
              </TouchableOpacity>
              <Text style={styles.yearText}>{year}</Text>
              <TouchableOpacity style={styles.yearBtn} onPress={() => setYear((y) => y + 1)}>
                <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.monthGrid}>
              {MONTHS.map((label, idx) => {
                const mCode = `${year}-${String(idx + 1).padStart(2, '0')}`;
                const active = value?.month === mCode;
                return (
                  <TouchableOpacity
                    key={label}
                    style={[styles.monthChip, active && styles.monthChipActive]}
                    onPress={() => selectMonth(idx)}
                  >
                    <Text style={[styles.monthChipText, active && styles.monthChipTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.divider} />

            <Text style={styles.rangeLabel}>Custom Date Range (YYYY-MM-DD)</Text>
            <View style={styles.rangeRow}>
              <TextInput
                style={styles.dateInput}
                placeholder="From: 2026-12-01"
                placeholderTextColor={COLORS.textLight}
                value={fromDate}
                onChangeText={setFromDate}
              />
              <TextInput
                style={styles.dateInput}
                placeholder="To: 2026-12-31"
                placeholderTextColor={COLORS.textLight}
                value={toDate}
                onChangeText={setToDate}
              />
            </View>

            <View style={styles.actions}>
              <TouchableOpacity style={styles.clearBtn} onPress={clearFilter}>
                <Text style={styles.clearText}>All Dates</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={applyRange}>
                <Text style={styles.applyText}>Apply Range</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  triggerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  triggerText: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 47, 64, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.l,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: SPACING.l,
    gap: 14,
    ...Platform.select({
      web: { boxShadow: '0 20px 48px rgba(20, 47, 64, 0.22)' },
      default: { elevation: 8 },
    }),
  },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  yearBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearText: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  monthChip: {
    width: '23%',
    paddingVertical: 10,
    borderRadius: RADIUS.s,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  monthChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  monthChipText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  monthChipTextActive: { color: COLORS.white },
  divider: { height: 1, backgroundColor: COLORS.divider },
  rangeLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textLight },
  rangeRow: { flexDirection: 'row', gap: 8 },
  dateInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.s,
    padding: 10,
    fontSize: 13,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  clearBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  applyBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.l,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: { fontSize: 14, fontWeight: '600', color: COLORS.white },
});
