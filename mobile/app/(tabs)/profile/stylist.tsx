import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Send, Sparkles } from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { useAuthStore } from '../../../src/store/authStore';
import { supabase } from '../../../src/lib/supabase';
import { fetchWeatherData } from '../../../src/lib/weather';
import { queryAIStylist } from '../../../src/lib/ai-provider';
import { StylistMessage, WeatherData } from '../../../src/types/database';
import { colors, typography } from '../../../src/theme/colors';
import { ChatMessage } from '../../../src/components/stylist/ChatMessage';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

const SUGGESTED_PROMPTS = [
  'What should I wear to college today?',
  'Pair my Terracotta Oxford Shirt',
  'Smart formal look for presentation',
  'Streetwear outfit with my Grey Plaid Overshirt',
];

const buildWelcomeMsg = (isSignedIn: boolean): StylistMessage => ({
  id: 'msg-welcome',
  conversation_id: 'conv-1',
  user_id: 'system',
  sender: 'assistant',
  content: isSignedIn
    ? 'What are you dressing for? I can suggest pieces from your wardrobe and remember our conversation.'
    : 'What are you dressing for? I can suggest pieces from your wardrobe. This chat lasts for this session.',
  created_at: new Date().toISOString(),
});

export default function StylistChatScreen() {
  const { user, preferences } = useAuthStore();
  const { items, outfitRatings } = useWardrobeStore();

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [messages, setMessages] = useState<StylistMessage[]>([buildWelcomeMsg(Boolean(user?.id))]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const scrollViewRef = useRef<any>(null);

  // Load weather
  useEffect(() => {
    let active = true;
    setWeather(null);
    fetchWeatherData(
      preferences?.latitude ?? undefined,
      preferences?.longitude ?? undefined,
      preferences?.location_name || 'Salem, Tamil Nadu'
    ).then(w => { if (active) setWeather(w); });
    return () => { active = false; };
  }, [preferences]);

  const ensureConversation = async (userId: string): Promise<string | null> => {
    const { data: conv } = await supabase
      .from('stylist_conversations')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (conv?.id) return conv.id;

    const { data: newConv } = await supabase
      .from('stylist_conversations')
      .insert({ user_id: userId, context_summary: 'Style assistant chat' })
      .select('id')
      .single();

    return newConv?.id ?? null;
  };

  // Load or create conversation for authenticated users
  useEffect(() => {
    if (!user?.id) {
      setConversationId(null);
      setMessages([buildWelcomeMsg(false)]);
      return;
    }

    const loadHistory = async () => {
      try {
        const convId = await ensureConversation(user.id);
        if (convId) {
          setConversationId(convId);

          // Load last 30 messages
          const { data: msgs } = await supabase
            .from('stylist_messages')
            .select('*')
            .eq('conversation_id', convId)
            .order('created_at', { ascending: true })
            .limit(30);

          if (msgs && msgs.length > 0) {
            setMessages([buildWelcomeMsg(true), ...(msgs as StylistMessage[])]);
          } else {
            setMessages([buildWelcomeMsg(true)]);
          }
        }
      } catch (e) {
        console.warn('Failed to load stylist chat history:', e);
      }
    };

    loadHistory();
  }, [user?.id]);

  const persistMessages = async (convId: string, userMsg: StylistMessage, assistantMsg: StylistMessage) => {
    try {
      await supabase.from('stylist_messages').insert([
        {
          conversation_id: convId,
          user_id: user!.id,
          sender: 'user',
          content: userMsg.content,
        },
        {
          conversation_id: convId,
          user_id: user!.id,
          sender: 'assistant',
          content: assistantMsg.content,
          suggested_item_ids: assistantMsg.suggested_item_ids,
        },
      ]);
    } catch (e) {
      console.warn('Failed to persist stylist messages:', e);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text) return;

    const userMsg: StylistMessage = {
      id: `user-${Date.now()}`,
      conversation_id: conversationId || 'conv-1',
      user_id: user?.id || 'current',
      sender: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      const response = await queryAIStylist(text, {
        wardrobe: items, ratings: outfitRatings,
        lastLookIds: [...messages].reverse().find(m => m.sender === 'assistant' && m.suggested_item_ids?.length)?.suggested_item_ids,
        weather: weather?.weather_description === 'Forecast unavailable' ? undefined : weather ?? undefined,
        preferences,
      });

      const assistantMsg: StylistMessage = {
        id: `assistant-${Date.now()}`,
        conversation_id: conversationId || 'conv-1',
        user_id: 'assistant',
        sender: 'assistant',
        content: response.reply,
        suggested_item_ids: response.suggestedOutfitItemIds,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Persist to Supabase for authenticated users (resolving conversationId if still loading)
      if (user?.id) {
        const activeConvId = conversationId || (await ensureConversation(user.id));
        if (activeConvId) {
          if (!conversationId) setConversationId(activeConvId);
          persistMessages(activeConvId, userMsg, assistantMsg);
        }
      }
    } catch (e) {
      console.warn('Stylist chat error:', e);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <BotanicalBackdrop />
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesScroll}
        contentContainerStyle={styles.messagesContent}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} clothingItems={items} />
        ))}

        {isTyping ? (
          <View style={styles.typingIndicator}>
            <Sparkles size={14} color={colors.forestGreen} />
            <Text style={styles.typingText}>Stylist analyzing your wardrobe...</Text>
            <ActivityIndicator size="small" color={colors.forestGreen} />
          </View>
        ) : null}
      </ScrollView>

      {/* Suggested Prompts */}
      <View style={styles.promptStrip}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
          {SUGGESTED_PROMPTS.map((prompt, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => handleSend(prompt)}
              style={styles.promptPill}
            >
              <Text style={styles.promptText}>{prompt}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Input Field */}
      <View style={styles.inputBar}>
        <TextInput
          placeholder="Ask stylist for outfit formulas..."
          placeholderTextColor={colors.mutedGrey}
          value={inputText}
          onChangeText={setInputText}
          style={styles.input}
          returnKeyType="send"
          onSubmitEditing={() => handleSend()}
        />
        <TouchableOpacity
          onPress={() => handleSend()}
          disabled={!inputText.trim() || isTyping}
          style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
        >
          <Send size={18} color={colors.white} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.warmIvory,
  },
  messagesScroll: {
    flex: 1,
  },
  messagesContent: {
    paddingVertical: 16,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  typingText: {
    fontSize: typography.sizes.xs,
    color: colors.forestGreen,
    fontStyle: 'italic',
  },
  promptStrip: {
    paddingVertical: 8,
    backgroundColor: colors.warmIvory,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  promptPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  promptText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  input: {
    flex: 1,
    backgroundColor: colors.cardSecondary,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: typography.sizes.sm,
    color: colors.text,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.forestGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
