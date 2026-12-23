import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { adminService } from '../services/api';
import { exportInspectionPdf } from '../services/inspectionReportFiles';
import { COLORS, RADIUS, SPACING } from '../styles/theme';
import { getInspectionPdf, inspectionReportError } from '../utils/inspectionReport.mjs';

export default function InspectionReportModal({ jobId, onClose }) {
  const [lang, setLang] = useState('en');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const request = new AbortController();
    setReport(null);
    setLoading(true);
    setNotice('');
    adminService.getInspectionReport(jobId, lang, request.signal)
      .then(({ data }) => {
        if (!request.signal.aborted) setReport(data.data);
      })
      .catch((error) => {
        if (!request.signal.aborted) setNotice(inspectionReportError(error, 'Unable to load the inspection report.'));
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => request.abort();
  }, [jobId, lang, attempt]);

  const exportReport = async (action) => {
    if (busy || report?.internal !== false || report.lang !== lang) return;
    setBusy(true);
    setNotice('');
    try {
      const response = await adminService.downloadInspectionReport(jobId, lang);
      const exported = await exportInspectionPdf(getInspectionPdf(response, jobId, lang), action);
      if (exported && action === 'save' && Platform.OS === 'android') setNotice('PDF saved to the selected folder.');
    } catch (error) {
      setNotice(inspectionReportError(error, error?.message === 'Install the latest app build to share PDF files.'
        ? error.message : 'Unable to save or share the inspection PDF. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={() => !busy && onClose()}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.heading}>
            <Text style={styles.title}>Customer PDF Report</Text>
            {report?.reference && <Text style={styles.meta}>{report.reference}</Text>}
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close report" disabled={busy} onPress={onClose} style={styles.option}>
            <Ionicons name="close" size={22} color={COLORS.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.options}>
          {[['en', 'English'], ['ms', 'Bahasa Melayu']].map(([code, label]) => (
            <TouchableOpacity key={code} accessibilityRole="button" accessibilityState={{ selected: lang === code }} disabled={busy} onPress={() => setLang(code)} style={[styles.option, lang === code && styles.selected]}>
              <Text style={lang === code ? styles.selectedText : styles.meta}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {notice ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text> : null}
        {loading || busy ? <ActivityIndicator style={styles.spinner} color={COLORS.primary} /> : null}
        {!loading && !report && (
          <TouchableOpacity accessibilityRole="button" style={styles.retry} onPress={() => setAttempt((value) => value + 1)}>
            <Text style={styles.selectedText}>Retry</Text>
          </TouchableOpacity>
        )}
        {!!report && (
          <>
            <ScrollView contentContainerStyle={styles.content}>
              <Text style={styles.title}>{report.title}</Text>
              <Text style={styles.meta}>{report.status}</Text>
              {report.internal && <Text style={styles.notice}>{report.internalLabel}. Approve Site Inspection to download or share.</Text>}
              {Object.entries(report.sections).map(([section, rows]) => (
                <View key={section} style={styles.section}>
                  <Text style={styles.sectionTitle}>{section}</Text>
                  {Object.entries(rows).map(([label, value]) => (
                    <View key={label} style={styles.row}>
                      <Text style={styles.meta}>{label}</Text>
                      <Text style={styles.value}>{value === null || value === '' ? '-' : value}</Text>
                    </View>
                  ))}
                </View>
              ))}
              {report.photos.length || report.photoNote ? (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>{report.photoTitle}</Text>
                  {report.photoNote ? <Text style={styles.meta}>{report.photoNote}</Text> : null}
                  {report.photos.map((photo, index) => (
                    <View key={`${photo.label}-${index}`} style={styles.row}>
                      <Image source={photo.data} cachePolicy="none" contentFit="contain" style={styles.photo} accessibilityLabel={photo.label} />
                      <Text style={styles.meta}>{photo.label}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </ScrollView>
            {!report.internal && report.lang === lang && (
              <View style={styles.footer}>
                {Platform.OS !== 'ios' && (
                  <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => exportReport('save')} style={styles.action}>
                    <Text style={styles.actionText}>Download PDF</Text>
                  </TouchableOpacity>
                )}
                {Platform.OS !== 'web' && (
                  <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => exportReport('share')} style={styles.action}>
                    <Text style={styles.actionText}>{Platform.OS === 'ios' ? 'Save or Share PDF' : 'Share PDF'}</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.white },
  header: { flexDirection: 'row', alignItems: 'center', padding: SPACING.l, gap: SPACING.s },
  heading: { flex: 1 },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  options: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: SPACING.l, gap: SPACING.s },
  option: { borderWidth: 1, borderColor: COLORS.divider, borderRadius: RADIUS.m, padding: SPACING.s },
  selected: { borderColor: COLORS.primary },
  selectedText: { color: COLORS.primary, fontWeight: '700' },
  meta: { color: COLORS.textLight },
  notice: { color: COLORS.text, marginHorizontal: SPACING.l, marginVertical: SPACING.s },
  spinner: { margin: SPACING.m },
  retry: { padding: SPACING.l },
  content: { gap: SPACING.s, padding: SPACING.l },
  section: { borderRadius: RADIUS.m, borderWidth: 1, borderColor: COLORS.divider, padding: SPACING.m },
  sectionTitle: { color: COLORS.primary, fontSize: 15, fontWeight: '800' },
  row: { paddingTop: SPACING.s },
  value: { color: COLORS.text, fontWeight: '600' },
  photo: { width: '100%', height: 200 },
  footer: { padding: SPACING.l, flexDirection: 'row', gap: SPACING.s },
  action: { flex: 1, alignItems: 'center', backgroundColor: COLORS.primary, borderRadius: RADIUS.m, padding: SPACING.m },
  actionText: { color: COLORS.white, fontWeight: '700', textAlign: 'center' },
});