import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { wardrobeApi } from '../../../services/api';
import LoadingOverlay from '../../../components/LoadingOverlay';

const CATEGORIES = ['top', 'bottom', 'shoes', 'accessory'] as const;
const OCCASIONS = ['casual', 'formal', 'sport', 'date'] as const;

type Category = typeof CATEGORIES[number];
type Occasion = typeof OCCASIONS[number];

export default function AddItem() {
  const [name, setName] = useState('');
  const [color, setColor] = useState('');
  const [category, setCategory] = useState<Category>('top');
  const [occasion, setOccasion] = useState<Occasion>('casual');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photo library.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  }

  async function handleSave() {
    if (!name.trim()) { Alert.alert('Error', 'Please enter a name.'); return; }
    setSaving(true);
    try {
      let imageUrl: string | undefined;
      if (imageUri) {
        imageUrl = await wardrobeApi.uploadImage(imageUri);
      }
      await wardrobeApi.addItem({ name: name.trim(), color: color.trim(), category, occasion, image_url: imageUrl });
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <LoadingOverlay visible={saving} message="Saving item..." />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Add Item</Text>
          <View style={{ width: 60 }} />
        </View>

        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {imageUri
            ? <Image source={{ uri: imageUri }} style={styles.preview} />
            : (
              <View style={styles.imagePlaceholder}>
                <Text style={styles.imagePlaceholderIcon}>📷</Text>
                <Text style={styles.imagePlaceholderText}>Tap to add photo</Text>
              </View>
            )}
        </TouchableOpacity>

        <Text style={styles.label}>Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Blue Oxford Shirt"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Color</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Navy Blue"
          value={color}
          onChangeText={setColor}
        />

        <Text style={styles.label}>Category</Text>
        <View style={styles.pills}>
          {CATEGORIES.map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.pill, category === c && styles.pillActive]}
              onPress={() => setCategory(c)}
            >
              <Text style={[styles.pillText, category === c && styles.pillTextActive]}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Occasion</Text>
        <View style={styles.pills}>
          {OCCASIONS.map(o => (
            <TouchableOpacity
              key={o}
              style={[styles.pill, occasion === o && styles.pillActive]}
              onPress={() => setOccasion(o)}
            >
              <Text style={[styles.pillText, occasion === o && styles.pillTextActive]}>
                {o.charAt(0).toUpperCase() + o.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save Item</Text>
        </TouchableOpacity>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 24, paddingTop: 40,
  },
  back: { color: '#6366f1', fontSize: 16, width: 60 },
  title: { fontSize: 20, fontWeight: '800', color: '#1f2937' },
  imagePicker: {
    alignSelf: 'center', marginBottom: 24,
    borderRadius: 16, overflow: 'hidden',
    width: 180, height: 180,
    borderWidth: 2, borderColor: '#e5e7eb', borderStyle: 'dashed',
  },
  preview: { width: 180, height: 180 },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f9fafb' },
  imagePlaceholderIcon: { fontSize: 40 },
  imagePlaceholderText: { color: '#9ca3af', marginTop: 8, fontSize: 13 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8, marginTop: 4 },
  input: {
    borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12,
    padding: 14, fontSize: 16, marginBottom: 16, backgroundColor: '#f9fafb',
  },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  pill: {
    paddingHorizontal: 16, paddingVertical: 8,
    backgroundColor: '#f3f4f6', borderRadius: 20,
  },
  pillActive: { backgroundColor: '#6366f1' },
  pillText: { fontSize: 14, color: '#6b7280' },
  pillTextActive: { color: '#fff', fontWeight: '600' },
  saveBtn: {
    backgroundColor: '#6366f1', borderRadius: 14, padding: 16,
    alignItems: 'center', marginTop: 24,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
