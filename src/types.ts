export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  dialect?: string;
  language?: string;
  isVoice?: boolean;
}

export type ThemeType = "cosmic" | "emerald" | "amber" | "indigo";

export interface AppSettings {
  language: "ar" | "en" | "fr";
  dialect: string; // "standard" | "algerian" | "egyptian" | "moroccan" | "tunisian" | "gulf" | "levantine"
  voiceEnabled: boolean; // Speak back automatically
  voiceProvider: "gemini" | "browser" | "none"; // Gemini Cloud (Zephyr) vs Browser HTML5 TTS
  theme: ThemeType;
}

export interface DialectOption {
  value: string;
  label: string;
  flag: string;
  description: string;
  greetingText: string;
}

export interface LanguageOption {
  value: "ar" | "en" | "fr";
  label: string;
  nativeLabel: string;
}
