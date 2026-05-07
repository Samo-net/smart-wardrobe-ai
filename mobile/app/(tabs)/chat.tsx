import { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, KeyboardAvoidingView, Platform, ActivityIndicator,
  Alert,
} from 'react-native';
import { chatApi } from '../../services/api';
import { ChatMessage } from '../../types';
import ChatBubble from '../../components/ChatBubble';

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const listRef = useRef<FlatList>(null);

  const loadHistory = useCallback(async () => {
    try {
      const history = await chatApi.getHistory();
      setMessages(history);
    } catch { /* start fresh */ }
    finally { setLoadingHistory(false); }
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  async function handleSend() {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', message: text, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setSending(true);
    try {
      const reply = await chatApi.sendMessage(text);
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', message: reply.reply, created_at: new Date().toISOString() }]);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSending(false);
    }
  }

  if (loadingHistory) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <View style={styles.header}>
        <Text style={styles.avatar}>👗</Text>
        <View>
          <Text style={styles.headerTitle}>StyleAI</Text>
          <Text style={styles.headerSub}>Your fashion assistant</Text>
        </View>
      </View>

      {messages.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>💬</Text>
          <Text style={styles.emptyText}>Ask me anything about fashion!</Text>
          <Text style={styles.emptyHint}>e.g. "What should I wear to a job interview?"</Text>
        </View>
      )}

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => m.id}
        renderItem={({ item }) => <ChatBubble role={item.role} message={item.message} />}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
      />

      {sending && (
        <View style={styles.typingRow}>
          <Text style={styles.typingAvatar}>👗</Text>
          <View style={styles.typingBubble}>
            <ActivityIndicator size="small" color="#6366f1" />
          </View>
        </View>
      )}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Ask about fashion..."
          value={input}
          onChangeText={setInput}
          onSubmitEditing={handleSend}
          returnKeyType="send"
          multiline
          maxLength={500}
        />
        <TouchableOpacity style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]} onPress={handleSend} disabled={!input.trim() || sending}>
          <Text style={styles.sendBtnText}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 60,
    borderBottomWidth: 1, borderBottomColor: '#f3f4f6',
  },
  avatar: { fontSize: 32, marginRight: 12 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1f2937' },
  headerSub: { fontSize: 12, color: '#9ca3af' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: { fontSize: 56, marginBottom: 12 },
  emptyText: { fontSize: 17, fontWeight: '600', color: '#374151', textAlign: 'center', marginBottom: 8 },
  emptyHint: { fontSize: 13, color: '#9ca3af', textAlign: 'center', fontStyle: 'italic' },
  messageList: { paddingVertical: 12, flexGrow: 1 },
  typingRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 4, alignItems: 'flex-end' },
  typingAvatar: { fontSize: 22, marginRight: 6 },
  typingBubble: { backgroundColor: '#f3f4f6', borderRadius: 18, padding: 12, borderBottomLeftRadius: 4 },
  inputRow: {
    flexDirection: 'row', padding: 12, borderTopWidth: 1, borderTopColor: '#f3f4f6',
    alignItems: 'flex-end', gap: 8,
  },
  input: {
    flex: 1, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 22,
    paddingHorizontal: 16, paddingVertical: 10, fontSize: 15,
    maxHeight: 120, backgroundColor: '#f9fafb',
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#6366f1',
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#e5e7eb' },
  sendBtnText: { color: '#fff', fontSize: 20, fontWeight: '700' },
});
