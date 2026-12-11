"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { catMeta } from "@/lib/supabase";
import { useTakes } from "@/lib/useTakes";
import ThemeToggle from "@/components/ThemeToggle";
import FollowCard from "@/components/FollowCard";
import { SITE_URL } from "@/lib/config";

const TakeMap = dynamic(() => import("@/components/TakeMap"), { ssr: false });

const MAX_ROW_H = 58;
const MIN_ROW_H = 30;

type Summary = { summary: string; themes: string[] };

export default function Screen() {
  const { takes, fresh } = useTakes();
  const boardRef = useRef<HTMLDivElement>(null);
  const [rowH, setRowH] = useState(MAX_ROW_H);

  // fit 10 rows into whatever height is left above the QR card
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setRowH(Math.max(MIN_ROW_H, Math.min(MAX_ROW_H, Math.floor(el.clientHeight / 10))))
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const joinUrl = SITE_URL;
  const [summary, setSummary] = useState<Summary | null>(null);
  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const top = useMemo(
    () =>
      [...takes]
        .sort((a, b) => b.vote_count - a.vote_count || a.created_at.localeCompare(b.created_at))
        .slice(0, 10),
    [takes]
  );

  // stable render order (by id) + rank-based transform = smooth animated re-sort
  const rankOf = useMemo(() => new Map(top.map((t, i) => [t.id, i])), [top]);
  const stable = useMemo(() => [...top].sort((a, b) => a.id.localeCompare(b.id)), [top]);

  const totalVotes = takes.reduce((n, t) => n + t.vote_count, 0);

  // close the verdict with the X, Escape, or a click anywhere outside the banner
  const bannerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!summary) return;
    const onDown = (e: PointerEvent) => {
      if (bannerRef.current && !bannerRef.current.contains(e.target as Node)) setSummary(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSummary(null);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [summary]);

  const summarize = useCallback(async () => {
    setSummarizing(true);
    setSummaryError(null);
    try {
      const res = await fetch("/api/summary", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Summary failed");
      setSummary(json);
    } catch (e) {
      setSummaryError(e instanceof Error ? e.message : "Summary failed");
    } finally {
      setSummarizing(false);
    }
  }, []);

  return (
    <main className="fixed inset-0 flex flex-col overflow-y-auto bg-bg lg:flex-row lg:overflow-hidden">
      {/* map */}
      <div className="relative h-[55vh] shrink-0 lg:h-auto lg:flex-1">
        <TakeMap takes={takes} fresh={fresh} scale={1.4} />

        {/* AI banner */}
        <div className="pointer-events-none absolute inset-x-0 top-0 p-3 pr-16 lg:p-6 lg:pr-20">
          <div ref={bannerRef} className="pointer-events-auto max-w-3xl rounded-2xl bg-panel p-3 backdrop-blur lg:p-5">
            <div className="flex items-center justify-between gap-4">
              <h1 className="text-lg font-black tracking-tight lg:text-3xl">🔥 State of Toronto, tonight</h1>
              <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={summarize}
                disabled={summarizing || takes.length === 0}
                className="shrink-0 rounded-full bg-orange-500 px-4 py-2 text-sm font-bold text-black disabled:opacity-50"
              >
                {summarizing ? "Roasting…" : summary ? "Refresh" : "Roast the city"}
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
                <p className="text-lg leading-relaxed text-fg">{summary.summary}</p>
                <div className="flex flex-wrap gap-2">
                  {summary.themes.map((t, i) => (
                    <span key={i} className="rounded-full bg-field px-3 py-1 text-sm font-semibold">
                      #{i + 1} {t}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-2 hidden text-muted lg:block">
                {summaryError ?? "Drop some roasts, then hit the button for tonight's verdict."}
              </p>
            )}
          </div>
        </div>

        {/* stats */}
        <div className="absolute bottom-3 left-3 flex gap-3 lg:bottom-6 lg:left-6">
          <Stat label="roasts" value={takes.length} />
          <Stat label="votes" value={totalVotes} />
        </div>
        <FollowCard className="absolute bottom-10 right-6 hidden lg:flex" />
        <ThemeToggle className="absolute right-3 top-3 lg:right-6 lg:top-6" />
      </div>

      {/* sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-t border-line bg-side p-4 lg:w-[420px] lg:border-l lg:border-t-0 lg:p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">🏆 Top 10 roasts</h2>
          <a href="/" className="rounded-full bg-orange-500 px-3 py-1.5 text-sm font-bold text-black lg:hidden">＋ Add a roast</a>
        </div>
        <div ref={boardRef} className="relative h-[580px] shrink-0 overflow-hidden lg:h-auto lg:min-h-0 lg:flex-1">
          {top.length === 0 && <p className="text-muted">No roasts yet. Scan the code and be first.</p>}
          {stable.map((t) => {
            const rank = rankOf.get(t.id)!;
            const c = catMeta(t.category);
            return (
              <div
                key={t.id}
                className="absolute inset-x-0 flex items-center gap-3 rounded-xl px-2 transition-transform duration-700 ease-out"
                style={{ height: rowH - 6, transform: `translateY(${rank * rowH}px)` }}
              >
                <span className="w-6 text-right text-lg font-black text-muted">{rank + 1}</span>
                <span
                  className="flex shrink-0 items-center justify-center rounded-full text-base"
                  style={{ background: c.color, width: Math.min(36, rowH - 10), height: Math.min(36, rowH - 10) }}
                >
                  {c.emoji}
                </span>
                <p className={`${rowH < 52 ? "line-clamp-1" : "line-clamp-2"} flex-1 text-sm leading-snug`}>{t.body}</p>
                <span className="shrink-0 rounded-full bg-orange-500/20 px-2 py-1 text-sm font-bold text-orange-400">
                  {t.vote_count}
                </span>
              </div>
            );
          })}
        </div>

        {/* join + how to play */}
        <div className="mt-4 hidden rounded-2xl bg-white p-4 text-black lg:block">
          <p className="text-xl font-black leading-tight">📱 Play along: scan with your phone camera</p>
          <div className="mt-3 flex items-center gap-4">
            {joinUrl && <QRCodeSVG value={joinUrl} size={132} className="shrink-0" />}
            <ol className="space-y-2 text-sm leading-snug">
              <li>
                <b className="text-orange-600">1.</b> Scan the code. You're in, no signup.
              </li>
              <li>
                <b className="text-orange-600">2.</b> Tap <b>＋ Add a roast</b> and complain about Toronto.
              </li>
              <li>
                <b className="text-orange-600">3.</b> Tap a pin and hit <b>Agree</b>. Top roasts land here.
              </li>
            </ol>
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            No camera? Go to <b className="text-black">{joinUrl.replace(/^https?:\/\//, "")}</b>
          </p>
        </div>
      </aside>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-panel px-5 py-3 backdrop-blur">
      <div className="text-3xl font-black tabular-nums">{value}</div>
      <div className="text-xs uppercase tracking-widest text-muted">{label}</div>
    </div>
  );
}
