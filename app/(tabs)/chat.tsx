import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Platform,
} from "react-native";
import { useState, useCallback } from "react";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { ChatMessage } from "@/components/chat/chat-message";
import { ChatInput } from "@/components/chat/chat-input";
import { useMemoStore, generateId } from "@/lib/memo-store";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { streamAIResponse } from "@/lib/ai-service";
import { ChatMessage as ChatMessageType } from "@/lib/types";

type ChatMode = "rag" | "vision";

export default function ChatScreen() {
  const colors = useColors();
  const { state, addChatSession, addMessageToSession } = useMemoStore();

  const [chatMode, setChatMode] = useState<ChatMode>("rag");
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (isGenerating) return;

      const userMessage: ChatMessageType = {
        id: generateId(),
        role: "user",
        content: text,
        timestamp: Date.now(),
      };

      // セッションがなければ作成
      let currentSessionId = sessionId;
      if (!currentSessionId) {
        currentSessionId = generateId();
        await addChatSession({
          id: currentSessionId,
          title: chatMode === "rag" ? "RAGチャット" : "画像チャット",
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          type: chatMode,
        });
        setSessionId(currentSessionId);
      }

      // ユーザーメッセージを追加
      setMessages((prev) => [...prev, userMessage]);
      await addMessageToSession(currentSessionId, userMessage);

      // AI応答を生成
      setIsGenerating(true);
      setStreamingContent("");

      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      try {
        const allMessages = [...messages, userMessage];
        let fullResponse = "";

        for await (const chunk of streamAIResponse(allMessages)) {
          fullResponse += chunk;
          setStreamingContent(fullResponse);
        }

        const assistantMessage: ChatMessageType = {
          id: generateId(),
          role: "assistant",
          content: fullResponse,
          timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, assistantMessage]);
        await addMessageToSession(currentSessionId, assistantMessage);
        setStreamingContent("");
      } catch (error) {
        console.error("Failed to generate response:", error);
      } finally {
        setIsGenerating(false);
      }
    },
    [sessionId, messages, isGenerating, chatMode, addChatSession, addMessageToSession]
  );

  const handleNewChat = () => {
    setMessages([]);
    setSessionId(null);
    setStreamingContent("");
  };

  const handleModeChange = (mode: ChatMode) => {
    if (mode !== chatMode) {
      setChatMode(mode);
      handleNewChat();
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.foreground }]}>
          AIチャット
        </Text>
        <Pressable
          onPress={handleNewChat}
          style={({ pressed }) => [
            styles.newChatButton,
            { backgroundColor: colors.surface },
            pressed && { opacity: 0.8 },
          ]}
        >
          <IconSymbol name="plus" size={20} color={colors.primary} />
          <Text style={[styles.newChatText, { color: colors.primary }]}>
            新規
          </Text>
        </Pressable>
      </View>

      <View style={[styles.modeSelector, { backgroundColor: colors.surface }]}>
        <Pressable
          onPress={() => handleModeChange("rag")}
          style={[
            styles.modeButton,
            chatMode === "rag" && { backgroundColor: colors.background },
          ]}
        >
          <IconSymbol
            name="magnifyingglass"
            size={18}
            color={chatMode === "rag" ? colors.primary : colors.muted}
          />
          <Text
            style={[
              styles.modeText,
              { color: chatMode === "rag" ? colors.primary : colors.muted },
            ]}
          >
            RAG検索
          </Text>
        </Pressable>
        <Pressable
          onPress={() => handleModeChange("vision")}
          style={[
            styles.modeButton,
            chatMode === "vision" && { backgroundColor: colors.background },
          ]}
        >
          <IconSymbol
            name="photo.fill"
            size={18}
            color={chatMode === "vision" ? colors.primary : colors.muted}
          />
          <Text
            style={[
              styles.modeText,
              { color: chatMode === "vision" ? colors.primary : colors.muted },
            ]}
          >
            画像理解
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChatMessage message={item} />}
        contentContainerStyle={styles.chatList}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={[styles.iconContainer, { backgroundColor: colors.surface }]}>
              <IconSymbol
                name={chatMode === "rag" ? "sparkles" : "photo.fill"}
                size={32}
                color={colors.primary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {chatMode === "rag" ? "RAG検索チャット" : "画像理解チャット"}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.muted }]}>
              {chatMode === "rag"
                ? "すべてのメモを横断して検索し、\n根拠付きで回答します"
                : "画像をアップロードして\n内容について質問できます"}
            </Text>
            <View style={styles.suggestionsContainer}>
              <Text style={[styles.suggestionsTitle, { color: colors.muted }]}>
                試してみる
              </Text>
              {(chatMode === "rag"
                ? [
                    "先週の会議の決定事項は？",
                    "プロジェクトの進捗を教えて",
                    "重要なタスクをまとめて",
                  ]
                : [
                    "この画像に何が写っている？",
                    "テキストを読み取って",
                    "グラフの内容を説明して",
                  ]
              ).map((suggestion, index) => (
                <Pressable
                  key={index}
                  onPress={() => handleSendMessage(suggestion)}
                  style={({ pressed }) => [
                    styles.suggestionButton,
                    { borderColor: colors.border },
                    pressed && { backgroundColor: colors.surface },
                  ]}
                >
                  <Text style={[styles.suggestionText, { color: colors.foreground }]}>
                    {suggestion}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListFooterComponent={
          streamingContent ? (
            <ChatMessage
              message={{
                id: "streaming",
                role: "assistant",
                content: streamingContent,
                timestamp: Date.now(),
              }}
            />
          ) : null
        }
      />

      <ChatInput
        onSend={handleSendMessage}
        placeholder={
          chatMode === "rag"
            ? "メモを検索して質問..."
            : "画像について質問..."
        }
        disabled={isGenerating}
        showImageButton={chatMode === "vision"}
        onAttachImage={() => {
          // 画像選択機能（将来実装）
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
  },
  newChatButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  newChatText: {
    fontSize: 14,
    fontWeight: "600",
  },
  modeSelector: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 4,
  },
  modeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  modeText: {
    fontSize: 14,
    fontWeight: "500",
  },
  chatList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  suggestionsContainer: {
    width: "100%",
    gap: 8,
  },
  suggestionsTitle: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 4,
  },
  suggestionButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 14,
  },
});
