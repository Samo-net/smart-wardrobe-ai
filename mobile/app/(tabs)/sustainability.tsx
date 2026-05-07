import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { sustainabilityApi } from '../../services/api';
import { SustainabilityData } from '../../types';

function ScoreRing({ score }: { score: number }) {
  const color = score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444';
  const label = score >= 70 ? 'Excellent' : score >= 40 ? 'Good' : 'Needs Work';
  return (
    <View style={[styles.ring, { borderColor: color }]}>
      <Text style={[styles.ringScore, { color }]}>{score}%</Text>
      <Text style={[styles.ringLabel, { color }]}>{label}</Text>
    </View>
  );
}

export default function SustainabilityScreen() {
  const [data, setData] = useState<SustainabilityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await sustainabilityApi.getData();
      setData(result);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <Text style={styles.title}>Eco Score</Text>
      <Text style={styles.subtitle}>How sustainably are you using your wardrobe?</Text>

      {data && <ScoreRing score={data.score} />}

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{data?.total_items ?? 0}</Text>
          <Text style={styles.statLabel}>Total Items</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#10b981' }]}>{data?.worn_last_30_days ?? 0}</Text>
          <Text style={styles.statLabel}>Worn (30 days)</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#ef4444' }]}>{data?.unworn_30_plus?.length ?? 0}</Text>
          <Text style={styles.statLabel}>Unworn</Text>
        </View>
      </View>

      {(data?.unworn_30_plus?.length ?? 0) > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Items You Haven't Worn</Text>
          <Text style={styles.sectionSub}>Consider donating or gifting these</Text>
          {data!.unworn_30_plus.map(item => (
            <View key={item.id} style={styles.unwornRow}>
              <Text style={styles.unwornIcon}>
                {item.category === 'shoes' ? '👟' : item.category === 'accessory' ? '💍' : item.category === 'bottom' ? '👖' : '👔'}
              </Text>
              <View style={styles.unwornInfo}>
                <Text style={styles.unwornName}>{item.name}</Text>
                <Text style={styles.unwornMeta}>{item.category} · {item.color || 'No color'}</Text>
              </View>
              <View style={styles.unwornBadge}>
                <Text style={styles.unwornBadgeText}>0 wears</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      <View style={styles.tipCard}>
        <Text style={styles.tipIcon}>🌱</Text>
        <Text style={styles.tipTitle}>Sustainability Tip</Text>
        <Text style={styles.tipText}>
          {data && data.score >= 70
            ? 'Great job! You\'re making the most of your wardrobe. Keep rotating your clothes!'
            : data && data.score >= 40
            ? 'Try wearing your less-used items this week. Mix and match to create new outfits!'
            : 'Consider a wardrobe audit. Donate items you haven\'t worn in 6 months.'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: '#1f2937', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#9ca3af', marginBottom: 28 },
  ring: {
    alignSelf: 'center', width: 150, height: 150, borderRadius: 75,
    borderWidth: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 32,
  },
  ringScore: { fontSize: 36, fontWeight: '900' },
  ringLabel: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  statCard: {
    flex: 1, backgroundColor: '#f9fafb', borderRadius: 14, padding: 16,
    alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb',
  },
  statValue: { fontSize: 26, fontWeight: '800', color: '#1f2937' },
  statLabel: { fontSize: 11, color: '#9ca3af', marginTop: 4, textAlign: 'center' },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#1f2937', marginBottom: 4 },
  sectionSub: { fontSize: 13, color: '#9ca3af', marginBottom: 14 },
  unwornRow: {
    flexDirection: 'row', alignItems: 'center', padding: 12,
    backgroundColor: '#fff9f9', borderRadius: 12, marginBottom: 8,
    borderWidth: 1, borderColor: '#fee2e2',
  },
  unwornIcon: { fontSize: 26, marginRight: 12 },
  unwornInfo: { flex: 1 },
  unwornName: { fontSize: 15, fontWeight: '600', color: '#1f2937' },
  unwornMeta: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  unwornBadge: { backgroundColor: '#fee2e2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  unwornBadgeText: { fontSize: 11, color: '#ef4444', fontWeight: '600' },
  tipCard: {
    backgroundColor: '#f0fdf4', borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: '#bbf7d0',
  },
  tipIcon: { fontSize: 32, marginBottom: 8 },
  tipTitle: { fontSize: 16, fontWeight: '700', color: '#065f46', marginBottom: 6 },
  tipText: { fontSize: 14, color: '#047857', lineHeight: 22 },
});
