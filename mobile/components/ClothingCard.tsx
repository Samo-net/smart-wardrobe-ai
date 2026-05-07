import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { ClothingItem } from '../types';

interface Props {
  item: ClothingItem;
  onPress: () => void;
}

const CATEGORY_EMOJI: Record<string, string> = {
  top: '👕', bottom: '👖', shoes: '👟', accessory: '💍',
};

export default function ClothingCard({ item, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.image} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.emoji}>{CATEGORY_EMOJI[item.category] ?? '👔'}</Text>
        </View>
      )}
      <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
      <Text style={styles.sub}>{item.color} · {item.occasion}</Text>
      <Text style={styles.wears}>Worn {item.wear_count}×</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1, margin: 6, backgroundColor: '#f9fafb',
    borderRadius: 12, overflow: 'hidden',
  },
  image: { width: '100%', height: 120 },
  placeholder: {
    width: '100%', height: 120, backgroundColor: '#ede9fe',
    alignItems: 'center', justifyContent: 'center',
  },
  emoji: { fontSize: 40 },
  name: { fontWeight: '600', fontSize: 13, paddingHorizontal: 8, paddingTop: 6 },
  sub: { fontSize: 11, color: '#9ca3af', paddingHorizontal: 8 },
  wears: { fontSize: 10, color: '#a78bfa', paddingHorizontal: 8, paddingBottom: 8 },
});
