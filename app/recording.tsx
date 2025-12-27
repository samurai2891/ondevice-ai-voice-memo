import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "expo-router";
import { useAudioRecorder, AudioModule, RecordingPresets } from "expo-audio";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { RecordingButton } from "@/components/recording/recording-button";
import { WaveformVisualizer } from "@/components/recording/waveform-visualizer";
import { useMemoStore, generateId } from "@/lib/memo-store";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { transcribeAudio, generateSummary } from "@/lib/ai-service";

export default function RecordingScreen() {
  const colors = useColors();
  const router = useRouter();
  const { addMemo, updateMemo } = useMemoStore();
  
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const memoIdRef = useRef<string | null>(null);

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  useEffect(() => {
    checkPermission();
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const checkPermission = async () => {
    const status = await AudioModule.requestRecordingPermissionsAsync();
    setHasPermission(status.granted);
  };

  const startRecording = async () => {
    if (!hasPermission) {
      await checkPermission();
      return;
    }

    try {
      await audioRecorder.record();
      setIsRecording(true);
      setIsPaused(false);
      setDuration(0);
      setLiveTranscript("");
      
      // タイマー開始
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);

      // デモ用のライブ文字起こしシミュレーション
      simulateLiveTranscript();

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error("Failed to start recording:", error);
    }
  };

  const simulateLiveTranscript = () => {
    const phrases = [
      "録音を開始しました...",
      "音声を認識しています...",
      "これはリアルタイム文字起こしのデモです。",
      "実際のアプリでは Apple の純正 ASR を使用します。",
    ];
    
    let index = 0;
    const interval = setInterval(() => {
      if (index < phrases.length) {
        setLiveTranscript((prev) => prev + (prev ? "\n" : "") + phrases[index]);
        index++;
      } else {
        clearInterval(interval);
      }
    }, 2000);
  };

  const pauseRecording = async () => {
    try {
      await audioRecorder.pause();
      setIsPaused(true);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    } catch (error) {
      console.error("Failed to pause recording:", error);
    }
  };

  const resumeRecording = async () => {
    try {
      await audioRecorder.record();
      setIsPaused(false);
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Failed to resume recording:", error);
    }
  };

  const stopRecording = async () => {
    try {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      const result = await audioRecorder.stop();
      const uri = (result as any)?.uri || '';
      setIsRecording(false);
      setIsPaused(false);

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      // メモを作成
      const memoId = generateId();
      memoIdRef.current = memoId;

      const newMemo = {
        id: memoId,
        title: `メモ ${new Date().toLocaleDateString("ja-JP")}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        duration: duration,
        audioUri: uri || undefined,
        transcript: undefined,
        summary: undefined,
        tags: [],
        isPinned: false,
        status: "processing" as const,
      };

      await addMemo(newMemo);

      // 文字起こし処理（バックグラウンド）
      processTranscription(memoId, uri);

      // メモ詳細画面に遷移
      router.replace(`/memo/${memoId}` as any);
    } catch (error) {
      console.error("Failed to stop recording:", error);
    }
  };

  const processTranscription = async (memoId: string, audioUri: string) => {
    try {
      // 文字起こし
      const transcript = await transcribeAudio(audioUri);
      await updateMemo(memoId, { transcript });

      // 要約生成
      const summary = await generateSummary(transcript);
      await updateMemo(memoId, { summary, status: "ready" });
    } catch (error) {
      console.error("Failed to process transcription:", error);
      await updateMemo(memoId, { status: "error" });
    }
  };

  const handleRecordButtonPress = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleCancel = () => {
    if (isRecording) {
      audioRecorder.stop();
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    router.back();
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (hasPermission === false) {
    return (
      <ScreenContainer className="items-center justify-center p-6">
        <IconSymbol name="mic.fill" size={64} color={colors.error} />
        <Text style={[styles.permissionTitle, { color: colors.foreground }]}>
          マイクへのアクセスが必要です
        </Text>
        <Text style={[styles.permissionText, { color: colors.muted }]}>
          設定アプリからマイクへのアクセスを許可してください
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backButton, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.backButtonText}>戻る</Text>
        </Pressable>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={handleCancel}
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && { opacity: 0.6 },
          ]}
        >
          <IconSymbol name="xmark" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          {isRecording ? "録音中" : "録音"}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <Text style={[styles.timer, { color: colors.foreground }]}>
          {formatDuration(duration)}
        </Text>

        <View style={styles.waveformContainer}>
          <WaveformVisualizer isActive={isRecording && !isPaused} />
        </View>

        {liveTranscript.length > 0 && (
          <View
            style={[
              styles.transcriptContainer,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.transcriptLabel, { color: colors.muted }]}>
              リアルタイム文字起こし
            </Text>
            <Text style={[styles.transcriptText, { color: colors.foreground }]}>
              {liveTranscript}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.controls}>
        {isRecording && (
          <Pressable
            onPress={isPaused ? resumeRecording : pauseRecording}
            style={({ pressed }) => [
              styles.secondaryButton,
              { backgroundColor: colors.surface },
              pressed && { opacity: 0.8 },
            ]}
          >
            <IconSymbol
              name={isPaused ? "play.fill" : "pause.fill"}
              size={24}
              color={colors.foreground}
            />
          </Pressable>
        )}

        <RecordingButton
          isRecording={isRecording}
          onPress={handleRecordButtonPress}
        />

        {isRecording && <View style={styles.secondaryButton} />}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  cancelButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  timer: {
    fontSize: 64,
    fontWeight: "200",
    fontVariant: ["tabular-nums"],
    marginBottom: 32,
  },
  waveformContainer: {
    width: "100%",
    marginBottom: 32,
  },
  transcriptContainer: {
    width: "100%",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    maxHeight: 200,
  },
  transcriptLabel: {
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 8,
  },
  transcriptText: {
    fontSize: 15,
    lineHeight: 22,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    gap: 32,
  },
  secondaryButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginTop: 24,
    marginBottom: 8,
  },
  permissionText: {
    fontSize: 15,
    textAlign: "center",
    marginBottom: 24,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  backButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
