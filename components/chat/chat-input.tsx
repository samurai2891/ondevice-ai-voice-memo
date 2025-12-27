import { View, TextInput, Pressable, StyleSheet, Platform } from "react-native";
import { useState } from "react";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import * as Haptics from "expo-haptics";

interface ChatInputProps {
  onSend: (text: string) => void;
  onAttachImage?: () => void;
  placeholder?: string;
  disabled?: boolean;
  showImageButton?: boolean;
}

export function ChatInput({
  onSend,
  onAttachImage,
  placeholder = "メッセージを入力...",
  disabled = false,
  showImageButton = false,
}: ChatInputProps) {
  const colors = useColors();
  const [text, setText] = useState("");

  const handleSend = () => {
    if (text.trim() && !disabled) {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      onSend(text.trim());
      setText("");
    }
  };

  const canSend = text.trim().length > 0 && !disabled;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {showImageButton && (
          <Pressable
            onPress={onAttachImage}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && { opacity: 0.6 },
            ]}
          >
            <IconSymbol name="photo.fill" size={22} color={colors.muted} />
          </Pressable>
        )}
        <TextInput
          style={[
            styles.input,
            { color: colors.foreground },
          ]}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={4000}
          editable={!disabled}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          blurOnSubmit={false}
        />
        <Pressable
          onPress={handleSend}
          disabled={!canSend}
          style={({ pressed }) => [
            styles.sendButton,
            {
              backgroundColor: canSend ? colors.primary : colors.border,
            },
            pressed && canSend && { opacity: 0.8 },
          ]}
        >
          <IconSymbol
            name="paperplane.fill"
            size={18}
            color={canSend ? "#FFFFFF" : colors.muted}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 8,
    maxWidth: 768,
    alignSelf: "center",
    width: "100%",
  },
  iconButton: {
    padding: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    maxHeight: 120,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
