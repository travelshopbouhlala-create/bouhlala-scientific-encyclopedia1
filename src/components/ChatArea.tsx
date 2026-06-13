import React, { useRef, useEffect } from "react";
import Markdown from "react-markdown";
import { Message, ThemeType } from "../types";
import { Volume2, Play, Circle, User, Bot, Sparkles, Copy, Check } from "lucide-react";

interface ChatAreaProps {
  messages: Message[];
  theme: ThemeType;
  onSpeak: (content: string) => void;
  isSpeaking: boolean;
  speakingMsgId: string | null;
}

export default function ChatArea({
  messages,
  theme,
  onSpeak,
  isSpeaking,
  speakingMsgId,
}: ChatAreaProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getThemeColorClass = (role: "user" | "assistant") => {
    if (role === "user") {
      switch (theme) {
        case "emerald":
          return "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30";
        case "amber":
          return "bg-amber-600 hover:bg-amber-500 text-stone-950 shadow-amber-900/30 font-semibold";
        case "indigo":
          return "bg-sky-600 hover:bg-sky-500 text-white shadow-sky-900/30";
        case "cosmic":
        default:
          return "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-900/40";
      }
    } else {
      return "bg-slate-900/80 border border-slate-800 text-slate-100 shadow-slate-950/20";
    }
  };

  const getThemeTextClass = () => {
    switch (theme) {
      case "emerald":
        return "text-emerald-400";
      case "amber":
        return "text-amber-400";
      case "indigo":
        return "text-sky-400";
      case "cosmic":
      default:
        return "text-indigo-400";
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const isCurrentSpeaking = isSpeaking && speakingMsgId === msg.id;

          return (
            <div
              key={msg.id}
              id={`msg-container-${msg.id}`}
              className={`flex w-full flex-col gap-1.5 ${isUser ? "items-start" : "items-end"}`}
              dir="rtl"
            >
              {/* Header Info (Sender Name, time, status) */}
              <div className={`flex items-center gap-2 px-1 text-[11px] font-medium text-slate-500 ${isUser ? "flex-row" : "flex-row-reverse"}`}>
                {isUser ? (
                  <>
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-slate-300">
                      <User className="h-3 w-3" />
                    </div>
                    <span>أنت</span>
                  </>
                ) : (
                  <>
                    <div className={`flex h-5 w-5 items-center justify-center rounded-full bg-slate-950 text-indigo-400 border border-indigo-500/20 shadow-glow`}>
                      <Bot className="h-3 w-3" />
                    </div>
                    <span className={`font-semibold ${getThemeTextClass()}`}>Zarra</span>
                    <Sparkles className="h-3 w-3 text-amber-400/80 animate-pulse" />
                  </>
                )}
                <span className="text-[10px] text-slate-600">•</span>
                <span>{msg.timestamp}</span>
              </div>

              {/* Speech Bubble Card */}
              <div
                className={`relative max-w-[85%] rounded-2xl px-4 py-3 leading-relaxed text-sm shadow-md transition-all duration-300 ${getThemeColorClass(
                  msg.role
                )}`}
              >
                {/* Voice play button for assistant messages */}
                {!isUser && (
                  <div className="absolute left-2 top-2 flex items-center gap-1">
                    {/* Copy Button */}
                    <button
                      type="button"
                      onClick={() => copyToClipboard(msg.id, msg.content)}
                      className="rounded-lg p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors cursor-pointer"
                      title="نسخ النص"
                    >
                      {copiedId === msg.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {/* Speaker Play Button */}
                    <button
                      type="button"
                      id={`speak-btn-${msg.id}`}
                      onClick={() => onSpeak(msg.content)}
                      className={`rounded-lg p-1 transition-all duration-300 cursor-pointer ${
                        isCurrentSpeaking
                          ? "bg-emerald-500/20 text-emerald-400 animate-pulse"
                          : "text-slate-500 hover:bg-slate-800 hover:text-slate-300"
                      }`}
                      title="استمع للإجابة بصوت Zephyr"
                    >
                      <Volume2 className={`h-3.5 w-3.5 ${isCurrentSpeaking ? "scale-110" : ""}`} />
                    </button>
                  </div>
                )}

                {/* Content rendering */}
                <div className={`${!isUser ? "pl-8 pt-2" : ""} markdown-body select-text`}>
                  {isUser ? (
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  ) : (
                    <Markdown
                      components={{
                        // Custom styled links for grounding outputs
                        a: ({ node, ...props }) => (
                          <a
                            {...props}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-400 hover:text-indigo-300 underline font-medium break-all"
                          />
                        ),
                        p: ({ node, ...props }) => <p className="mb-2 last:mb-0 break-words leading-relaxed" {...props} />,
                        ul: ({ node, ...props }) => <ul className="list-disc list-inside mr-2 mb-2 flex flex-col gap-1 text-slate-300" {...props} />,
                        ol: ({ node, ...props }) => <ol className="list-decimal list-inside mr-2 mb-2 flex flex-col gap-1 text-slate-300" {...props} />,
                        li: ({ node, ...props }) => <li className="pl-1 text-slate-300" {...props} />,
                        code: ({ node, ...props }) => (
                          <code
                            className="bg-slate-950 text-emerald-400 px-1.5 py-0.5 rounded text-xs font-mono select-all inline-block border border-slate-850"
                            {...props}
                          />
                        ),
                        pre: ({ node, ...props }) => (
                          <pre
                            className="bg-slate-950 text-slate-200 p-3 rounded-lg overflow-x-auto text-xs font-mono my-2 border border-slate-800/80 shadow-inner select-all"
                            {...props}
                          />
                        ),
                        strong: ({ node, ...props }) => <strong className="font-bold text-slate-50" {...props} />,
                        blockquote: ({ node, ...props }) => (
                          <blockquote
                            className="border-r-4 border-indigo-500/60 pr-3 my-2 text-slate-400 italic bg-indigo-950/10 py-1"
                            {...props}
                          />
                        ),
                      }}
                    >
                      {msg.content}
                    </Markdown>
                  )}
                </div>

                {/* Sub info about Dialect or speech badge */}
                {!isUser && msg.dialect && msg.dialect !== "standard" && (
                  <div className="mt-2.5 flex items-center justify-end border-t border-slate-800/80 pt-1.5">
                    <span className="rounded bg-slate-950 px-1.5 py-0.5 text-[9px] font-medium text-slate-550 border border-slate-850 select-none">
                      منطوق بلهجة {msg.dialect}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
