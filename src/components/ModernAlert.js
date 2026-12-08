import React from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../styles/theme';

const TONE_MAP = {
  info: { icon: 'information-circle', color: COLORS.primary, bg: COLORS.mint },
  success: { icon: 'checkmark-circle', color: COLORS.primary, bg: COLORS.mint },
  warning: { icon: 'alert-circle', color: COLORS.warning, bg: COLORS.warningBg },
  danger: { icon: 'warning', color: COLORS.danger, bg: COLORS.dangerBg },
};

export default function ModernAlert({
  visible,
  tone = 'info',
  title,
  message,
  confirmText = 'OK',
  cancelText,
  onConfirm,
  onCancel,
}) {
  const palette = TONE_MAP[tone] || TONE_MAP.info;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel || onConfirm}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.iconBadge, { backgroundColor: palette.bg }]}>
            <Ionicons name={palette.icon} size={26} color={palette.color} />
          </View>

          {title ? <Text style={styles.title}>{title}</Text> : null}
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.actions}>
            {cancelText ? (
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={onCancel}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelText}>{cancelText}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                tone === 'danger' && styles.confirmBtnDanger,
              ]}
              onPress={onConfirm}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 47, 64, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.l,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: SPACING.l,
    alignItems: 'center',
    gap: 12,
    ...Platform.select({
      web: {
        boxShadow: '0 20px 48px rgba(20, 47, 64, 0.22)',
      },
      default: {
        elevation: 8,
      },
    }),
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.l,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDanger: {
    backgroundColor: COLORS.danger,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
});
