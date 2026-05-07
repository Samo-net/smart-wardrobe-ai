import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, Image,
} from 'react-native';
import { router } from 'expo-router';
import { recommendApi } from '../../../services/api';
import { Outfit } from '../../../types';
import LoadingOverlay from '../../../components/LoadingOverlay';

const OCCASIONS = ['casual', 'formal', 'sport', 'date'] as const;
type Occasion = typeof OCCASIONS[number];

export default function RecommendScreen() {
  const [occasion, setOccasion] = useState<Occasion>('casual');
  const [custom, setCustom] = useState('');
  const [loading, setLoading] = useState(false);
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [generating, setGenerating] = useState(false);

  async function handleRecommend() {
    setLoading(true);
    setOutfit(null);
    try {
      const result = await recommendApi.recommend(custom.trim() || occasion);
      setOutfit(result);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate() {
    if (!outfit) return;
    setGenerating(true);
    try {
      const items = [outfit.top, outfit.bottom, outfit.shoes].filter(Boolean) as any[];
      const result = await recommendApi.generateOutfit(custom.trim() || occasion, items);
      router.push({ pathname: '/(tabs)/recommend/visual', params: { imageUrl: result.image_url } });
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <>
      <LoadingOverlay visible={loading} message="Finding your outfit..." />
      <LoadingOverlay visible={generating} message="Generating visual..." />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Outfit Recommender</Text>
        <Text style={styles.subtitle}>Pick an occasion or describe your vibe</Text>

        <View style={styles.pills}>
          {OCCASIONS.map(o => (
            <TouchableOpacity
              key={o}
              style={[styles.pill, occasion === o && !custom && styles.pillActive]}
              onPress={() => { setOccasion(o); setCustom(''); }}
            >
              <Text style={[styles.pillText, occasion === o && !custom && styles.pillTextActive]}>
                {o.charAt(0).toUpperCase() + o.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Or describe: e.g. 'beach wedding'"
          value={custom}
          onChangeText={setCustom}
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleRecommend}>
          <Text style={styles.primaryBtnText}>✨ Get Recommendation</Text>
        </TouchableOpacity>

        {outfit && (
          <View style={styles.outfitCard}>
            <Text style={styles.outfitTitle}>Your Outfit</Text>
            {([['Top', outfit.top], ['Bottom', outfit.bottom], ['Shoes', outfit.shoes]] as const).map(([label, item]) =>
              item ? (
                <View key={label} style={styles.itemRow}>
                  {item.image_url
                    ? <Image source={{ uri: item.image_url }} style={styles.itemImg} />
                    : <View style={styles.itemImgPlaceholder}><Text style={{ fontSize: 24 }}>👗</Text></View>}
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemLabel}>{label}</Text>
                    <Text style={styles.itemName}>{item.name}</Text>
                    {item.color ? <Text style={styles.itemColor}>{item.color}</Text> : null}
                  </View>
                </View>
              ) : null
            )}

            <TouchableOpacity style={styles.visualBtn} onPress={handleGenerate}>
              <Text style={styles.visualBtnText}>🎨 Generate Visual</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800', color: '#1f2937', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#9ca3af', marginBottom: 20 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  pill: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#f3f4f6', borderRadius: 20 },
  pillActive: { backgroundColor: '#6366f1' },
  pillText: { fontSize: 14, color: '#6b7280' },
  pillTextActive: { color: '#fff', fontWeight: '600' },
  input: {
    borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12,
    padding: 14, fontSize: 16, marginBottom: 16, backgroundColor: '#f9fafb',
  },
  primaryBtn: { backgroundColor: '#6366f1', borderRadius: 14, padding: 16, alignItems: 'center', marginBottom: 24 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  outfitCard: {
    backgroundColor: '#f9fafb', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  outfitTitle: { fontSize: 18, fontWeight: '700', color: '#1f2937', marginBottom: 16 },
  itemRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  itemImg: { width: 56, height: 56, borderRadius: 10, marginRight: 12 },
  itemImgPlaceholder: {
    width: 56, height: 56, borderRadius: 10, marginRight: 12,
    backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center',
  },
  itemInfo: { flex: 1 },
  itemLabel: { fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', fontWeight: '600' },
  itemName: { fontSize: 15, fontWeight: '600', color: '#1f2937', marginTop: 2 },
  itemColor: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  visualBtn: {
    backgroundColor: '#fff', borderWidth: 2, borderColor: '#6366f1',
    borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 8,
  },
  visualBtnText: { color: '#6366f1', fontWeight: '700', fontSize: 15 },
});
