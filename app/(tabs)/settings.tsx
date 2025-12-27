import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  StyleSheet,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { useMemoStore } from "@/lib/memo-store";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import {
  WHISPER_MODELS,
  LLAMA_MODELS,
  downloadWhisperModel,
  downloadLlamaModel,
  checkWhisperModelExists,
  checkLlamaModelExists,
  deleteWhisperModel,
  deleteLlamaModel,
  initializeWhisper,
  initializeLlama,
  getAIServiceState,
} from "@/lib/ai-service";

interface ModelDownloadState {
  [key: string]: {
    downloaded: boolean;
    downloading: boolean;
    progress: number;
    initialized: boolean;
  };
}

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state, updateSettings } = useMemoStore();
  const { settings } = state;

  const [modelStates, setModelStates] = useState<ModelDownloadState>({});
  const [isLoading, setIsLoading] = useState(true);

  // モデルの状態を確認
  const checkModelStates = useCallback(async () => {
    setIsLoading(true);
    const states: ModelDownloadState = {};

    // Whisperモデルの状態を確認
    for (const model of WHISPER_MODELS) {
      const exists = await checkWhisperModelExists(model.id);
      states[`whisper-${model.id}`] = {
        downloaded: exists,
        downloading: false,
        progress: 0,
        initialized: false,
      };
    }

    // LLMモデルの状態を確認
    for (const model of LLAMA_MODELS) {
      const exists = await checkLlamaModelExists(model.id);
      states[`llama-${model.id}`] = {
        downloaded: exists.model,
        downloading: false,
        progress: 0,
        initialized: false,
      };
    }

    // 初期化状態を確認
    const aiState = getAIServiceState();
    if (aiState.currentWhisperModel) {
      const key = `whisper-${aiState.currentWhisperModel}`;
      if (states[key]) {
        states[key].initialized = true;
      }
    }
    if (aiState.currentLlamaModel) {
      const key = `llama-${aiState.currentLlamaModel}`;
      if (states[key]) {
        states[key].initialized = true;
      }
    }

    setModelStates(states);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    checkModelStates();
  }, [checkModelStates]);

  const handleToggle = (key: keyof typeof settings, value: boolean) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    updateSettings({ [key]: value });
  };

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024)
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  // Whisperモデルのダウンロード
  const handleDownloadWhisper = async (modelId: string) => {
    const model = WHISPER_MODELS.find((m) => m.id === modelId);
    if (!model) return;

    const key = `whisper-${modelId}`;
    setModelStates((prev) => ({
      ...prev,
      [key]: { ...prev[key], downloading: true, progress: 0 },
    }));

    try {
      await downloadWhisperModel(model, (progress) => {
        setModelStates((prev) => ({
          ...prev,
          [key]: { ...prev[key], progress },
        }));
      });

      setModelStates((prev) => ({
        ...prev,
        [key]: { ...prev[key], downloaded: true, downloading: false },
      }));

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error("Download error:", error);
      setModelStates((prev) => ({
        ...prev,
        [key]: { ...prev[key], downloading: false },
      }));

      Alert.alert("エラー", "モデルのダウンロードに失敗しました。");
    }
  };

  // LLMモデルのダウンロード
  const handleDownloadLlama = async (modelId: string) => {
    const model = LLAMA_MODELS.find((m) => m.id === modelId);
    if (!model) return;

    const key = `llama-${modelId}`;
    setModelStates((prev) => ({
      ...prev,
      [key]: { ...prev[key], downloading: true, progress: 0 },
    }));

    try {
      await downloadLlamaModel(model, (progress, type) => {
        setModelStates((prev) => ({
          ...prev,
          [key]: { ...prev[key], progress },
        }));
      });

      setModelStates((prev) => ({
        ...prev,
        [key]: { ...prev[key], downloaded: true, downloading: false },
      }));

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error("Download error:", error);
      setModelStates((prev) => ({
        ...prev,
        [key]: { ...prev[key], downloading: false },
      }));

      Alert.alert("エラー", "モデルのダウンロードに失敗しました。");
    }
  };

  // モデルの初期化
  const handleInitializeWhisper = async (modelId: string) => {
    const key = `whisper-${modelId}`;
    try {
      const success = await initializeWhisper(modelId);
      if (success) {
        // 他のWhisperモデルの初期化状態をリセット
        setModelStates((prev) => {
          const newStates = { ...prev };
          Object.keys(newStates).forEach((k) => {
            if (k.startsWith("whisper-")) {
              newStates[k] = { ...newStates[k], initialized: false };
            }
          });
          newStates[key] = { ...newStates[key], initialized: true };
          return newStates;
        });

        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      } else {
        Alert.alert("エラー", "モデルの初期化に失敗しました。");
      }
    } catch (error) {
      console.error("Initialize error:", error);
      Alert.alert("エラー", "モデルの初期化に失敗しました。");
    }
  };

  const handleInitializeLlama = async (modelId: string) => {
    const key = `llama-${modelId}`;
    const model = LLAMA_MODELS.find((m) => m.id === modelId);
    const withMultimodal = model?.capabilities.includes("vision") || false;

    try {
      const success = await initializeLlama(modelId, withMultimodal);
      if (success) {
        // 他のLLMモデルの初期化状態をリセット
        setModelStates((prev) => {
          const newStates = { ...prev };
          Object.keys(newStates).forEach((k) => {
            if (k.startsWith("llama-")) {
              newStates[k] = { ...newStates[k], initialized: false };
            }
          });
          newStates[key] = { ...newStates[key], initialized: true };
          return newStates;
        });

        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      } else {
        Alert.alert("エラー", "モデルの初期化に失敗しました。");
      }
    } catch (error) {
      console.error("Initialize error:", error);
      Alert.alert("エラー", "モデルの初期化に失敗しました。");
    }
  };

  // モデルの削除
  const handleDeleteWhisper = async (modelId: string) => {
    Alert.alert(
      "モデルを削除",
      "このモデルを削除しますか？再度使用するにはダウンロードが必要です。",
      [
        { text: "キャンセル", style: "cancel" },
        {
          text: "削除",
          style: "destructive",
          onPress: async () => {
            const key = `whisper-${modelId}`;
            await deleteWhisperModel(modelId);
            setModelStates((prev) => ({
              ...prev,
              [key]: { downloaded: false, downloading: false, progress: 0, initialized: false },
            }));
          },
        },
      ]
    );
  };

  const handleDeleteLlama = async (modelId: string) => {
    Alert.alert(
      "モデルを削除",
      "このモデルを削除しますか？再度使用するにはダウンロードが必要です。",
      [
        { text: "キャンセル", style: "cancel" },
        {
          text: "削除",
          style: "destructive",
          onPress: async () => {
            const key = `llama-${modelId}`;
            await deleteLlamaModel(modelId);
            setModelStates((prev) => ({
              ...prev,
              [key]: { downloaded: false, downloading: false, progress: 0, initialized: false },
            }));
          },
        },
      ]
    );
  };

  const renderModelStatus = (
    key: string,
    onDownload: () => void,
    onInitialize: () => void,
    onDelete: () => void
  ) => {
    const state = modelStates[key];
    if (!state) return null;

    if (state.downloading) {
      return (
        <View style={styles.modelStatusContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.progressText, { color: colors.primary }]}>
            {Math.round(state.progress * 100)}%
          </Text>
        </View>
      );
    }

    if (state.initialized) {
      return (
        <Pressable
          onPress={onDelete}
          style={({ pressed }) => [
            styles.modelStatus,
            { backgroundColor: colors.success + "20", opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[styles.modelStatusText, { color: colors.success }]}>
            使用中
          </Text>
        </Pressable>
      );
    }

    if (state.downloaded) {
      return (
        <View style={styles.modelButtonGroup}>
          <Pressable
            onPress={onInitialize}
            style={({ pressed }) => [
              styles.modelButton,
              { backgroundColor: colors.primary, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={styles.modelButtonText}>有効化</Text>
          </Pressable>
          <Pressable
            onPress={onDelete}
            style={({ pressed }) => [
              styles.modelButton,
              { backgroundColor: colors.error + "20", opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[styles.modelButtonText, { color: colors.error }]}>削除</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <Pressable
        onPress={onDownload}
        style={({ pressed }) => [
          styles.modelStatus,
          { backgroundColor: colors.primary + "20", opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Text style={[styles.modelStatusText, { color: colors.primary }]}>
          ダウンロード
        </Text>
      </Pressable>
    );
  };

  if (isLoading) {
    return (
      <ScreenContainer>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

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

        {/* Whisperモデルセクション */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>
            音声認識モデル (Whisper)
          </Text>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            {WHISPER_MODELS.map((model, index) => (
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
                      {model.size}
                    </Text>
                  </View>
                  {renderModelStatus(
                    `whisper-${model.id}`,
                    () => handleDownloadWhisper(model.id),
                    () => handleInitializeWhisper(model.id),
                    () => handleDeleteWhisper(model.id)
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* LLMモデルセクション */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>
            LLM/VLMモデル
          </Text>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            {LLAMA_MODELS.map((model, index) => (
              <View key={model.id}>
                {index > 0 && (
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                )}
                <View style={styles.modelRow}>
                  <View style={styles.modelInfo}>
                    <View style={styles.modelNameRow}>
                      <Text style={[styles.modelName, { color: colors.foreground }]}>
                        {model.name}
                      </Text>
                      {model.capabilities.includes("vision") && (
                        <View style={[styles.badge, { backgroundColor: colors.primary + "20" }]}>
                          <Text style={[styles.badgeText, { color: colors.primary }]}>
                            Vision
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.modelDescription, { color: colors.muted }]}>
                      {model.description}
                    </Text>
                    <Text style={[styles.modelSize, { color: colors.muted }]}>
                      {model.size}
                    </Text>
                  </View>
                  {renderModelStatus(
                    `llama-${model.id}`,
                    () => handleDownloadLlama(model.id),
                    () => handleInitializeLlama(model.id),
                    () => handleDeleteLlama(model.id)
                  )}
                </View>
              </View>
            ))}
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
                AIエンジン
              </Text>
              <Text style={[styles.infoValue, { color: colors.muted }]}>
                whisper.rn + llama.rn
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  modelNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  modelStatusText: {
    fontSize: 12,
    fontWeight: "500",
  },
  modelStatusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  progressText: {
    fontSize: 12,
    fontWeight: "500",
  },
  modelButtonGroup: {
    flexDirection: "row",
    gap: 8,
  },
  modelButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modelButtonText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#FFFFFF",
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "600",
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
