"use client";

import { useEffect, useMemo } from "react";
import { catMeta, type Take } from "@/lib/supabase";
import FollowCard from "@/components/FollowCard";

/** Slide-out drawer on the home page: live top 10 + follow card. The map stays usable behind it. */
export default function TopRoastsPanel({
  open,
  onClose,
  takes,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  takes: Take[];
  onPick: (t: Take) => void;
}) {
  const top = useMemo(
    () =>
      [...takes]
        .sort((a, b) => b.vote_count - a.vote_count || a.created_at.localeCompare(b.created_at))
        .slice(0, 10),
    [takes]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <aside
      aria-label="Top 10 roasts"
      aria-hidden={!open}
      inert={!open}
      className={`absolute bottom-0 right-0 top-0 z-20 flex w-[88%] max-w-[400px] flex-col border-l border-line bg-side shadow-2xl transition-transform duration-300 ease-out ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
    >
      <div className="flex items-center justify-between p-4 pb-2">
        <h2 className="text-xl font-bold">🏆 Top 10 roasts</h2>
        <button
          onClick={onClose}
          aria-label="Close top roasts"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-field text-lg font-bold text-muted hover:text-fg"
        >
          ✕
        </button>
      </div>
      <p className="px-4 text-xs text-muted">Live. Tap one to see it on the map and vote.</p>

      <ol className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto px-2">
        {top.length === 0 && <li className="px-2 text-muted">No roasts yet. Be the first!</li>}
        {top.map((t, i) => {
          const c = catMeta(t.category);
          return (
            <li key={t.id}>
              <button
                onClick={() => onPick(t)}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-field"
              >
                <span className="w-5 text-right font-black text-muted">{i + 1}</span>
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                  style={{ background: c.color }}
                >
                  {c.emoji}
                </span>
                <span className="line-clamp-2 flex-1 text-sm leading-snug">{t.body}</span>
                <span className="shrink-0 rounded-full bg-orange-500/20 px-2 py-1 text-sm font-bold text-orange-400">
                  {t.vote_count}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="space-y-3 border-t border-line p-4">
        <FollowCard className="flex" />
        <a href="/screen" className="block text-center text-xs font-semibold text-muted underline hover:text-fg">
          Open the full big screen ↗
        </a>
      </div>
    </aside>
  );
}
