import { FlatList, Text, View, TextInput, Pressable, StyleSheet } from "react-native";
import { useState, useMemo } from "react";
import { useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { MemoCard } from "@/components/memo/memo-card";
import { RecordingButton } from "@/components/recording/recording-button";
import { useMemoStore } from "@/lib/memo-store";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { VoiceMemo } from "@/lib/types";

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state } = useMemoStore();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredMemos = useMemo(() => {
    if (!searchQuery.trim()) {
      return state.memos;
    }
    const query = searchQuery.toLowerCase();
    return state.memos.filter(
      (memo) =>
        memo.title.toLowerCase().includes(query) ||
        memo.transcript?.toLowerCase().includes(query) ||
        memo.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  }, [state.memos, searchQuery]);

  const handleMemoPress = (memo: VoiceMemo) => {
    router.push(`/memo/${memo.id}`);
  };

  const handleRecordPress = () => {
    router.push("/recording");
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <IconSymbol name="mic.fill" size={64} color={colors.muted} />
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
        メモがありません
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.muted }]}>
        下のボタンをタップして{"\n"}最初の音声メモを録音しましょう
      </Text>
    </View>
  );

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.foreground }]}>
          ボイスメモ
        </Text>
      </View>

      <View
        style={[
          styles.searchContainer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <IconSymbol name="magnifyingglass" size={20} color={colors.muted} />
        <TextInput
          style={[styles.searchInput, { color: colors.foreground }]}
          placeholder="メモを検索..."
          placeholderTextColor={colors.muted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery("")}>
            <IconSymbol name="xmark" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>

      <FlatList
        data={filteredMemos}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MemoCard memo={item} onPress={() => handleMemoPress(item)} />
        )}
        contentContainerStyle={[
          styles.listContent,
          filteredMemos.length === 0 && styles.emptyList,
        ]}
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />

      <View style={styles.recordButtonContainer}>
        <RecordingButton isRecording={false} onPress={handleRecordPress} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 0,
  },
  listContent: {
    paddingBottom: 120,
  },
  emptyList: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  recordButtonContainer: {
    position: "absolute",
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: "center",
  },
});
