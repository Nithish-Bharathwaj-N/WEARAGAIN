import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { StylistMessage, ClothingItem } from '../../types/database';
import { colors, typography } from '../../theme/colors';

interface ChatMessageProps {
  message: StylistMessage;
  clothingItems?: ClothingItem[];
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.sender === 'user';

  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.stylistContainer]}>
      {!isUser ? (
        <View style={styles.avatar}>
          <Sparkles size={14} color={colors.white} />
        </View>
      ) : null}

      <View style={[styles.bubble, isUser ? styles.userBubble : styles.stylistBubble]}>
        {!isUser ? <Text style={styles.stylistName}>WearAgain Stylist</Text> : null}
        <Text style={[styles.content, isUser ? styles.userContent : styles.stylistContent]}>
          {message.content}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginBottom: 16,
    paddingHorizontal: 16,
    alignItems: 'flex-end',
  },
  userContainer: {
    justifyContent: 'flex-end',
  },
  stylistContainer: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.forestGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 4,
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  userBubble: {
    backgroundColor: colors.forestGreen,
    borderBottomRightRadius: 4,
  },
  stylistBubble: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderBottomLeftRadius: 4,
  },
  stylistName: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.5,
    color: colors.forestGreen,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  content: {
    fontSize: typography.sizes.base,
    lineHeight: 22,
  },
  userContent: {
    color: colors.white,
  },
  stylistContent: {
    color: colors.text,
  },
});
