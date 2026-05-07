import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, Alert, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { wardrobeApi } from '../../../services/api';
import { ClothingItem } from '../../../types';
import ClothingCard from '../../../components/ClothingCard';

const CATEGORIES = ['All', 'top', 'bottom', 'shoes', 'accessory'] as const;

export default function WardrobeHome() {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [filter, setFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await wardrobeApi.getAll();
      setItems(data);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === 'All' ? items : items.filter(i => i.category === filter);

  async function handleMarkWorn(item: ClothingItem) {
    try {
      await wardrobeApi.markWorn(item.id);
      setItems(prev => prev.map(i =>
        i.id === item.id
          ? { ...i, wear_count: i.wear_count + 1, last_worn_at: new Date().toISOString() }
          : i
      ));
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Wardrobe</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/(tabs)/wardrobe/add-item')}
        >
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={[...CATEGORIES]}
        keyExtractor={i => i}
        style={styles.filterList}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.pill, filter === item && styles.pillActive]}
            onPress={() => setFilter(item)}
          >
            <Text style={[styles.pillText, filter === item && styles.pillTextActive]}>
              {item === 'All' ? 'All' : item.charAt(0).toUpperCase() + item.slice(1) + 's'}
            </Text>
          </TouchableOpacity>
        )}
      />

      {filtered.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>👗</Text>
          <Text style={styles.emptyText}>No items yet. Tap + Add to start!</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={i => i.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(); }}
            />
          }
          renderItem={({ item }) => (
            <ClothingCard item={item} onPress={() => handleMarkWorn(item)} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 20, paddingTop: 60,
  },
  title: { fontSize: 26, fontWeight: '800', color: '#1f2937' },
  addBtn: { backgroundColor: '#6366f1', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  addBtnText: { color: '#fff', fontWeight: '700' },
  filterList: { maxHeight: 44, marginBottom: 8 },
  pill: {
    paddingHorizontal: 14, paddingVertical: 6,
    backgroundColor: '#f3f4f6', borderRadius: 20, marginRight: 8,
  },
  pillActive: { backgroundColor: '#6366f1' },
  pillText: { fontSize: 13, color: '#6b7280' },
  pillTextActive: { color: '#fff', fontWeight: '600' },
  grid: { paddingHorizontal: 10, paddingBottom: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyIcon: { fontSize: 60, marginBottom: 12 },
  emptyText: { color: '#9ca3af', fontSize: 16 },
});
