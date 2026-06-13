/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import {
  Mic,
  Send,
  Volume2,
  Bot,
  Sparkles,
  Settings,
  AlertCircle,
  BookOpen,
  Cpu,
  PenTool,
  Lightbulb,
  X,
  Languages,
  BadgeAlert,
  HelpCircle,
  Moon,
  Compass,
  Code,
  Copy,
  Check
} from "lucide-react";
import { Message, AppSettings } from "./types";
import { DIALECTS, SUGGESTIONS, WELCOME_MESSAGE_CONTENT } from "./data";
import Visualizer from "./components/Visualizer";
import SettingsPanel from "./components/SettingsPanel";
import ChatArea from "./components/ChatArea";

// Decode base64 to 16-bit linear PCM and play using Web Audio API
async function playPcmBase64(base64Data: string, sampleRate: number = 24000) {
  // Stop existing playing context if any
  stopAllSpeaking();

  const binaryString = atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const int16Array = new Int16Array(bytes.buffer);

  // Convert Int16 PCM samples to Float32 [-1.0, 1.0]
  const float32Array = new Float32Array(int16Array.length);
  for (let i = 0; i < int16Array.length; i++) {
    float32Array[i] = int16Array[i] / 32768.0;
  }

  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  const audioCtx = new AudioContextClass();

  const buffer = audioCtx.createBuffer(1, float32Array.length, sampleRate);
  buffer.getChannelData(0).set(float32Array);

  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.connect(audioCtx.destination);

  return new Promise<void>((resolve) => {
    source.onended = () => {
      try {
        if (audioCtx.state !== "closed") {
          audioCtx.close();
        }
      } catch (e) {}
      if ((window as any).currentPlayingContext === audioCtx) {
        (window as any).currentPlayingContext = null;
      }
      if ((window as any).currentPlayingSource === source) {
        (window as any).currentPlayingSource = null;
      }
      resolve();
    };
    source.start(0);
    // Persist globally so we can intercept and stop immediately
    (window as any).currentPlayingSource = source;
    (window as any).currentPlayingContext = audioCtx;
  });
}

// Speak using client-side Web Speech Synthesis
function speakBrowserTts(text: string, voiceLang: string = "ar-EG"): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!window.speechSynthesis) {
      reject("Speech Synthesis not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLang;

    // Direct Arabic voice matching
    const voices = window.speechSynthesis.getVoices();
    const arabVoice = voices.find((v) => v.lang.startsWith("ar"));
    if (arabVoice) {
      utterance.voice = arabVoice;
    }

    utterance.onend = () => resolve();
    utterance.onerror = (e) => reject(e);
    window.speechSynthesis.speak(utterance);
  });
}

