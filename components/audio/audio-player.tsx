import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { useState, useEffect, useCallback } from "react";
import { useAudioPlayer, setAudioModeAsync } from "expo-audio";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";

interface AudioPlayerProps {
  uri?: string;
  duration: number;
  onPlaybackStatusChange?: (isPlaying: boolean, position: number) => void;
}

export function AudioPlayer({
  uri,
  duration,
  onPlaybackStatusChange,
}: AudioPlayerProps) {
  const colors = useColors();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const progress = useSharedValue(0);

  const player = useAudioPlayer(uri || "");

  useEffect(() => {
    // Enable playback in iOS silent mode
    setAudioModeAsync({ playsInSilentMode: true });

    return () => {
      player.release();
    };
  }, [player]);

  useEffect(() => {
    if (!player) return;

    const interval = setInterval(() => {
      if (isPlaying && player.currentTime !== undefined) {
        const position = player.currentTime;
        setCurrentPosition(position);
        progress.value = withTiming(position / duration, { duration: 100 });
        onPlaybackStatusChange?.(true, position);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [player, isPlaying, duration, progress, onPlaybackStatusChange]);

  const handlePlayPause = useCallback(() => {
    if (!uri) return;

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    if (isPlaying) {
      player.pause();
      setIsPlaying(false);
      onPlaybackStatusChange?.(false, currentPosition);
    } else {
      player.play();
      setIsPlaying(true);
      onPlaybackStatusChange?.(true, currentPosition);
    }
  }, [uri, isPlaying, player, currentPosition, onPlaybackStatusChange]);

  const handleSpeedChange = useCallback(() => {
    const speeds = [1, 1.25, 1.5, 2, 0.75];
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    setPlaybackSpeed(nextSpeed);
    if (player) {
      // Note: rate property may not be available in all expo-audio versions
      // player.rate = nextSpeed;
    }
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [playbackSpeed, player]);

  const handleSeek = useCallback(
    (position: number) => {
      if (!player) return;
      const newPosition = Math.max(0, Math.min(position, duration));
      player.seekTo(newPosition);
      setCurrentPosition(newPosition);
      progress.value = withTiming(newPosition / duration, { duration: 100 });
    },
    [player, duration, progress]
  );

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (!uri) {
    return (
      <View style={[styles.container, { backgroundColor: colors.surface }]}>
        <Text style={[styles.noAudioText, { color: colors.muted }]}>
          音声ファイルがありません
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <View style={styles.controls}>
        <Pressable
          onPress={handlePlayPause}
          style={({ pressed }) => [
            styles.playButton,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.8 },
          ]}
        >
          <IconSymbol
            name={isPlaying ? "pause.fill" : "play.fill"}
            size={24}
            color="#FFFFFF"
          />
        </Pressable>

        <View style={styles.progressContainer}>
          <View style={styles.timeRow}>
            <Text style={[styles.timeText, { color: colors.foreground }]}>
              {formatTime(currentPosition)}
            </Text>
            <Text style={[styles.timeText, { color: colors.muted }]}>
              {formatTime(duration)}
            </Text>
          </View>
          <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
            <Animated.View
              style={[
                styles.progressFill,
                { backgroundColor: colors.primary },
                progressStyle,
              ]}
            />
          </View>
        </View>

        <Pressable
          onPress={handleSpeedChange}
          style={({ pressed }) => [
            styles.speedButton,
            { backgroundColor: colors.border },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={[styles.speedText, { color: colors.foreground }]}>
            {playbackSpeed}x
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  progressContainer: {
    flex: 1,
    gap: 4,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  timeText: {
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  speedButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 48,
    alignItems: "center",
  },
  speedText: {
    fontSize: 13,
    fontWeight: "600",
  },
  noAudioText: {
    fontSize: 14,
    textAlign: "center",
    paddingVertical: 16,
  },
});
