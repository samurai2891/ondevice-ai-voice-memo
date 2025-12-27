import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  StyleSheet,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { useMemoStore } from "@/lib/memo-store";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AVAILABLE_MODELS } from "@/lib/ai-service";

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, updateSettings } = useMemoStore();
  const { settings } = state;

  const handleToggle = (key: keyof typeof settings, value: boolean) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    updateSettings({ [key]: value });
  };

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  const totalModelSize = AVAILABLE_MODELS.reduce((acc, model) => acc + model.size, 0);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.foreground }]}>設定</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* AI設定セクション */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>
            AI設定
          </Text>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.foreground }]}>
                  自動文字起こし
                </Text>
                <Text style={[styles.settingDescription, { color: colors.muted }]}>
                  録音後に自動で文字起こしを実行
                </Text>
              </View>
              <Switch
                value={settings.autoTranscribe}
                onValueChange={(value) => handleToggle("autoTranscribe", value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.foreground }]}>
                  自動要約
                </Text>
                <Text style={[styles.settingDescription, { color: colors.muted }]}>
                  文字起こし後に自動で要約を生成
                </Text>
              </View>
              <Switch
                value={settings.autoSummarize}
                onValueChange={(value) => handleToggle("autoSummarize", value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        </View>

        {/* モデル管理セクション */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>
            AIモデル
          </Text>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <View style={styles.storageInfo}>
              <Text style={[styles.storageLabel, { color: colors.foreground }]}>
                必要なストレージ
              </Text>
              <Text style={[styles.storageValue, { color: colors.primary }]}>
                {formatBytes(totalModelSize)}
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            {AVAILABLE_MODELS.map((model, index) => (
              <View key={model.id}>
                {index > 0 && (
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                )}
                <View style={styles.modelRow}>
                  <View style={styles.modelInfo}>
                    <Text style={[styles.modelName, { color: colors.foreground }]}>
                      {model.name}
                    </Text>
                    <Text style={[styles.modelDescription, { color: colors.muted }]}>
                      {model.description}
                    </Text>
                    <Text style={[styles.modelSize, { color: colors.muted }]}>
                      {formatBytes(model.size)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.modelStatus,
                      { backgroundColor: colors.warning + "20" },
                    ]}
                  >
                    <Text style={[styles.modelStatusText, { color: colors.warning }]}>
                      未DL
                    </Text>
                  </View>
                </View>
              </View>
            ))}

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Text style={[styles.modelNote, { color: colors.muted }]}>
              ※ 実際のアプリでは、各モデルをダウンロードして使用します。
              すべての処理はオンデバイスで完結し、データが外部に送信されることはありません。
            </Text>
          </View>
        </View>

        {/* 録音設定セクション */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>
            録音設定
          </Text>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Pressable style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.foreground }]}>
                  音質
                </Text>
                <Text style={[styles.settingDescription, { color: colors.muted }]}>
                  {settings.audioQuality === "high"
                    ? "高品質"
                    : settings.audioQuality === "medium"
                    ? "標準"
                    : "低品質"}
                </Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={colors.muted} />
            </Pressable>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Pressable style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.foreground }]}>
                  言語
                </Text>
                <Text style={[styles.settingDescription, { color: colors.muted }]}>
                  {settings.language === "ja" ? "日本語" : "English"}
                </Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={colors.muted} />
            </Pressable>
          </View>
        </View>

        {/* アプリ情報セクション */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>
            アプリ情報
          </Text>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.foreground }]}>
                バージョン
              </Text>
              <Text style={[styles.infoValue, { color: colors.muted }]}>
                1.0.0
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.foreground }]}>
                プラン
              </Text>
              <Text style={[styles.infoValue, { color: colors.primary }]}>
                無料プラン
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Pressable style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: colors.foreground }]}>
                プライバシーポリシー
              </Text>
              <IconSymbol name="chevron.right" size={20} color={colors.muted} />
            </Pressable>
          </View>
        </View>

        {/* プライバシー情報 */}
        <View style={styles.privacyNote}>
          <IconSymbol name="checkmark" size={16} color={colors.success} />
          <Text style={[styles.privacyText, { color: colors.muted }]}>
            このアプリは完全オフラインで動作します。
            音声・テキスト・画像データが外部に送信されることはありません。
          </Text>
        </View>
      </ScrollView>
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
  content: {
    paddingBottom: 32,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    marginHorizontal: 16,
    marginBottom: 8,
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingInfo: {
    flex: 1,
    marginRight: 12,
  },
  settingLabel: {
    fontSize: 16,
  },
  settingDescription: {
    fontSize: 13,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginLeft: 16,
  },
  storageInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  storageLabel: {
    fontSize: 16,
  },
  storageValue: {
    fontSize: 16,
    fontWeight: "600",
  },
  modelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modelInfo: {
    flex: 1,
    marginRight: 12,
  },
  modelName: {
    fontSize: 15,
    fontWeight: "500",
  },
  modelDescription: {
    fontSize: 13,
    marginTop: 2,
  },
  modelSize: {
    fontSize: 12,
    marginTop: 4,
  },
  modelStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  modelStatusText: {
    fontSize: 12,
    fontWeight: "500",
  },
  modelNote: {
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoLabel: {
    fontSize: 16,
  },
  infoValue: {
    fontSize: 16,
  },
  privacyNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginHorizontal: 16,
    marginTop: 8,
    gap: 8,
  },
  privacyText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
