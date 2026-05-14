"use client";

export type AppTab = "today" | "calendar" | "tasks" | "chat";

const tabs: { id: AppTab; label: string }[] = [
  { id: "today", label: "היום" },
  { id: "calendar", label: "יומן" },
  { id: "tasks", label: "משימות" },
  { id: "chat", label: "צ׳אט" },
];

export function NavBar({
  active,
  onChange,
}: {
  active: AppTab;
  onChange: (t: AppTab) => void;
}) {
  return (
    <nav className="fixed bottom-0 left-1/2 z-40 w-full max-w-app -translate-x-1/2 border-t border-zinc-800/80 bg-bg/90 px-2 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 backdrop-blur-md">
      <div className="mx-auto flex max-w-app items-stretch justify-between gap-1">
        {tabs.map((t) => {
          const isActive = active === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              className={`relative flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-xs transition ${
                isActive ? "text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {isActive && (
                <span className="absolute inset-x-3 top-1 h-6 rounded-xl bg-accent/15 shadow-glow-sm" />
              )}
              <span className="relative z-10 font-medium">{t.label}</span>
              {isActive && <span className="relative z-10 h-1 w-1 rounded-full bg-accent shadow-glow" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
