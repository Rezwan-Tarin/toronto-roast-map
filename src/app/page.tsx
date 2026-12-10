"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { CATEGORIES, catMeta, ensureUser, supabase, type Category, type Take } from "@/lib/supabase";
import { useTakes } from "@/lib/useTakes";
import ThemeToggle from "@/components/ThemeToggle";

const TakeMap = dynamic(() => import("@/components/TakeMap"), { ssr: false });

export default function Home() {
  const { takes, fresh, loading } = useTakes();
  const [userId, setUserId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [myVotes, setMyVotes] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState<{ lat: number; lng: number } | null>(null);
  const [selected, setSelected] = useState<Take | null>(null);
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<Category>("transit");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    ensureUser()
      .then(async (id) => {
        setUserId(id);
        const { data } = await supabase.from("votes").select("take_id").eq("user_id", id);
        if (data) setMyVotes(new Set(data.map((v) => v.take_id as string)));
      })
      .catch((e) => setAuthError(e?.message ?? "Could not sign in"));
  }, []);

  // keep the open take in sync with realtime vote counts
  const live = selected ? takes.find((t) => t.id === selected.id) ?? selected : null;

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  async function submit() {
    if (!draft || !body.trim() || !userId) return;
    setBusy(true);
    const { error } = await supabase
      .from("takes")
      .insert({ body: body.trim(), category, lat: draft.lat, lng: draft.lng });
    setBusy(false);
    if (error) return flash(error.message.includes("Max 5") ? "Max 5 takes each. Go vote instead!" : error.message);
    setDraft(null);
    setBody("");
    flash("Roast dropped 🔥");
  }

  async function toggleVote(t: Take) {
    if (!userId) return;
    const voted = myVotes.has(t.id);
    const next = new Set(myVotes);
    if (voted) next.delete(t.id);
    else next.add(t.id);
    setMyVotes(next); // optimistic
    const { error } = voted
      ? await supabase.from("votes").delete().eq("take_id", t.id).eq("user_id", userId)
      : await supabase.from("votes").insert({ take_id: t.id });
    if (error) {
      setMyVotes(myVotes);
      flash(error.message);
    }
  }

  return (
    <main className="fixed inset-0 overflow-hidden">
      <TakeMap
        takes={takes}
        fresh={fresh}
        draft={draft}
        selectedId={live?.id}
        onMapClick={(p) => {
          setSelected(null);
          setDraft(p);
        }}
        onPinClick={(t) => {
          setDraft(null);
          setSelected(t);
        }}
      />

      {/* header */}
      <div className="pointer-events-none absolute inset-x-0 top-0 p-4">
        <div className="pointer-events-auto inline-block rounded-2xl bg-panel px-4 py-3 backdrop-blur">
          <h1 className="text-lg font-bold">🔥 Toronto Roast Map</h1>
          <p className="text-xs text-muted">
            {authError
              ? `Sign-in failed: ${authError}`
              : loading
                ? "Loading roasts…"
                : takes.length === 0
                  ? "No roasts yet. Be the first!"
                  : `${takes.length} roasts · tap a pin to vote`}
          </p>
        </div>
      </div>
      <ThemeToggle className="absolute right-4 top-4" />

      {toast && (
        <div className="absolute left-1/2 top-24 -translate-x-1/2 rounded-full bg-fg px-4 py-2 text-sm font-semibold text-bg shadow-lg">
          {toast}
        </div>
      )}

      {/* add button: the obvious way in (tapping the map also works) */}
      {!draft && !live && (
        <button
          onClick={() =>
            setDraft({
              lat: 43.6532 + (Math.random() - 0.5) * 0.04,
              lng: -79.3832 + (Math.random() - 0.5) * 0.06,
            })
          }
          className="absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full bg-orange-500 px-6 py-4 text-lg font-bold text-black shadow-2xl transition hover:scale-105"
        >
          ＋ Add a roast
        </button>
      )}

      {/* compose sheet */}
      {draft && (
        <div className="sheet absolute inset-x-0 bottom-0 rounded-t-3xl bg-surface p-5 pb-8 shadow-2xl">
          <div className="mx-auto max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Roast this spot</h2>
                <p className="text-xs text-muted">Tap the map to move your pin</p>
              </div>
              <button onClick={() => setDraft(null)} className="text-muted">
                ✕
              </button>
            </div>
            <div className="relative">
              <textarea
                autoFocus
                maxLength={140}
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Line 1 delay again. Shocking."
                className="w-full resize-none rounded-xl bg-field p-3 text-base outline-none focus:ring-2 focus:ring-orange-500"
              />
              <span className="absolute bottom-2 right-3 text-xs text-muted">{body.length}/140</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className="rounded-full px-3 py-1.5 text-sm font-medium transition"
                  style={{
                    background: category === c.id ? c.color : "var(--chip)",
                    color: category === c.id ? "#000" : "var(--chip-fg)",
                  }}
                >
                  {c.emoji} {c.label}
                </button>
              ))}
            </div>
            <button
              disabled={busy || !body.trim() || !userId}
              onClick={submit}
              className="w-full rounded-xl bg-orange-500 py-3 font-bold text-black disabled:opacity-40"
            >
              {busy ? "Dropping…" : "Drop the roast 🔥"}
            </button>
          </div>
        </div>
      )}

      {/* take detail sheet */}
      {live && (
        <div className="sheet absolute inset-x-0 bottom-0 rounded-t-3xl bg-surface p-5 pb-8 shadow-2xl">
          <div className="mx-auto max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold text-black"
                style={{ background: catMeta(live.category).color }}
              >
                {catMeta(live.category).emoji} {catMeta(live.category).label}
              </span>
              <button onClick={() => setSelected(null)} className="text-muted">
                ✕
              </button>
            </div>
            <p className="text-xl font-semibold leading-snug">“{live.body}”</p>
            <button
              onClick={() => toggleVote(live)}
              className={`w-full rounded-xl py-3 font-bold transition ${
                myVotes.has(live.id) ? "bg-orange-500 text-black" : "bg-field text-fg"
              }`}
            >
              {myVotes.has(live.id) ? "🔥 You agree" : "👍 Agree"} · {live.vote_count}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
