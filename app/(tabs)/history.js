import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { COLORS, SPACING } from '../../src/styles/theme';
import { affiliateService } from '../../src/services/api';

const HistoryScreen = () => {
  const [commissions, setCommissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCommissions();
  }, []);

  const loadCommissions = async () => {
    try {
      const response = await affiliateService.getCommissions();
      setCommissions(response.data.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.item}>
      <View>
        <Text style={styles.title}>{item.order_id ? `Order #${item.order_id}` : `Booking #${item.booking_id}`}</Text>
        <Text style={styles.date}>{new Date(item.created_at).toLocaleDateString()}</Text>
      </View>
      <View style={styles.rightSide}>
        <Text style={styles.amount}>RM {item.amount}</Text>
        <Text style={[styles.status, { color: item.status === 'approved' ? COLORS.success : COLORS.warning }]}>
          {item.status.toUpperCase()}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Commission History</Text>
      </View>
      <FlatList
        data={commissions}
        renderItem={renderItem}
        keyExtractor={item => item.id.toString()}
        contentContainerStyle={styles.list}
        onRefresh={loadCommissions}
        refreshing={loading}
        ListEmptyComponent={<Text style={styles.empty}>No commissions recorded yet.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SPACING.l, paddingTop: 60, backgroundColor: COLORS.white },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  list: { padding: SPACING.m },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    padding: SPACING.m,
    borderRadius: 12,
    marginBottom: SPACING.s,
    elevation: 1,
  },
  title: { fontSize: 16, fontWeight: 'bold', color: COLORS.text },
  date: { fontSize: 12, color: COLORS.textLight, marginTop: 4 },
  rightSide: { alignItems: 'flex-end' },
  amount: { fontSize: 16, fontWeight: 'bold', color: COLORS.secondary },
  status: { fontSize: 10, fontWeight: 'bold', marginTop: 4 },
  empty: { textAlign: 'center', marginTop: 40, color: COLORS.textLight }
});

export default HistoryScreen;
