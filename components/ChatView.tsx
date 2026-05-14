"use client";

import { useRef, useState } from "react";
import type { ChatMessage } from "@/lib/types";

const QUICK_ACTIONS = [
  { label: "תכנן לי את היום", text: "תכנן לי את היום לפי האירועים והמשימות שיש לי. תן סדר עדיפויות וחלונות זמן." },
  { label: "מה הכי דחוף?", text: "מה הכי דחוף שאני צריך לטפל בו עכשיו לפי היומן והמשימות?" },
  { label: "פוקוס 2 שעות", text: "הצע לי תוכנית פוקוס לשעתיים הקרובות כולל משימה אחת ראשית ומשנית." },
  { label: "סיכום אירועים", text: "תן סיכום קצר של האירועים החשובים להמשך היום והשבוע." },
];

export function ChatView({
  displayName,
  messages,
  onMessagesChange,
  context,
  onAfterCalendarTool,
}: {
  displayName: string;
  messages: ChatMessage[];
  onMessagesChange: (m: ChatMessage[]) => void;
  context: string;
  onAfterCalendarTool: () => void;
}) {
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const next: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    onMessagesChange(next);
    setInput("");
    setStreaming(true);

    let assistant = "";
    onMessagesChange([...next, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next,
          context,
        }),
      });
      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => "");
        throw new Error(errText || res.statusText);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assistant += decoder.decode(value, { stream: true });
        onMessagesChange([...next, { role: "assistant", content: assistant }]);
      }
      onAfterCalendarTool();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "שגיאה";
      onMessagesChange([
        ...next,
        { role: "assistant", content: `לא הצלחתי להשלים את התשובה: ${msg}` },
      ]);
    } finally {
      setStreaming(false);
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="flex h-[calc(100dvh-200px)] min-h-[420px] flex-col gap-3 animate-fade-in">
      <div className="flex flex-wrap gap-2">
        {QUICK_ACTIONS.map((a) => (
          <button
            key={a.label}
            type="button"
            disabled={streaming}
            onClick={() => void send(a.text)}
            className="rounded-full border border-zinc-700/80 bg-surface/80 px-3 py-1.5 text-[11px] text-zinc-200 transition hover:border-accent/50 hover:text-white disabled:opacity-50"
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="scroll-thin flex flex-1 flex-col gap-3 overflow-y-auto rounded-3xl border border-zinc-800/80 bg-surface/80 p-3">
        {messages.length === 0 && (
          <p className="text-center text-sm text-zinc-500">
            שלום {displayName} — איך אפשר לעזור? אפשר לבקש תכנון יום, עדכון אירוע ביומן, או סדר עדיפויות.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[92%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
              m.role === "user"
                ? "self-end bg-accent/15 text-zinc-100"
                : "self-start border border-zinc-800/60 bg-bg/50 text-zinc-100"
            }`}
          >
            <p className="whitespace-pre-wrap">{m.content}</p>
          </div>
        ))}
        {streaming && (
          <div className="ml-auto flex items-center gap-2 text-xs text-zinc-500">
            <span className="glow-dot h-1.5 w-1.5" />
            חושב…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="rounded-3xl border border-zinc-800/80 bg-surface/90 p-2">
        <textarea
          dir="rtl"
          rows={3}
          value={input}
          disabled={streaming}
          onChange={(e) => setInput(e.target.value)}
          placeholder="כתוב הודעה…"
          className="w-full resize-none bg-transparent px-2 py-1 text-sm text-white outline-none placeholder:text-zinc-600"
        />
        <div className="flex justify-end px-1 pb-1">
          <button
            type="button"
            disabled={streaming || !input.trim()}
            onClick={() => void send(input)}
            className="rounded-2xl bg-accent px-4 py-2 text-xs font-semibold text-white shadow-glow transition hover:opacity-95 disabled:opacity-40"
          >
            שלח
          </button>
        </div>
      </div>
    </section>
  );
}