// Global stopper to avoid audios overlapping
function stopAllSpeaking() {
  if ((window as any).currentPlayingSource) {
    try {
      (window as any).currentPlayingSource.stop();
    } catch (e) {}
    (window as any).currentPlayingSource = null;
  }
  if ((window as any).currentPlayingContext) {
    try {
      const ctx = (window as any).currentPlayingContext;
      if (ctx.state !== "closed") {
        ctx.close();
      }
    } catch (e) {}
    (window as any).currentPlayingContext = null;
  }
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

export default function App() {
  // Load settings from localStorage or defaults
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem("zarra_settings");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return {
      language: "ar",
      dialect: "standard",
      voiceEnabled: true,
      voiceProvider: "gemini",
      theme: "cosmic",
    };
  });

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isEmbedModalOpen, setIsEmbedModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isListeningSupported, setIsListeningSupported] = useState(false);
  const [healthStatus, setHealthStatus] = useState<{ hasApiKey: boolean; checked: boolean }>({
    hasApiKey: true,
    checked: false,
  });

  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      setIsListeningSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;

      rec.onstart = () => {
        setIsListening(true);
        stopAllSpeaking();
        setIsSpeaking(false);
        setSpeakingMsgId(null);
      };

      rec.onresult = (event: any) => {
        const transcriptText = event.results[0][0].transcript;
        if (transcriptText) {
          handleSendMessage(transcriptText);
        }
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition Error:", e);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }

    // Ping health endpoint to verify API key
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        setHealthStatus({ hasApiKey: data.hasApiKey, checked: true });
      })
      .catch((err) => {
        console.error("Health check error", err);
        setHealthStatus({ hasApiKey: false, checked: true });
      });
  }, []);

  // Save settings automatically
  useEffect(() => {
    localStorage.setItem("zarra_settings", JSON.stringify(settings));
  }, [settings]);

  // Initial welcome message placement
  useEffect(() => {
    const WelcomeMsg: Message = {
      id: "welcome-init",
      role: "assistant",
      content: WELCOME_MESSAGE_CONTENT,
      timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages([WelcomeMsg]);
  }, []);

  const getDialectLanguageCode = (dialect: string): string => {
    switch (dialect) {
      case "algerian":
        return "ar-DZ";
      case "egyptian":
        return "ar-EG";
      case "moroccan":
        return "ar-MA";
      case "tunisian":
        return "ar-TN";
      case "gulf":
        return "ar-AE";
      case "levantine":
        return "ar-SY";
      case "standard":
      default:
        return "ar-SA";
    }
  };

  const getThemeClasses = () => {
    switch (settings.theme) {
      case "emerald":
        return {
          bg: "from-zinc-950 via-slate-950 to-emerald-950/20",
          accent: "emerald",
          btnGlow: "shadow-glow-emerald",
          border: "border-emerald-500/20",
          textAccent: "text-emerald-400",
          sidebarBg: "bg-emerald-950/5",
        };
      case "amber":
        return {
          bg: "from-stone-950 via-slate-950 to-amber-950/10",
          accent: "amber",
          btnGlow: "shadow-glow-amber",
          border: "border-amber-500/20",
          textAccent: "text-amber-400",
          sidebarBg: "bg-amber-950/5",
        };
      case "indigo":
        return {
          bg: "from-slate-900 via-slate-950 to-sky-950/20",
          accent: "indigo",
          btnGlow: "shadow-glow",
          border: "border-sky-500/20",
          textAccent: "text-sky-400",
          sidebarBg: "bg-indigo-950/5",
        };
      case "cosmic":
      default:
        return {
          bg: "from-slate-950 via-slate-900 to-indigo-950/20",
          accent: "indigo",
          btnGlow: "shadow-glow",
          border: "border-indigo-500/20",
          textAccent: "text-indigo-400",
          sidebarBg: "bg-indigo-950/5",
        };
    }
  };

  const currentTheme = getThemeClasses();

  // Voice listener toggle
  const toggleListening = () => {
    if (!isListeningSupported) {
      alert("عذراً، متصفحك لا يدعم خاصية التعرف على الكلام. الرجاء استخدام متصفح Chrome أو Safari.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      try {
        stopAllSpeaking();
        setIsSpeaking(false);
        setSpeakingMsgId(null);
        if (recognitionRef.current) {
          recognitionRef.current.lang = getDialectLanguageCode(settings.dialect);
          recognitionRef.current.start();
        }
      } catch (err) {
        console.error("Start speech capture error:", err);
      }
    }
  };

  // Convert Assistant response to Audio
  const speakMessage = async (msgId: string, content: string) => {
    if (isSpeaking && speakingMsgId === msgId) {
      stopAllSpeaking();
      setIsSpeaking(false);
      setSpeakingMsgId(null);
      return;
    }

    stopAllSpeaking();
    setIsSpeaking(true);
    setSpeakingMsgId(msgId);

    try {
      if (settings.voiceProvider === "gemini") {
        // Strip markdown syntax for natural vocal narration
        const plainText = content
          .replace(/[*#`_\-]/g, " ")
          .replace(/\[.*?\]\(.*?\)/g, " ")
          .substring(0, 700) // limit size to keep latency low
          .trim();

        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: plainText }),
        });

        if (!response.ok) throw new Error();

        const data = await response.json();
        if (data.audio) {
          await playPcmBase64(data.audio, data.rate || 24000);
        } else {
          throw new Error();
        }
      } else {
        // Browser Speech Synthesis
        const voiceLang = getDialectLanguageCode(settings.dialect);
        await speakBrowserTts(content.replace(/[*#`_\-]/g, " "), voiceLang);
      }
    } catch (err) {
      console.warn("Cloud TTS failed or unconfigured. Gracefully falling back to Local Synthesis.");
      try {
        const voiceLang = getDialectLanguageCode(settings.dialect);
        await speakBrowserTts(content.replace(/[*#`_\-]/g, " "), voiceLang);
      } catch (synthErr) {
        console.error("Synthesis failed entirely:", synthErr);
      }
    } finally {
      setIsSpeaking(false);
      setSpeakingMsgId(null);
    }
  };

  // Handle send message logic
  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputValue;
    if (!query.trim()) return;

    if (!textToSend) {
      setInputValue("");
    }

    // Reset vocal/auditive statuses
    stopAllSpeaking();
    setIsSpeaking(false);
    setSpeakingMsgId(null);

    const userMsg: Message = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: query,
      timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsLoading(true);
    setApiError(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "فشل الاتصال بخدمة الاستجابة الذكية.");
      }

      const botReply = await response.json();
      const replyWithId: Message = {
        ...botReply,
        id: `msg-${Date.now() + 1}`,
        timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
        dialect: settings.dialect,
      };

      setMessages((prev) => [...prev, replyWithId]);

      // Speak answer if toggled
      if (settings.voiceEnabled) {
        speakMessage(replyWithId.id, replyWithId.content);
      }
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || "حدث خطأ أثناء معالجة الحوار التوليدي.");
    } finally {
      setIsLoading(false);
    }
  };

  // Clear Chat History to init
  const clearChatHistory = () => {
    stopAllSpeaking();
    setIsSpeaking(false);
    setSpeakingMsgId(null);
    const welcome: Message = {
      id: "welcome-init",
      role: "assistant",
      content: WELCOME_MESSAGE_CONTENT,
      timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages([welcome]);
    setApiError(null);
  };

  const handleCopyEmbedCode = () => {
    const appUrl = typeof window !== "undefined" ? window.location.origin : "https://zarra-ai.example.com";
    const embedCode = `<iframe src="${appUrl}" width="100%" height="600" style="border:none; border-radius:12px; box-shadow: 0 8px 24px rgba(0,0,0,0.15);" allow="microphone" title="زارا - المساعدة الذكية"></iframe>`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(embedCode).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }).catch((err) => {
        console.error("Clipboard copy failed: ", err);
      });
    } else {
      try {
        const tempInput = document.createElement("textarea");
        tempInput.value = embedCode;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch (err) {
        console.error("Fallback copy failed: ", err);
      }
    }
  };

  const getSuggestionIcon = (iconName: string) => {
    switch (iconName) {
      case "BookOpen":
        return <BookOpen className="h-4 w-4 text-emerald-400" />;
      case "Cpu":
        return <Cpu className="h-4 w-4 text-indigo-400" />;
      case "PenTool":
        return <PenTool className="h-4 w-4 text-amber-400" />;
      case "Lightbulb":
      default:
        return <Lightbulb className="h-4 w-4 text-rose-400" />;
    }
  };

  return (
    <div className={`flex h-full w-full bg-gradient-to-b ${currentTheme.bg} font-sans select-none overflow-hidden transition-all duration-700`}>
      
      {/* Desktop Left Sidebar / Brand & Setting info */}
      <aside className={`hidden md:flex w-80 shrink-0 flex-col border-r border-slate-800 bg-slate-950/40 p-6 ${currentTheme.sidebarBg} transition-all duration-500`}>
        {/* Brand identity */}
        <div className="flex flex-col items-center gap-2 border-b border-slate-800/80 pb-5 text-center">
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 shadow-glow">
            <Bot className="h-8 w-8 text-indigo-400 animate-pulse" />
            <Sparkles className="absolute -right-2 -top-2 h-5 w-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white flex items-center justify-center gap-1.5 mt-2">
              <span>زارا</span> • <span className={currentTheme.textAccent}>Zarra</span>
            </h1>
            <p className="text-[11px] font-medium text-slate-400 mt-1 max-w-[220px] leading-relaxed">
              مساعدتك الذكية فائقة القدرة ومتعددة اللهجات
            </p>
          </div>
        </div>

        {/* Blog Embed Snippet Button */}
        <div className="py-4 border-b border-slate-800/40">
          <button
            type="button"
            onClick={() => setIsEmbedModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-550 hover:to-emerald-550 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition-all active:scale-95 cursor-pointer border border-indigo-500/20 shadow-indigo-950/40"
          >
            <Code className="h-4 w-4" />
            <span>تضمين في المدونة / موقعك</span>
          </button>
        </div>

        {/* Dynamic configurations panel directly in Sidebar */}
        <div className="flex-1 overflow-y-auto py-6 pr-1 scrollbar-thin">
          <SettingsPanel
            settings={settings}
            onChange={setSettings}
            onClearHistory={clearChatHistory}
          />
        </div>

        {/* Brand credit */}
        <div className="border-t border-slate-800/60 pt-4 text-center">
          <span className="text-[10px] text-slate-550 leading-relaxed text-slate-500 block">
            بإشراق من سيدي المحترم بوحلالة محمد
          </span>
          <span className="text-[9px] text-indigo-500/60 font-medium font-mono mt-0.5 block select-all">
            Zarra Zephyr Engine v2.0
          </span>
        </div>
      </aside>

      {/* Main chat center */}
      <main className="flex flex-1 flex-col h-full bg-transparent overflow-hidden relative">
        {/* Brand Bar / Mobile header */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 bg-slate-950/20 px-6 backdrop-blur-md z-20">
          
          {/* Logo / Brand (RTL orientation) */}
          <div className="flex items-center gap-3" dir="rtl">
            <div className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shadow-glow">
              <Bot className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-sm md:text-base font-bold text-slate-100 flex items-center gap-1.5">
                <span>Zarra • المساعدة الذكية</span>
                <span className="hidden sm:inline-block rounded-full bg-indigo-950 px-2 py-0.5 text-[9px] font-semibold text-indigo-300 border border-indigo-900/40 uppercase">
                  {DIALECTS.find((d) => d.value === settings.dialect)?.label || "Standard"}
                </span>
              </h2>
              <p className="text-[10px] text-slate-500 sm:block hidden">مُطورة بدعم "موسوعة بوحلالة العلمية"</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Health flag / missing key alerting */}
            {healthStatus.checked && !healthStatus.hasApiKey && (
              <div className="flex items-center gap-1 bg-amber-950/30 border border-amber-900/60 text-amber-400 rounded-lg px-2.5 py-1 text-[10px] font-bold">
                <BadgeAlert className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline">مفتاح API مفقود، يرجى تهيئته في قائمة Secrets</span>
                <span className="md:hidden">مفتاح API مطلوب</span>
              </div>
            )}

            {/* Embed code button */}
            <button
              type="button"
              onClick={() => setIsEmbedModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-emerald-950/40 hover:text-emerald-300 transition-colors shadow-glow-sm cursor-pointer"
              title="تضمين في المدونة"
            >
              <Code className="h-3.5 w-3.5" />
              <span>تضمين بالمدونة</span>
            </button>

            {/* Config toggler on Mobile */}
            <button
              id="mobile-settings-btn"
              type="button"
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Suggestion prompt list at empty message stream states */}
        {messages.length === 1 && (
          <div className="px-6 pt-6 pb-2" dir="rtl">
            <div className="mx-auto max-w-3xl">
              <div className="flex items-center gap-1 text-xs font-semibold text-slate-400 mb-2">
                <Compass className="h-4 w-4 text-indigo-400" />
                <span>جرّب توجيه الأسئلة التالية لمساعدتك Zarra:</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SUGGESTIONS.map((s, idx) => (
                  <button
                    key={idx}
                    id={`suggestion-chip-${idx}`}
                    type="button"
                    onClick={() => {
                      setInputValue(s.prompt);
                      handleSendMessage(s.prompt);
                    }}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-850 bg-slate-900/30 p-3 text-right hover:bg-slate-900/60 hover:border-slate-800 transition-all cursor-pointer group"
                  >
                    <div className="mt-0.5 rounded-lg bg-slate-950 p-1.5 border border-slate-800/40 group-hover:scale-105 transition-transform shrink-0">
                      {getSuggestionIcon(s.icon)}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-200 group-hover:text-white transition-colors">
                        {s.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                        {s.prompt}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Chat Bubbles Feed area */}
        <ChatArea
          messages={messages}
          theme={settings.theme}
          onSpeak={(content) => speakMessage(`manual-${Date.now()}`, content)}
          isSpeaking={isSpeaking}
          speakingMsgId={speakingMsgId}
        />

        {/* Errors notifier */}
        {apiError && (
          <div className="mx-auto max-w-3xl w-full px-4 mb-2" dir="rtl">
            <div className="rounded-xl border border-red-950 bg-red-950/20 p-3.5 text-xs text-red-400 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">خطأ في الاتصال بالذكاء الاصطناعي:</p>
                <p className="mt-1 text-[11px] text-red-400/80 leading-relaxed">{apiError}</p>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Audio controls & input panel */}
        <div className="border-t border-slate-800 bg-slate-950/30 px-4 py-4 md:py-6 relative z-10">
          <div className="mx-auto max-w-3xl flex flex-col gap-4">
            
            {/* Visualizer center */}
            <div className="flex justify-center -mt-2 p-1">
              <Visualizer
                status={isListening ? "listening" : isSpeaking ? "speaking" : "idle"}
                onMicClick={toggleListening}
                disabled={isLoading}
              />
            </div>

            {/* Text input area and submit row */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="relative flex items-center bg-slate-900 border border-slate-800 rounded-2xl p-1.5 focus-within:border-slate-700 focus-within:ring-1 focus-within:ring-indigo-500/30 transition-all shadow-lg"
              dir="rtl"
            >
              {/* Type message container */}
              <input
                id="message-text-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  isListening
                    ? "جارٍ الاستماع إليك وتسجيل صوتك..."
                    : `اكتب سؤالك بلهجة ${DIALECTS.find((d) => d.value === settings.dialect)?.label || "الفصحى"} هنا...`
                }
                disabled={isListening || isLoading}
                className="flex-1 bg-transparent px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-0"
              />

              {/* Submit triggers */}
              <div className="flex items-center gap-1 px-1">
                {/* Send Button */}
                <button
                  id="send-message-btn"
                  type="submit"
                  disabled={isLoading || isListening || !inputValue.trim()}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all cursor-pointer ${
                    inputValue.trim()
                      ? "bg-indigo-600 font-bold text-white hover:bg-indigo-500 shadow-indigo-950/40"
                      : "bg-slate-800 text-slate-500 cursor-not-allowed"
                  }`}
                  title="إرسال السؤال"
                >
                  <Send className="h-4 w-4 scale-x-[-1]" />
                </button>
              </div>
            </form>

            {/* Bottom active dialects status */}
            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1" dir="rtl">
              <div className="flex items-center gap-1">
                <span>اللهجة النشطة:</span>
                <span className="font-bold text-slate-300">
                  {DIALECTS.find((d) => d.value === settings.dialect)?.flag}{" "}
                  {DIALECTS.find((d) => d.value === settings.dialect)?.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isLoading ? "bg-indigo-400" : "bg-emerald-400"}`} />
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${isLoading ? "bg-indigo-500" : "bg-emerald-500"}`} />
                </span>
                <span>{isLoading ? "Zarra تفكر..." : "الخادم متصل وجاهز"}</span>
              </div>
            </div>

          </div>
        </div>

        {/* Mobile Settings overlay */}
        {isSettingsOpen && (
          <div className="md:hidden fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-sm max-h-[85vh] overflow-y-auto rounded-3xl border border-slate-800 bg-slate-900 p-1 relative shadow-2xl">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="absolute left-4 top-4 rounded-xl border border-slate-800 p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                title="إغلاق الإعدادات"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="p-4 pt-10">
                <SettingsPanel
                  settings={settings}
                  onChange={setSettings}
                  onClearHistory={clearChatHistory}
                />
              </div>
            </div>
          </div>
        )}

        {/* Blog Embed Configuration Overlay Modal */}
        {isEmbedModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4" dir="rtl">
            <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-800 bg-slate-900 p-6 relative shadow-2xl space-y-5">
              
              {/* Close Button top-left in RTL */}
              <button
                type="button"
                onClick={() => setIsEmbedModalOpen(false)}
                className="absolute left-4 top-4 rounded-xl border border-slate-800 p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                title="إغلاق التضمين"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Title Header with custom Code icon */}
              <div className="flex items-start gap-3 mt-2 pr-4 sm:pr-0">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 shrink-0">
                  <Code className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base md:text-lg font-bold text-slate-100 leading-tight">تركيب كود المساعد الذكي زارا في مدونتك</h3>
                  <p className="text-xs text-slate-400 mt-1">انسخ الكود بالأسفل وضعه في أي مكان يناسبك من قالب المظهر أو بمحرر المقالات.</p>
                </div>
              </div>

              {/* Code display Container with Copy option */}
              <div className="space-y-2">
                <label className="text-xs font-bold block text-slate-300">كود الـ iframe الكامل لمدونات بلوجر و ووردبريس:</label>
                <div className="bg-slate-950 border border-slate-850 p-4 rounded-2xl text-left select-all font-mono text-xs text-emerald-400 break-all leading-relaxed whitespace-pre-wrap relative pr-12 shadow-inner">
                  <code>{`<iframe src="${typeof window !== "undefined" ? window.location.origin : "https://zarra-ai.example.com"}" width="100%" height="600" style="border:none; border-radius:12px; box-shadow: 0 8px 24px rgba(0,0,0,0.15);" allow="microphone" title="زارا - المساعدة الذكية"></iframe>`}</code>
                  <button
                    onClick={handleCopyEmbedCode}
                    className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${
                      copied
                        ? "bg-emerald-950/60 border-emerald-500 text-emerald-400 shadow-glow-sm"
                        : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850 hover:text-white"
                    }`}
                    title="انسخ كود iframe"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* User steps & Guidance */}
              <div className="space-y-3 text-xs text-slate-400 bg-slate-950/30 p-4 rounded-xlg border border-slate-800/60 leading-relaxed">
                <h4 className="font-bold text-slate-200 flex items-center gap-1">
                  <span>🛠️</span>
                  <span>دليل التركيب السريع:</span>
                </h4>
                
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-900/40 text-[10px] font-bold text-indigo-300">أ</span>
                    <p>
                      <strong>منصة بلوجر (Blogger):</strong> من لوحة التحكم، اذهب لـ <strong>التنسيق</strong> &gt; <strong>إضافة أداة</strong> &gt; اختر <strong>HTML/JavaScript</strong> &gt; الصق الكود داخل خانة <strong>المحتوى</strong> ثم احفظ الأداة.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-900/40 text-[10px] font-bold text-indigo-300">ب</span>
                    <p>
                      <strong>منصة ووردبريس (WordPress):</strong> أثناء كتابة مقال جديد أو صيانة صفحة، انقر على زر إضافة كتل <strong>(+)</strong> &gt; ابحث عن <strong>HTML مخصص (Custom HTML)</strong> &gt; ألصق الكود واضغط نشر.
                    </p>
                  </div>

                  <div className="flex items-start gap-1 p-2 bg-amber-950/20 rounded-lg border border-amber-900/40 text-amber-300 text-[11px]">
                    <span className="text-amber-400 font-bold">💡 ملاحظة هامة:</span>
                    <p>
                      تأكد أن موقعك أو مدونتك تخدم بروتوكول <strong>HTTPS</strong> الآمن، حيث تشترط متصفحات الويب تشفير الاتصال والشهادة الآمنة للسماح للمستخدم بتشغيل الميكروفون والإدخال الصوتي.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Close/Success button row */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEmbedModalOpen(false)}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-400 hover:text-white transition-all cursor-pointer active:scale-95"
                >
                  إغلاق النافذة
                </button>
                <button
                  type="button"
                  onClick={handleCopyEmbedCode}
                  className={`flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white transition-all active:scale-95 cursor-pointer shadow-lg ${
                    copied
                      ? "bg-emerald-600 shadow-emerald-950/50"
                      : "bg-indigo-600 hover:bg-indigo-500 shadow-indigo-950/50"
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>تم نسخ الكود!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>نسخ كود التركيب الكامل</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>
        )}

      </main>

    </div>
  );
}
