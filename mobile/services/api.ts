import { supabase } from './supabase';
import { ClothingItem, Outfit, ChatMessage, SustainabilityData } from '../types';

const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

async function apiCall<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error ?? `HTTP ${response.status}`);
  }
  return response.json();
}

export const wardrobeApi = {
  getAll: () => apiCall<ClothingItem[]>('/wardrobe'),

  addItem: (data: Partial<ClothingItem>) =>
    apiCall<ClothingItem>('/wardrobe', { method: 'POST', body: JSON.stringify(data) }),

  markWorn: (id: string) =>
    apiCall<ClothingItem>(`/wardrobe/${id}/wear`, { method: 'PATCH' }),

  deleteItem: (id: string) =>
    apiCall<{ deleted: string }>(`/wardrobe/${id}`, { method: 'DELETE' }),

  uploadImage: async (uri: string): Promise<string> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');
    const formData = new FormData();
    formData.append('file', { uri, name: 'photo.jpg', type: 'image/jpeg' } as any);
    const response = await fetch(`${BASE_URL}/wardrobe/upload-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: formData,
    });
    if (!response.ok) throw new Error('Image upload failed');
    const json = await response.json();
    return json.url;
  },
};

export const recommendApi = {
  recommend: (occasion: string) =>
    apiCall<Outfit>('/recommend', { method: 'POST', body: JSON.stringify({ occasion }) }),

  generateOutfit: (occasion: string, items: ClothingItem[]) =>
    apiCall<{ image_url: string }>('/generate-outfit', {
      method: 'POST',
      body: JSON.stringify({ occasion, items }),
    }),
};

export const chatApi = {
  sendMessage: (message: string) =>
    apiCall<{ reply: string }>('/chat', { method: 'POST', body: JSON.stringify({ message }) }),

  getHistory: () => apiCall<ChatMessage[]>('/chat/history'),
};

export const sustainabilityApi = {
  getData: () => apiCall<SustainabilityData>('/sustainability'),
};
