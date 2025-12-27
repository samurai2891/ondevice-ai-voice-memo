// オンデバイスAIサービス（モック実装）
// 実際のアプリでは WhisperKit, llama.cpp を使用

import { ChatMessage } from "./types";

// AIレスポンスのストリーミングをシミュレート
export async function* streamAIResponse(
  messages: ChatMessage[],
  context?: string
): AsyncGenerator<string, void, unknown> {
  const lastMessage = messages[messages.length - 1];
  if (!lastMessage || lastMessage.role !== "user") {
    yield "エラー: メッセージが見つかりません。";
    return;
  }

  const userQuery = lastMessage.content.toLowerCase();

  // コンテキストに基づいた応答を生成
  let response = "";

  if (context) {
    // メモ内チャットの場合
    if (userQuery.includes("要約") || userQuery.includes("まとめ")) {
      response = `このメモの要約です：\n\n${context.substring(0, 200)}...\n\n主なポイント：\n• 重要な内容が含まれています\n• 詳細は文字起こしをご確認ください`;
    } else if (userQuery.includes("todo") || userQuery.includes("タスク")) {
      response = "このメモから抽出したToDo項目：\n\n1. 確認事項の整理\n2. フォローアップの実施\n3. 次回のアクションプラン作成";
    } else {
      response = `ご質問「${lastMessage.content}」について、メモの内容を分析しました。\n\nこのメモには関連する情報が含まれています。詳細については文字起こしタブをご確認ください。\n\n※これはオンデバイスAIのデモ応答です。実際のアプリではローカルLLMが回答を生成します。`;
    }
  } else {
    // 全体チャット（RAG）の場合
    if (userQuery.includes("検索") || userQuery.includes("探して")) {
      response = "メモを検索しています...\n\n関連するメモが見つかりました：\n\n📝 会議メモ (12/25)\n📝 アイデアノート (12/24)\n\n※これはRAG検索のデモです。実際のアプリではローカルEmbeddingモデルで検索します。";
    } else if (userQuery.includes("こんにちは") || userQuery.includes("hello")) {
      response = "こんにちは！オンデバイスAIボイスメモアプリへようこそ。\n\n私はあなたのメモを理解し、質問に答えることができます。何かお手伝いできることはありますか？\n\n※このアプリは完全オフラインで動作します。";
    } else {
      response = `「${lastMessage.content}」についてお答えします。\n\nこれはオンデバイスAIのデモ応答です。実際のアプリでは：\n\n• WhisperKit で音声認識\n• Qwen3-VL 4B でテキスト生成\n• ruri-v3-70m でRAG検索\n\nすべてローカルで処理されます。`;
    }
  }

  // ストリーミング風に文字を出力
  for (const char of response) {
    yield char;
    await new Promise((resolve) => setTimeout(resolve, 15 + Math.random() * 20));
  }
}

// 文字起こしのモック
export async function transcribeAudio(audioUri: string): Promise<string> {
  // 実際のアプリでは WhisperKit を使用
  await new Promise((resolve) => setTimeout(resolve, 2000));
  
  return `これは音声メモの文字起こしサンプルです。

実際のアプリでは、WhisperKit large-v3 モデルを使用して、高精度な音声認識を行います。

録音中は Apple の純正 ASR で仮文字起こしを表示し、録音停止後に WhisperKit で確定文字起こしを行う2パス方式を採用しています。

すべての処理はオンデバイスで完結し、音声データが外部に送信されることはありません。`;
}

// 要約生成のモック
export async function generateSummary(transcript: string): Promise<string> {
  // 実際のアプリでは llama.cpp + Qwen3-VL を使用
  await new Promise((resolve) => setTimeout(resolve, 1500));
  
  return `【要約】
このメモは音声認識とオンデバイスAI処理についての説明です。

【主なポイント】
• WhisperKit による高精度音声認識
• 2パス方式での文字起こし
• 完全オフライン処理

【ToDo】
• モデルのダウンロード確認
• 設定の最適化`;
}

// 画像理解のモック
export async function* analyzeImage(
  imageUri: string,
  prompt: string
): AsyncGenerator<string, void, unknown> {
  const response = `画像を分析しています...\n\nこの画像には以下の内容が含まれています：\n\n• テキストや図表が確認できます\n• 詳細な分析が可能です\n\n質問「${prompt}」について：\n\n実際のアプリでは Qwen3-VL 4B モデルを使用して、画像の内容を理解し、質問に回答します。\n\n※これはVLM（Vision-Language Model）のデモ応答です。`;

  for (const char of response) {
    yield char;
    await new Promise((resolve) => setTimeout(resolve, 15 + Math.random() * 20));
  }
}

// モデル情報
export const AVAILABLE_MODELS = [
  {
    id: "whisper-large-v3",
    name: "Whisper Large V3",
    type: "whisper" as const,
    size: 1500000000, // 1.5GB
    version: "1.0.0",
    description: "高精度音声認識モデル",
  },
  {
    id: "qwen3-vl-4b",
    name: "Qwen3-VL 4B",
    type: "vlm" as const,
    size: 4000000000, // 4GB
    version: "1.0.0",
    description: "テキスト・画像理解モデル",
  },
  {
    id: "ruri-v3-70m",
    name: "Ruri V3 70M",
    type: "embedding" as const,
    size: 280000000, // 280MB
    version: "1.0.0",
    description: "日本語Embeddingモデル（RAG用）",
  },
];
