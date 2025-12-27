import { View, StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
} from "react-native-reanimated";
import { useEffect } from "react";
import { useColors } from "@/hooks/use-colors";

interface WaveformVisualizerProps {
  isActive: boolean;
  barCount?: number;
  height?: number;
}

export function WaveformVisualizer({
  isActive,
  barCount = 40,
  height = 80,
}: WaveformVisualizerProps) {
  const colors = useColors();

  return (
    <View style={[styles.container, { height }]}>
      {Array.from({ length: barCount }).map((_, index) => (
        <WaveformBar
          key={index}
          index={index}
          isActive={isActive}
          height={height}
          color={colors.primary}
        />
      ))}
    </View>
  );
}

interface WaveformBarProps {
  index: number;
  isActive: boolean;
  height: number;
  color: string;
}

function WaveformBar({ index, isActive, height, color }: WaveformBarProps) {
  const barHeight = useSharedValue(0.1);

  useEffect(() => {
    if (isActive) {
      const minHeight = 0.1;
      const maxHeight = 0.3 + Math.random() * 0.7;
      const duration = 200 + Math.random() * 300;
      const delay = index * 20;

      barHeight.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(maxHeight, { duration }),
            withTiming(minHeight, { duration })
          ),
          -1,
          true
        )
      );
    } else {
      barHeight.value = withTiming(0.1, { duration: 300 });
    }
  }, [isActive, index, barHeight]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: barHeight.value * height,
  }));

  return (
    <Animated.View
      style={[
        styles.bar,
        { backgroundColor: color },
        animatedStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingHorizontal: 16,
  },
  bar: {
    width: 3,
    borderRadius: 2,
    minHeight: 4,
  },
});
