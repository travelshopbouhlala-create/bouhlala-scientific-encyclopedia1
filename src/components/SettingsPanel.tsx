import React from "react";
import { AppSettings, ThemeType } from "../types";
import { DIALECTS, LANGUAGES } from "../data";
import { Settings, Volume2, Globe, Heart, Shield, HelpCircle } from "lucide-react";

interface SettingsPanelProps {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  onClearHistory: () => void;
}

export default function SettingsPanel({
  settings,
  onChange,
  onClearHistory,
}: SettingsPanelProps) {
  const updateSetting = <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    onChange({ ...settings, [key]: value });
  };

  const themes: { value: ThemeType; label: string; bg: string; text: string }[] = [
    { value: "cosmic", label: "الكوني الغامق", bg: "bg-slate-950 border-indigo-500", text: "text-indigo-400" },
    { value: "emerald", label: "الزمردي الراقي", bg: "bg-zinc-950 border-emerald-500", text: "text-emerald-400" },
    { value: "amber", label: "الذهبي العريق", bg: "bg-stone-950 border-amber-500", text: "text-amber-400" },
    { value: "indigo", label: "الكحلي الهادئ", bg: "bg-slate-900 border-sky-500", text: "text-sky-400" },
  ];

  return (
    <div className="flex flex-col gap-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
        <Settings className="h-5 w-5 text-indigo-400 animate-spin-slow" />
        <h2 className="text-lg font-bold text-slate-100">إعدادات المساعدة Zarra</h2>
      </div>

      {/* Select Language */}
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-1.5 text-sm font-medium text-slate-300">
          <Globe className="h-4 w-4 text-indigo-400/80" />
          لغة النظام
        </label>
        <div className="grid grid-cols-3 gap-2">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.value}
              type="button"
              id={`lang-btn-${lang.value}`}
              onClick={() => updateSetting("language", lang.value)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold border transition-all duration-300 cursor-pointer ${
                settings.language === lang.value
                  ? "bg-indigo-500/10 border-indigo-500 text-indigo-300 shadow-md shadow-indigo-950/40"
                  : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-300"
              }`}
            >
              {lang.nativeLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Select Dialect */}
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-1.5 text-sm font-medium text-slate-300">
          <Heart className="h-4 w-4 text-rose-400/80" />
          اللهجة المفضلة للتفاعل
        </label>
        <select
          id="dialect-select"
          value={settings.dialect}
          onChange={(e) => updateSetting("dialect", e.target.value)}
          className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          {DIALECTS.map((dial) => (
            <option key={dial.value} value={dial.value}>
              {dial.flag} {dial.label}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-slate-500 leading-relaxed italic">
          {DIALECTS.find((d) => d.value === settings.dialect)?.description}
        </p>
      </div>

      {/* Speech Settings */}
      <div className="flex flex-col gap-3 border-t border-slate-800/80 pt-4">
        <label className="flex items-center gap-1.5 text-sm font-medium text-slate-300">
          <Volume2 className="h-4 w-4 text-emerald-400/80" />
          النطق التلقائي والصوت
        </label>

        {/* Speak Outtoggle */}
        <div className="flex items-center justify-between rounded-lg bg-slate-950/40 p-2.5 border border-slate-800/50">
          <span className="text-xs text-slate-300 font-medium">نطق إجابات Zarra تلقائياً</span>
          <button
            id="voice-toggle-btn"
            type="button"
            onClick={() => updateSetting("voiceEnabled", !settings.voiceEnabled)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              settings.voiceEnabled ? "bg-emerald-500" : "bg-slate-700"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                settings.voiceEnabled ? "translate-x-4 bg-white" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* Voice engine selection */}
        {settings.voiceEnabled && (
          <div className="flex flex-col gap-1.5 bg-slate-950/30 p-2.5 rounded-lg border border-slate-800/40">
            <span className="text-[11px] text-slate-400 font-medium">محرك التحويل الصوتي:</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="voice-provider-gemini"
                onClick={() => updateSetting("voiceProvider", "gemini")}
                className={`rounded px-2 py-1.5 text-[10px] font-bold border transition-all duration-200 cursor-pointer ${
                  settings.voiceProvider === "gemini"
                    ? "bg-emerald-500/10 border-emerald-500 text-emerald-300"
                    : "border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700"
                }`}
              >
                Zephyr (Gemini Cloud)
              </button>
              <button
                type="button"
                id="voice-provider-browser"
                onClick={() => updateSetting("voiceProvider", "browser")}
                className={`rounded px-2 py-1.5 text-[10px] font-bold border transition-all duration-200 cursor-pointer ${
                  settings.voiceProvider === "browser"
                    ? "bg-indigo-500/10 border-indigo-500 text-indigo-300"
                    : "border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700"
                }`}
              >
                المتصفح المحلي
              </button>
            </div>
            <p className="text-[10px] text-slate-550 leading-normal italic text-slate-500">
              * محرك Zephyr السحابي يوفر صوتاً طبيعياً فائق الجودة مدمجاً بذكاء.
            </p>
          </div>
        )}
      </div>

      {/* Visual Accent Selection */}
      <div className="flex flex-col gap-2 border-t border-slate-800/80 pt-4">
        <label className="text-sm font-medium text-slate-300">تخصيص المظهر</label>
        <div className="grid grid-cols-2 gap-2">
          {themes.map((t) => (
            <button
              key={t.value}
              id={`theme-btn-${t.value}`}
              type="button"
              onClick={() => updateSetting("theme", t.value)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-300 cursor-pointer ${
                settings.theme === t.value
                  ? "bg-slate-950 border-2 " + t.text
                  : "border-slate-800 bg-slate-950/30 text-slate-500 hover:text-slate-300"
              }`}
            >
              <span className={`inline-block h-2.5 w-2.5 rounded-full ${t.value === "cosmic" ? "bg-indigo-500" : t.value === "emerald" ? "bg-emerald-500" : t.value === "amber" ? "bg-amber-500" : "bg-sky-500"}`} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Developer and platform details */}
      <div className="mt-2 rounded-lg bg-indigo-950/20 p-3 text-xs border border-indigo-950/60 flex flex-col gap-1.5">
        <div className="flex items-center gap-1 font-semibold text-indigo-300">
          <Shield className="h-4 w-4" />
          <span>مطور البرمجة:</span>
        </div>
        <p className="text-slate-300 text-[11px] leading-relaxed">
          تمت برمجة Zarra وتطويرها بعناية فائقة بواسطة سيدي المحترم <span className="font-bold text-slate-100">بوحلالة محمد</span> لدعم المعرفة الفائقة.
        </p>
      </div>

      {/* Actions */}
      <button
        id="clear-chat-btn"
        type="button"
        onClick={onClearHistory}
        className="mt-2 w-full rounded-lg border border-red-950 bg-red-950/10 py-2 text-xs font-semibold text-red-400 hover:bg-red-950/30 hover:text-red-300 transition-colors cursor-pointer"
      >
        مسح سجل المحادثة
      </button>
    </div>
  );
}
