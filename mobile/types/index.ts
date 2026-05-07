export interface ClothingItem {
  id: string;
  user_id: string;
  name: string;
  category: 'top' | 'bottom' | 'shoes' | 'accessory';
  color: string;
  occasion: 'casual' | 'formal' | 'sport' | 'date';
  image_url: string | null;
  wear_count: number;
  last_worn_at: string | null;
  created_at: string;
}

export interface Outfit {
  top?: ClothingItem;
  bottom?: ClothingItem;
  shoes?: ClothingItem;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  message: string;
  created_at: string;
}

export interface UnwornItem {
  id: string;
  name: string;
  category: string;
  color?: string;
  last_worn_at: string | null;
  wear_count: number;
}

export interface SustainabilityData {
  score: number;
  total_items: number;
  worn_last_30_days: number;
  unworn_30_plus: UnwornItem[];
}
