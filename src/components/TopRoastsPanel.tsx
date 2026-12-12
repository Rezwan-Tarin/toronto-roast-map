"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { catMeta, type Take } from "@/lib/supabase";
import { SITE_URL } from "@/lib/config";
import FollowCard from "@/components/FollowCard";

type Summary = { summary: string; themes: string[] };

/**
 * Everything the old big screen had, in one closable panel over the map:
 * stats, "State of Toronto" verdict, live top 10, how to play + QR, follow card.
 */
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
  const totalVotes = takes.reduce((n, t) => n + t.vote_count, 0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <aside
      aria-label="Top roasts"
      aria-hidden={!open}
      inert={!open}
      className={`absolute bottom-0 right-0 top-0 z-20 flex w-full flex-col border-l border-line bg-side shadow-2xl transition-transform duration-300 ease-out sm:w-[440px] ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
    >
      {/* header */}
      <div className="flex items-center justify-between gap-3 border-b border-line p-4">
        <div>
          <h2 className="text-xl font-black">🔥 Toronto Roast Map</h2>
          <p className="text-xs text-muted">
            <b className="text-fg">{takes.length}</b> roasts · <b className="text-fg">{totalVotes}</b> votes · live
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close panel"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-field text-lg font-bold text-muted hover:text-fg"
        >
          ✕
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        <Verdict disabled={takes.length === 0} />

        {/* top 10 */}
        <section>
          <h3 className="text-lg font-bold">🏆 Top 10 roasts</h3>
          <p className="text-xs text-muted">Tap one to see it on the map and vote.</p>
          <ol className="mt-2 space-y-1">
            {top.length === 0 && <li className="text-muted">No roasts yet. Be the first!</li>}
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
        </section>

        {/* how to play + QR */}
        <section className="rounded-2xl bg-white p-4 text-black">
          <p className="text-lg font-black leading-tight">📱 Play along</p>
          <div className="mt-3 flex items-center gap-4">
            <QRCodeSVG value={SITE_URL} size={112} className="hidden shrink-0 sm:block" />
            <ol className="space-y-2 text-sm leading-snug">
              <li>
                <b className="text-orange-600">1.</b> Scan the code or open <b>{SITE_URL.replace(/^https?:\/\//, "")}</b>. No signup.
              </li>
              <li>
                <b className="text-orange-600">2.</b> Tap <b>＋ Add a roast</b> and complain about Toronto.
              </li>
              <li>
                <b className="text-orange-600">3.</b> Tap a pin and hit <b>Agree</b>. The best roasts rise to the top 10.
              </li>
            </ol>
          </div>
        </section>

        <FollowCard className="flex" />
      </div>
    </aside>
  );
}

/** "State of Toronto" verdict: button, result, closable with ✕, Escape or a click outside. */
function Verdict({ disabled }: { disabled: boolean }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);

  const run = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/summary", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Summary failed");
      setSummary(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Summary failed");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!summary) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setSummary(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setSummary(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [summary]);

  return (
    <section ref={ref} className="rounded-2xl bg-panel p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-black leading-tight">🔥 State of Toronto, tonight</h3>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={run}
            disabled={busy || disabled}
            className="rounded-full bg-orange-500 px-4 py-2 text-sm font-bold text-black disabled:opacity-50"
          >
            {busy ? "Roasting…" : summary ? "Refresh" : "Roast the city"}
          </button>
          {summary && (
            <button
              onClick={() => setSummary(null)}
              aria-label="Close verdict"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-field text-lg font-bold text-muted hover:text-fg"
            >
              ✕
            </button>
          )}
        </div>
      </div>
      {summary ? (
        <div key={summary.summary} className="banner-in mt-3 space-y-3">
          <p className="leading-relaxed text-fg">{summary.summary}</p>
          <div className="flex flex-wrap gap-2">
            {summary.themes.map((t, i) => (
              <span key={i} className="rounded-full bg-field px-3 py-1 text-xs font-semibold">
                #{i + 1} {t}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">{error ?? "Hit the button for tonight's verdict on the city."}</p>
      )}
    </section>
  );
}
