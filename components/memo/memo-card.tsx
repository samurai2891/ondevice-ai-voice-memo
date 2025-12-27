import { View, Text, Pressable, StyleSheet } from "react-native";
import { VoiceMemo } from "@/lib/types";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";

interface MemoCardProps {
  memo: VoiceMemo;
  onPress: () => void;
}

export function MemoCard({ memo, onPress }: MemoCardProps) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          {memo.isPinned && (
            <IconSymbol name="checkmark" size={16} color={colors.primary} />
          )}
          <Text
            style={[styles.title, { color: colors.foreground }]}
            numberOfLines={1}
          >
            {memo.title || "無題のメモ"}
          </Text>
        </View>
        <View style={styles.statusContainer}>
          {memo.status === "processing" && (
            <View style={[styles.statusBadge, { backgroundColor: colors.warning }]}>
              <Text style={styles.statusText}>処理中</Text>
            </View>
          )}
          {memo.status === "recording" && (
            <View style={[styles.statusBadge, { backgroundColor: colors.error }]}>
              <Text style={styles.statusText}>録音中</Text>
            </View>
          )}
        </View>
      </View>

      {memo.transcript && (
        <Text
          style={[styles.transcript, { color: colors.muted }]}
          numberOfLines={2}
        >
          {memo.transcript}
        </Text>
      )}

      <View style={styles.footer}>
        <View style={styles.metaRow}>
          <IconSymbol name="waveform" size={14} color={colors.muted} />
          <Text style={[styles.metaText, { color: colors.muted }]}>
            {formatDuration(memo.duration)}
          </Text>
        </View>
        <Text style={[styles.dateText, { color: colors.muted }]}>
          {formatDate(memo.createdAt)}
        </Text>
      </View>

      {memo.tags.length > 0 && (
        <View style={styles.tagsRow}>
          {memo.tags.slice(0, 3).map((tag, index) => (
            <View
              key={index}
              style={[styles.tag, { backgroundColor: colors.border }]}
            >
              <Text style={[styles.tagText, { color: colors.muted }]}>
                {tag}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString("ja-JP", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } else if (diffDays === 1) {
    return "昨日";
  } else if (diffDays < 7) {
    return `${diffDays}日前`;
  } else {
    return date.toLocaleDateString("ja-JP", {
      month: "short",
      day: "numeric",
    });
  }
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  statusContainer: {
    flexDirection: "row",
    gap: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 11,
    color: "#FFFFFF",
    fontWeight: "500",
  },
  transcript: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 13,
  },
  dateText: {
    fontSize: 13,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 12,
  },
});
