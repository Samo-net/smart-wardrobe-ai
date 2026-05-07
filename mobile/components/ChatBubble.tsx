import { View, Text, StyleSheet } from 'react-native';

interface Props {
  role: 'user' | 'assistant';
  message: string;
}

export default function ChatBubble({ role, message }: Props) {
  const isUser = role === 'user';
  return (
    <View style={[styles.row, isUser && styles.rowUser]}>
      {!isUser && <Text style={styles.avatar}>👗</Text>}
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
        <Text style={[styles.text, isUser && styles.textUser]}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', marginVertical: 4,
    paddingHorizontal: 16, alignItems: 'flex-end',
  },
  rowUser: { flexDirection: 'row-reverse' },
  avatar: { fontSize: 22, marginHorizontal: 6 },
  bubble: { maxWidth: '75%', borderRadius: 18, padding: 12 },
  bubbleUser: { backgroundColor: '#6366f1', borderBottomRightRadius: 4 },
  bubbleAssistant: { backgroundColor: '#f3f4f6', borderBottomLeftRadius: 4 },
  text: { fontSize: 15, color: '#1f2937', lineHeight: 22 },
  textUser: { color: '#fff' },
});
