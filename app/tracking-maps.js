import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

let WebView = null;
if (Platform.OS !== 'web') {
  WebView = require('react-native-webview').WebView;
}

const LEAFLET_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>html,body,#map{margin:0;padding:0;width:100%;height:100%;}</style>
</head>
<body>
  <div id="map"></div>
  <script>
    const installer = [3.1480, 101.6150];
    const customer = [3.1656, 101.6085];
    const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([3.157, 101.612], 14);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
    const blueIcon = L.divIcon({ className: '', html: '<div style="width:16px;height:16px;border-radius:50%;background:#2563EB;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>', iconSize: [16,16], iconAnchor: [8,8] });
    const greenIcon = L.divIcon({ className: '', html: '<div style="width:18px;height:18px;border-radius:50%;background:#166534;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>', iconSize: [18,18], iconAnchor: [9,9] });
    L.marker(installer, { icon: blueIcon }).addTo(map).bindPopup('Installer (You)');
    L.marker(customer, { icon: greenIcon }).addTo(map).bindPopup('Customer Site: Damansara Perdana').openPopup();
    L.polyline([installer, customer], { color: '#166534', weight: 4, dashArray: '6, 6' }).addTo(map);
  </script>
</body>
</html>`;

export default function TrackingMapsScreen() {
  const router = useRouter();

  const openExternalNav = () => {
    Linking.openURL('https://www.google.com/maps/dir/?api=1&destination=3.1656,101.6085');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={22} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Job Tracking</Text>
        </View>
        <View style={styles.statusPill}>
          <Text style={styles.statusText}>On The Way</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.mapCard}>
          {Platform.OS === 'web' ? (
            <iframe
              srcDoc={LEAFLET_HTML}
              style={{ width: '100%', height: '100%', border: 'none' }}
              title="Live Route Map"
            />
          ) : (
            WebView && <WebView source={{ html: LEAFLET_HTML }} style={{ flex: 1 }} />
          )}
          <View style={styles.mapBadgeTop}>
            <Text style={styles.mapBadgeTopText}>Live Route Map • 3.2 km</Text>
          </View>
          <View style={styles.mapBadgeBottom}>
            <Text style={styles.mapBadgeBottomText}>GPS Active • ETA 8 mins</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Job Ref</Text>
            <Text style={styles.summaryVal}>#EV-0244 • Ms. Nurul Huda</Text>
          </View>
          <View style={[styles.summaryRow, { marginTop: 8 }]}>
            <Text style={styles.summaryLabel}>Destination</Text>
            <Text style={styles.summaryVal}>Damansara Perdana, PJ</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.btnOutline} onPress={openExternalNav}>
          <Text style={styles.btnOutlineText}>Open Navigation (Waze / Maps)</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnPrimary} onPress={() => router.back()}>
          <Text style={styles.btnPrimaryText}>Mark Arrived at Site</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  statusPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: { color: '#2563EB', fontSize: 12, fontWeight: '700' },
  content: { flex: 1, padding: 20, gap: 14 },
  mapCard: {
    height: 240,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  mapBadgeTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  mapBadgeTopText: { fontSize: 11, fontWeight: '700', color: '#0F172A' },
  mapBadgeBottom: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(15,23,42,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  mapBadgeBottomText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  summaryVal: { fontSize: 14, color: '#0F172A', fontWeight: '700' },
  btnOutline: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#166534',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnOutlineText: { color: '#166534', fontSize: 15, fontWeight: '700' },
  btnPrimary: {
    height: 54,
    borderRadius: 14,
    backgroundColor: '#166534',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});

