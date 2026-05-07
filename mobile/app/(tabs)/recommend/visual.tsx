import { View, Text, Image, StyleSheet, TouchableOpacity, ScrollView, Share } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

export default function VisualScreen() {
  const { imageUrl } = useLocalSearchParams<{ imageUrl: string }>();

  async function handleShare() {
    try {
      await Share.share({ message: 'Check out my AI-generated outfit! 👗✨', url: imageUrl });
    } catch { /* ignore */ }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Outfit Visual</Text>
        <View style={{ width: 60 }} />
      </View>

      <Text style={styles.subtitle}>AI-Generated Look</Text>

      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderIcon}>🎨</Text>
          <Text style={styles.placeholderText}>No image available</Text>
        </View>
      )}

      <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
        <Text style={styles.shareBtnText}>Share Look ↗</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.newBtn} onPress={() => router.back()}>
        <Text style={styles.newBtnText}>Try Another Outfit</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8, paddingTop: 40,
  },
  back: { color: '#6366f1', fontSize: 16, width: 60 },
  title: { fontSize: 20, fontWeight: '800', color: '#1f2937' },
  subtitle: { textAlign: 'center', color: '#9ca3af', fontSize: 14, marginBottom: 20 },
  image: {
    width: '100%', height: 420, borderRadius: 20,
    backgroundColor: '#f3f4f6', marginBottom: 24,
  },
  placeholder: {
    height: 420, backgroundColor: '#f3f4f6', borderRadius: 20,
    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
  },
  placeholderIcon: { fontSize: 60 },
  placeholderText: { color: '#9ca3af', marginTop: 12, fontSize: 15 },
  shareBtn: {
    backgroundColor: '#6366f1', borderRadius: 14, padding: 16,
    alignItems: 'center', marginBottom: 12,
  },
  shareBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  newBtn: {
    borderWidth: 2, borderColor: '#6366f1', borderRadius: 14, padding: 14,
    alignItems: 'center',
  },
  newBtnText: { color: '#6366f1', fontWeight: '700', fontSize: 15 },
});
