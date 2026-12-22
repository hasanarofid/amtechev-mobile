import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ModernDateFilter from './ModernDateFilter';
import { COLORS, RADIUS, SPACING } from '../styles/theme';

/**
 * Reusable mobile Select2-style filter bar with Search, Date Range/Month picker,
 * and optional Select2 dropdown (e.g., Category, Installer, Role).
 */
export default function Select2FilterBar({
  search = '',
  onSearchChange,
  searchPlaceholder = 'Search ref #, name...',
  dateFilter,
  onDateChange,
  selectLabel = 'Category',
  selectOptions = [], // [{ key, label }]
  selectValue = 'all',
  onSelectChange,
}) {
  const [selectOpen, setSelectOpen] = useState(false);
  const [dropdownQuery, setDropdownQuery] = useState('');

  const selectedOption = useMemo(
    () => selectOptions.find((o) => o.key === selectValue) || selectOptions[0],
    [selectOptions, selectValue]
  );

  const filteredOptions = useMemo(() => {
    const q = dropdownQuery.trim().toLowerCase();
    if (!q) return selectOptions;
    return selectOptions.filter((o) => String(o.label).toLowerCase().includes(q));
  }, [selectOptions, dropdownQuery]);

  return (
    <View style={styles.wrapper}>
      {onSearchChange ? (
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={COLORS.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder={searchPlaceholder}
            placeholderTextColor={COLORS.textLight}
            value={search}
            onChangeText={onSearchChange}
            returnKeyType="search"
          />
          {search ? (
            <TouchableOpacity onPress={() => onSearchChange('')}>
              <Ionicons name="close-circle" size={16} color={COLORS.textLight} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <View style={styles.row}>
        {onDateChange ? (
          <View style={{ flex: 1 }}>
            <ModernDateFilter value={dateFilter} onChange={onDateChange} />
          </View>
        ) : null}

        {selectOptions.length > 0 && onSelectChange ? (
          <TouchableOpacity
            style={styles.selectTrigger}
            activeOpacity={0.8}
            onPress={() => {
              setDropdownQuery('');
              setSelectOpen(true);
            }}
          >
            <Ionicons name="options-outline" size={16} color={COLORS.primary} />
            <Text style={styles.selectText} numberOfLines={1}>
              {selectedOption?.label || selectLabel}
            </Text>
            <Ionicons name="chevron-down" size={16} color={COLORS.textLight} />
          </TouchableOpacity>
        ) : null}
      </View>

      <Modal
        visible={selectOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Select {selectLabel}</Text>
              <TouchableOpacity onPress={() => setSelectOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>

            {selectOptions.length > 5 ? (
              <View style={styles.modalSearch}>
                <Ionicons name="search-outline" size={16} color={COLORS.textLight} />
                <TextInput
                  style={styles.searchInput}
                  placeholder={`Search ${selectLabel.toLowerCase()}...`}
                  placeholderTextColor={COLORS.textLight}
                  value={dropdownQuery}
                  onChangeText={setDropdownQuery}
                />
              </View>
            ) : null}

            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
              {filteredOptions.map((opt) => {
                const active = opt.key === selectValue;
                return (
                  <TouchableOpacity
                    key={String(opt.key)}
                    style={[styles.optionRow, active && styles.optionRowActive]}
                    onPress={() => {
                      onSelectChange(opt.key);
                      setSelectOpen(false);
                    }}
                  >
                    <Text style={[styles.optionText, active && styles.optionTextActive]}>
                      {opt.label}
                    </Text>
                    {active ? (
                      <Ionicons name="checkmark" size={18} color={COLORS.primary} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
    paddingHorizontal: SPACING.m,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    paddingVertical: 0,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  selectTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  selectText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: SPACING.l,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.m,
    gap: 10,
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    paddingHorizontal: 10,
    height: 38,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: RADIUS.s,
  },
  optionRowActive: {
    backgroundColor: COLORS.mint,
  },
  optionText: {
    fontSize: 14,
    color: COLORS.text,
  },
  optionTextActive: {
    fontWeight: '700',
    color: COLORS.primary,
  },
});
