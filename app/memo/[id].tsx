import {
  View,
  Text,
  Pressable,
  ScrollView,
  FlatList,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useState, useEffect, useCallback } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { ChatMessage } from "@/components/chat/chat-message";
import { ChatInput } from "@/components/chat/chat-input";
import { useMemoStore, generateId } from "@/lib/memo-store";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { streamAIResponse } from "@/lib/ai-service";
import { ChatMessage as ChatMessageType } from "@/lib/types";

type TabType = "transcript" | "summary" | "chat";

export default function MemoDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getMemoById, addChatSession, getChatSessionById, addMessageToSession } = useMemoStore();

  const memo = getMemoById(id || "");
  const [activeTab, setActiveTab] = useState<TabType>("transcript");
  const [chatSessionId, setChatSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");

  useEffect(() => {
    if (memo) {
      // 既存のチャットセッションを探すか、新規作成
      const existingSession = getChatSessionById(`memo-${memo.id}`);
      if (existingSession) {
        setChatSessionId(existingSession.id);
        setMessages(existingSession.messages);
      }
    }
  }, [memo, getChatSessionById]);

  const handleBack = () => {
    router.back();
  };

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (!memo || isGenerating) return;

      const userMessage: ChatMessageType = {
        id: generateId(),
        role: "user",
        content: text,
        timestamp: Date.now(),
        memoId: memo.id,
      };

      // セッションがなければ作成
      let sessionId = chatSessionId;
      if (!sessionId) {
        sessionId = `memo-${memo.id}`;
        await addChatSession({
          id: sessionId,
          title: memo.title,
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          type: "memo",
          memoId: memo.id,
        });
        setChatSessionId(sessionId);
      }

      // ユーザーメッセージを追加
      setMessages((prev) => [...prev, userMessage]);
      await addMessageToSession(sessionId, userMessage);

      // AI応答を生成
      setIsGenerating(true);
      setStreamingContent("");

      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      try {
        const allMessages = [...messages, userMessage];
        const context = memo.transcript || memo.summary || "";
        let fullResponse = "";

        for await (const chunk of streamAIResponse(allMessages, context)) {
          fullResponse += chunk;
          setStreamingContent(fullResponse);
        }

        const assistantMessage: ChatMessageType = {
          id: generateId(),
          role: "assistant",
          content: fullResponse,
          timestamp: Date.now(),
          memoId: memo.id,
        };

        setMessages((prev) => [...prev, assistantMessage]);
        await addMessageToSession(sessionId, assistantMessage);
        setStreamingContent("");
      } catch (error) {
        console.error("Failed to generate response:", error);
      } finally {
        setIsGenerating(false);
      }
    },
    [memo, chatSessionId, messages, isGenerating, addChatSession, addMessageToSession]
  );

  if (!memo) {
    return (
      <ScreenContainer className="items-center justify-center">
        <Text style={{ color: colors.muted }}>メモが見つかりません</Text>
      </ScreenContainer>
    );
  }

  const renderTab = (tab: TabType, label: string) => (
    <Pressable
      onPress={() => setActiveTab(tab)}
      style={[
        styles.tab,
        activeTab === tab && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
      ]}
    >
      <Text
        style={[
          styles.tabText,
          { color: activeTab === tab ? colors.primary : colors.muted },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  const renderContent = () => {
    switch (activeTab) {
      case "transcript":
        return (
          <ScrollView style={styles.contentScroll} contentContainerStyle={styles.contentContainer}>
            {memo.status === "processing" ? (
              <View style={styles.processingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.processingText, { color: colors.muted }]}>
                  文字起こし処理中...
                </Text>
              </View>
            ) : memo.transcript ? (
              <Text style={[styles.contentText, { color: colors.foreground }]}>
                {memo.transcript}
              </Text>
            ) : (
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                文字起こしがありません
              </Text>
            )}
          </ScrollView>
        );

      case "summary":
        return (
          <ScrollView style={styles.contentScroll} contentContainerStyle={styles.contentContainer}>
            {memo.summary ? (
              <Text style={[styles.contentText, { color: colors.foreground }]}>
                {memo.summary}
              </Text>
            ) : (
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                要約がありません
              </Text>
            )}
          </ScrollView>
        );

      case "chat":
        return (
          <View style={styles.chatContainer}>
            <FlatList
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <ChatMessage message={item} />}
              contentContainerStyle={styles.chatList}
              ListEmptyComponent={
                <View style={styles.chatEmptyContainer}>
                  <IconSymbol name="sparkles" size={48} color={colors.muted} />
                  <Text style={[styles.chatEmptyText, { color: colors.muted }]}>
                    このメモについて質問してみましょう
                  </Text>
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
              placeholder="このメモについて質問..."
              disabled={isGenerating}
            />
          </View>
        );
    }
  };

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
        >
          <IconSymbol name="arrow.left" size={24} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
            {memo.title}
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.muted }]}>
            {formatDuration(memo.duration)} • {formatDate(memo.createdAt)}
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.menuButton, pressed && { opacity: 0.6 }]}
        >
          <IconSymbol name="square.and.arrow.up" size={22} color={colors.foreground} />
        </Pressable>
      </View>

      <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
        {renderTab("transcript", "文字起こし")}
        {renderTab("summary", "要約")}
        {renderTab("chat", "チャット")}
      </View>

      {renderContent()}
    </ScreenContainer>
  );
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  menuButton: {
    padding: 4,
  },
  tabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "500",
  },
  contentScroll: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  contentText: {
    fontSize: 15,
    lineHeight: 24,
  },
  emptyText: {
    fontSize: 15,
    textAlign: "center",
    marginTop: 32,
  },
  processingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    gap: 16,
  },
  processingText: {
    fontSize: 15,
  },
  chatContainer: {
    flex: 1,
  },
  chatList: {
    flexGrow: 1,
  },
  chatEmptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 64,
    gap: 12,
  },
  chatEmptyText: {
    fontSize: 15,
    textAlign: "center",
  },
});
