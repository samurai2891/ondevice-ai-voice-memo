import { View, Text, StyleSheet } from "react-native";
import { ChatMessage as ChatMessageType } from "@/lib/types";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const colors = useColors();
  const isUser = message.role === "user";

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isUser ? colors.surface : colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.content}>
        {!isUser && (
          <View
            style={[
              styles.avatar,
              { backgroundColor: colors.primary },
            ]}
          >
            <IconSymbol name="sparkles" size={16} color="#FFFFFF" />
          </View>
        )}
        <View style={[styles.messageContent, isUser && styles.userMessageContent]}>
          <Text
            style={[
              styles.messageText,
              { color: colors.foreground },
            ]}
          >
            {message.content}
          </Text>
          <Text
            style={[
              styles.timestamp,
              { color: colors.muted },
            ]}
          >
            {formatTime(message.timestamp)}
          </Text>
        </View>
        {isUser && (
          <View
            style={[
              styles.avatar,
              { backgroundColor: colors.muted },
            ]}
          >
            <Text style={styles.avatarText}>U</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  content: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    maxWidth: 768,
    alignSelf: "center",
    width: "100%",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  messageContent: {
    flex: 1,
    gap: 4,
  },
  userMessageContent: {
    alignItems: "flex-end",
  },
  messageText: {
    fontSize: 15,
    lineHeight: 24,
  },
  timestamp: {
    fontSize: 11,
    marginTop: 4,
  },
});
