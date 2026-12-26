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
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ModernAlert from '../src/components/ModernAlert';
import { installerService } from '../src/services/api';
import { COLORS, RADIUS, SPACING } from '../src/styles/theme';
import { escapeHtml } from '../src/utils/security';

let WebView = null;
if (Platform.OS !== 'web') {
  WebView = require('react-native-webview').WebView;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function buildLeafletHtml(installerCoords, customerCoords, customerLabel) {
  const inst = installerCoords || [customerCoords[0] - 0.012, customerCoords[1] - 0.01];
  const safeLabel = JSON.stringify(escapeHtml(customerLabel || 'Customer Site'));

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html,body,#map{margin:0;padding:0;width:100%;height:100%;}
    .inst-pin{position:relative;width:38px;height:38px;display:flex;align-items:center;justify-content:center;}
    .inst-pulse{position:absolute;width:38px;height:38px;border-radius:50%;background:rgba(37,99,235,0.22);animation:pulse 1.8s infinite;}
    .inst-core{position:relative;width:30px;height:30px;border-radius:50%;background:#142F40;border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.35);}
    .ev-pin{width:34px;height:34px;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);background:#217548;border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.35);}
    .ev-pin svg{transform:rotate(45deg);}
    @keyframes pulse{0%{transform:scale(0.85);opacity:0.9}70%{transform:scale(1.35);opacity:0}100%{transform:scale(0.85);opacity:0}}
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const installer = [${inst[0]}, ${inst[1]}];
    const customer = [${customerCoords[0]}, ${customerCoords[1]}];
    const map = L.map('map', { zoomControl: false, attributionControl: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

    const installerIcon = L.divIcon({
      className: '',
      html: '<div class="inst-pin"><div class="inst-pulse"></div><div class="inst-core"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8EE0AD" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg></div></div>',
      iconSize: [38, 38],
      iconAnchor: [19, 19]
    });

    const evSiteIcon = L.divIcon({
      className: '',
      html: '<div class="ev-pin"><svg width="15" height="15" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></div>',
      iconSize: [34, 34],
      iconAnchor: [17, 34]
    });

    L.marker(installer, { icon: installerIcon }).addTo(map).bindPopup('Installer EV (You)');
    L.marker(customer, { icon: evSiteIcon }).addTo(map).bindPopup(${safeLabel}).openPopup();
    L.polyline([installer, customer], { color: '#217548', weight: 4, dashArray: '7, 7' }).addTo(map);
    map.fitBounds([installer, customer], { padding: [44, 44], maxZoom: 15 });
  </script>
</body>
</html>`;
}

export default function TrackingMapsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const [job, setJob] = useState(null);
  const [trackingUrl, setTrackingUrl] = useState('');
  const [destCoords, setDestCoords] = useState(null);
  const [installerCoords, setInstallerCoords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [alertState, setAlertState] = useState({
    visible: false,
    tone: 'success',
    title: '',
    message: '',
  });

  const loadTrackingData = useCallback(async () => {
    setLoading(true);
    try {
      let targetId = params.id ? Number(params.id) : null;
      if (!targetId) {
        const jobsRes = await installerService.getJobs();
        const first = jobsRes.data?.jobs?.[0]?.confirmation;
        if (first?.id) targetId = first.id;
      }

      if (!targetId) {
        setJob(null);
        setLoading(false);
        return;
      }

      const trackRes = await installerService.getJobTracking(targetId);
      const trackJob = trackRes.data?.job;
      const dest = trackRes.data?.destination;
      setJob(trackJob || null);
      if (trackRes.data?.tracking_url) {
        setTrackingUrl(trackRes.data.tracking_url);
      }
      if (dest?.latitude && dest?.longitude) {
        setDestCoords([Number(dest.latitude), Number(dest.longitude)]);
      }

      if (Platform.OS !== 'web') {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          const coords = [pos.coords.latitude, pos.coords.longitude];
          setInstallerCoords(coords);
          const locRes = await installerService
            .updateJobLocation(targetId, {
              latitude: coords[0],
              longitude: coords[1],
            })
            .catch(() => null);
          if (locRes?.data?.tracking_url) {
            setTrackingUrl(locRes.data.tracking_url);
          }
        }
      }
    } catch (_e) {
      setJob(null);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadTrackingData();
  }, [loadTrackingData]);

  // Stream live GPS updates every ~12s while the installer is On The Way
  useEffect(() => {
    if (Platform.OS === 'web' || !job?.id || job?.operational_status !== 'on_the_way') {
      return undefined;
    }

    let sub = null;
    let active = true;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || !active) return;

        sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 12000,
            distanceInterval: 15,
          },
          (pos) => {
            if (!active) return;
            const coords = [pos.coords.latitude, pos.coords.longitude];
            setInstallerCoords(coords);
            installerService
              .updateJobLocation(job.id, {
                latitude: coords[0],
                longitude: coords[1],
              })
              .catch(() => {});
          }
        );
      } catch {
        // ignore location watch errors
      }
    })();

    return () => {
      active = false;
      if (sub) sub.remove();
    };
  }, [job?.id, job?.operational_status]);

  const distanceKm = useMemo(() => {
    if (!installerCoords || !destCoords) return null;
    return haversineKm(installerCoords[0], installerCoords[1], destCoords[0], destCoords[1]);
  }, [installerCoords, destCoords]);

  const etaMinutes = distanceKm !== null ? Math.max(2, Math.round((distanceKm / 35) * 60)) : null;

  const mapHtml = useMemo(() => {
    if (!destCoords) return '';
    return buildLeafletHtml(
      installerCoords,
      destCoords,
      job ? `${job.customer_name} • ${job.installation_address || ''}` : 'Customer Site'
    );
  }, [installerCoords, destCoords, job]);

  const openExternalNav = () => {
    if (destCoords) {
      Linking.openURL(
        `https://www.google.com/maps/dir/?api=1&destination=${destCoords[0]},${destCoords[1]}`
      );
    } else if (job?.installation_address) {
      Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.installation_address)}`
      );
    }
  };

  const handleStartJourney = async () => {
    if (!job) return;
    setUpdating(true);
    try {
      const lat = installerCoords?.[0] ?? destCoords?.[0] ?? 3.139;
      const lng = installerCoords?.[1] ?? destCoords?.[1] ?? 101.6869;
      const res = await installerService.updateJobLocation(job.id, {
        latitude: lat,
        longitude: lng,
        operational_status: 'on_the_way',
      });
      if (res?.data?.tracking_url) {
        setTrackingUrl(res.data.tracking_url);
      }
      setJob((prev) => (prev ? { ...prev, operational_status: 'on_the_way' } : prev));
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Journey Started',
        message: 'Live GPS tracking is now active. Tap "Share Tracking via WhatsApp" to send the live link to the customer.',
      });
    } catch (_e) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Update Failed',
        message: 'Unable to start journey right now.',
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (!job) return;
    const rawPhone = String(job.customer_phone || '').replace(/\D+/g, '');
    const waPhone = rawPhone.startsWith('0') ? `6${rawPhone}` : rawPhone;
    const link = trackingUrl || `https://amtechev.com/track/${job.ref}`;
    const msg =
      `Hello ${job.customer_name || 'Customer'}, this is your Amtech EV technician. ` +
      `I am on the way for installation #${job.ref}. ` +
      `You can track my live arrival in your browser here: ${link}`;
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    Linking.openURL(url).catch(() => {});
  };

  const handleMarkArrived = async () => {
    if (!job) return;
    setUpdating(true);
    try {
      const lat = installerCoords?.[0] ?? destCoords?.[0] ?? 3.139;
      const lng = installerCoords?.[1] ?? destCoords?.[1] ?? 101.6869;
      await installerService.updateJobLocation(job.id, {
        latitude: lat,
        longitude: lng,
        operational_status: 'arrived',
      });
      setJob((prev) => (prev ? { ...prev, operational_status: 'arrived' } : prev));
      setAlertState({
        visible: true,
        tone: 'success',
        title: 'Status Updated',
        message: 'Marked as Arrived at Site. Installation Admin has been updated.',
      });
    } catch (_e) {
      setAlertState({
        visible: true,
        tone: 'danger',
        title: 'Update Failed',
        message: 'Unable to update arrival status right now.',
      });
    } finally {
      setUpdating(false);
    }
  };

  const statusLabel = (job?.operational_status || 'assigned').replace(/_/g, ' ').toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.viewport}>
        <View style={styles.shell}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                <Ionicons name="chevron-back" size={22} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Job Tracking</Text>
            </View>
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>{statusLabel}</Text>
            </View>
          </View>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading live GPS &amp; job route...</Text>
            </View>
          ) : !job ? (
            <View style={styles.centerState}>
              <Ionicons name="map-outline" size={36} color={COLORS.textLight} />
              <Text style={styles.emptyTitle}>No active job to track</Text>
              <Text style={styles.emptySub}>
                Assigned installation jobs will appear here with live route navigation.
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={styles.mapCard}>
                {Platform.OS === 'web' ? (
                  <iframe
                    srcDoc={mapHtml}
                    style={{ width: '100%', height: '100%', border: 'none' }}
                    title="Live Route Map"
                  />
                ) : (
                  WebView && (
                    <WebView
                      source={{ html: mapHtml }}
                      style={{ flex: 1 }}
                      originWhitelist={['https://*', 'about:blank']}
                      allowFileAccess={false}
                      allowUniversalAccessFromFileURLs={false}
                    />
                  )
                )}
                <View style={styles.mapBadgeTop}>
                  <Text style={styles.mapBadgeTopText}>
                    {distanceKm !== null
                      ? `Live Route • ${distanceKm.toFixed(1)} km`
                      : 'Customer Site Pin'}
                  </Text>
                </View>
                <View style={styles.mapBadgeBottom}>
                  <Text style={styles.mapBadgeBottomText}>
                    {installerCoords
                      ? `GPS Active • ETA ~${etaMinutes} mins`
                      : 'GPS standby • Tap Navigate'}
                  </Text>
                </View>
              </View>

              <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Job Ref</Text>
                  <Text style={styles.summaryVal}>
                    #{job.ref} • {job.customer_name}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Date</Text>
                  <Text style={styles.summaryVal}>{job.installation_date || '-'}</Text>
                </View>
                <View style={{ gap: 4 }}>
                  <Text style={styles.summaryLabel}>Destination</Text>
                  <Text style={styles.summaryAddress}>{job.installation_address || '-'}</Text>
                </View>
              </View>

              <TouchableOpacity style={styles.btnOutline} onPress={openExternalNav} activeOpacity={0.85}>
                <Ionicons name="navigate-outline" size={20} color={COLORS.primary} />
                <Text style={styles.btnOutlineText}>Open Navigation (Waze / Maps)</Text>
              </TouchableOpacity>

              {job.operational_status !== 'on_the_way' &&
              job.operational_status !== 'arrived' &&
              job.operational_status !== 'in_progress' &&
              job.operational_status !== 'completed' &&
              job.operational_status !== 'verified' ? (
                <TouchableOpacity
                  style={[styles.btnPrimary, { backgroundColor: '#1C6090' }, updating && { opacity: 0.7 }]}
                  disabled={updating}
                  onPress={handleStartJourney}
                  activeOpacity={0.85}
                >
                  <Text style={styles.btnPrimaryText}>Start Journey (On The Way)</Text>
                </TouchableOpacity>
              ) : null}

              {trackingUrl ? (
                <TouchableOpacity
                  style={[styles.btnOutline, { borderColor: '#25D366' }]}
                  onPress={handleShareWhatsApp}
                  activeOpacity={0.85}
                >
                  <Ionicons name="logo-whatsapp" size={20} color="#128C7E" />
                  <Text style={[styles.btnOutlineText, { color: '#128C7E' }]}>
                    Share Live Tracking via WhatsApp
                  </Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                style={[styles.btnPrimary, updating && { opacity: 0.7 }]}
                disabled={updating}
                onPress={handleMarkArrived}
                activeOpacity={0.85}
              >
                {updating ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.btnPrimaryText}>Mark Arrived at Site</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          )}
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
  shell: { flex: 1, width: '100%', maxWidth: 430, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.l,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  statusPill: {
    backgroundColor: COLORS.mint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusText: { color: COLORS.primary, fontSize: 11, fontWeight: '700' },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.l, gap: 10 },
  loadingText: { fontSize: 14, color: COLORS.textLight, fontWeight: '500' },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 14, color: COLORS.textLight, textAlign: 'center' },
  content: { padding: SPACING.l, gap: 14 },
  mapCard: {
    height: 270,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  mapBadgeTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  mapBadgeTopText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  mapBadgeBottom: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(20,47,64,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  mapBadgeBottomText: { fontSize: 11, fontWeight: '600', color: COLORS.white },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.divider,
    gap: 10,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 13, color: COLORS.textLight, fontWeight: '600' },
  summaryVal: { fontSize: 14, color: COLORS.text, fontWeight: '700' },
  summaryAddress: { fontSize: 14, color: COLORS.text, lineHeight: 20 },
  btnOutline: {
    minHeight: 52,
    borderRadius: RADIUS.l,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnOutlineText: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  btnPrimary: {
    minHeight: 54,
    borderRadius: RADIUS.l,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryText: { fontSize: 16, fontWeight: '600', color: COLORS.white },
});
