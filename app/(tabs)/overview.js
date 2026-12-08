import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share } from 'react-native';
import { COLORS, SPACING } from '../../src/styles/theme';
import { affiliateService } from '../../src/services/api';
import { Ionicons } from '@expo/vector-icons';

const DashboardScreen = () => {
  const [stats, setStats] = useState(null);
  const [recentCommissions, setRecentCommissions] = useState([]);
  const [affiliate, setAffiliate] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await affiliateService.getDashboard();
      setStats(response.data.stats);
      setRecentCommissions(response.data.recent_commissions);
      setAffiliate(response.data.affiliate);
    } catch (error) {
      console.error(error);
    }
  };

  const shareReferralLink = async () => {
    if (!affiliate) return;
    const url = `https://amtechev.com/ref/${affiliate.referral_code}`;
    try {
      await Share.share({
        message: `Check out Amtech EV Chargers! Use my link: ${url}`,
        url: url,
      });
    } catch (error) {
      alert(error.message);
    }
  };

  if (!stats) return <View style={styles.loading}><Text>Loading...</Text></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcome}>Welcome back,</Text>
        <Text style={styles.name}>{affiliate?.user?.name || 'Partner'}</Text>
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Available Balance</Text>
        <Text style={styles.balanceAmount}>RM {stats.balance.toLocaleString()}</Text>
        <TouchableOpacity style={styles.payoutButton}>
          <Text style={styles.payoutButtonText}>Request Payout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Ionicons name="cash-outline" size={24} color={COLORS.primary} />
          <Text style={styles.statValue}>RM {stats.total_earnings}</Text>
          <Text style={styles.statLabel}>Total Earned</Text>
        </View>
        <View style={styles.statBox}>
          <Ionicons name="time-outline" size={24} color={COLORS.warning} />
          <Text style={styles.statValue}>RM {stats.pending_earnings}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View style={styles.statBox}>
          <Ionicons name="eye-outline" size={24} color={COLORS.secondary} />
          <Text style={styles.statValue}>{stats.total_clicks}</Text>
          <Text style={styles.statLabel}>Clicks</Text>
        </View>
      </View>

      <View style={styles.shareCard}>
        <Text style={styles.sectionTitle}>Your Referral Link</Text>
        <View style={styles.linkContainer}>
          <Text style={styles.linkText} numberOfLines={1}>amtechev.com/ref/{affiliate?.referral_code}</Text>
          <TouchableOpacity onPress={shareReferralLink}>
            <Ionicons name="share-social-outline" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.recentSection}>
        <Text style={styles.sectionTitle}>Recent Commissions</Text>
        {recentCommissions.map((item) => (
          <View key={item.id} style={styles.commissionItem}>
            <View>
              <Text style={styles.commissionType}>{item.order_id ? 'Order' : 'Booking'}</Text>
              <Text style={styles.commissionDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
            </View>
            <Text style={styles.commissionAmount}>+ RM {item.amount}</Text>
          </View>
        ))}
        {recentCommissions.length === 0 && <Text style={styles.emptyText}>No commissions yet.</Text>}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: SPACING.l, paddingTop: 60 },
  welcome: { fontSize: 16, color: COLORS.textLight },
  name: { fontSize: 24, fontWeight: 'bold', color: COLORS.text },
  balanceCard: {
    margin: SPACING.m,
    padding: SPACING.l,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  balanceAmount: { color: COLORS.white, fontSize: 32, fontWeight: 'bold', marginVertical: SPACING.s },
  payoutButton: {
    backgroundColor: COLORS.secondary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: SPACING.s,
  },
  payoutButtonText: { color: COLORS.white, fontWeight: 'bold' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SPACING.m },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.white,
    margin: 5,
    padding: SPACING.m,
    borderRadius: 15,
    alignItems: 'center',
    elevation: 2,
  },
  statValue: { fontSize: 16, fontWeight: 'bold', color: COLORS.text, marginTop: 5 },
  statLabel: { fontSize: 12, color: COLORS.textLight },
  shareCard: {
    margin: SPACING.m,
    padding: SPACING.m,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    elevation: 2,
  },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: SPACING.m, color: COLORS.text },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F2F5',
    padding: SPACING.m,
    borderRadius: 10,
    justifyContent: 'space-between',
  },
  linkText: { color: COLORS.textLight, flex: 1, marginRight: 10 },
  recentSection: { padding: SPACING.m },
  commissionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.m,
    borderRadius: 12,
    marginBottom: SPACING.s,
  },
  commissionType: { fontWeight: 'bold', color: COLORS.text },
  commissionDate: { fontSize: 12, color: COLORS.textLight },
  commissionAmount: { color: COLORS.secondary, fontWeight: 'bold' },
  emptyText: { textAlign: 'center', color: COLORS.textLight, marginTop: 20 },
});

export default DashboardScreen;
