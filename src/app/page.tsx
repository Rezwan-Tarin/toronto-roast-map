"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { CATEGORIES, catMeta, ensureUser, supabase, type Category, type Take } from "@/lib/supabase";
import { useTakes } from "@/lib/useTakes";
import ThemeToggle from "@/components/ThemeToggle";
import FollowCard, { FollowLinks } from "@/components/FollowCard";
import TopRoastsPanel from "@/components/TopRoastsPanel";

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
  const [showIntro, setShowIntro] = useState(false);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    // ?board=1 (or the old /screen link) opens the panel straight away, e.g. for a projector
    if (new URLSearchParams(window.location.search).has("board")) setShowTop(true);
    else if (!localStorage.getItem("roast-intro-seen")) setShowIntro(true);
  }, []);

  function closeIntro() {
    localStorage.setItem("roast-intro-seen", "1");
    setShowIntro(false);
  }

  useEffect(() => {
    ensureUser()
      .then(async (id) => {
        setUserId(id);
        const { data } = await supabase.from("votes").select("take_id").eq("user_id", id);
        if (data) setMyVotes(new Set(data.map((v) => v.take_id as string)));
      })
      .catch((e) => setAuthError(e?.message ?? "Could not sign in"));
  }, []);

  const totalVotes = takes.reduce((n, t) => n + t.vote_count, 0);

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
                  : (
                    <>
                      {takes.length} roasts<span className="sm:hidden"> · {totalVotes} votes</span> · tap a pin to vote
                    </>
                  )}
          </p>
          <button
            onClick={() => {
              if (!showTop) {
                setSelected(null);
                setDraft(null);
              }
              setShowTop(!showTop);
            }}
            aria-expanded={showTop}
            className="mt-2 inline-flex items-center gap-1 rounded-full bg-orange-500 px-3 py-1.5 text-sm font-bold text-black"
          >
            🏆 {showTop ? "Hide top roasts" : "See top roasts"}
          </button>
        </div>
      </div>
      <ThemeToggle className="absolute right-4 top-4" />
      {!showTop && !draft && !live && <FollowCard className="absolute bottom-8 right-6 hidden lg:flex" />}

      {/* live counters (phones get them in the header card instead) */}
      {!draft && !live && (
        <div className="absolute bottom-8 left-6 hidden gap-3 sm:flex">
          <Stat label="roasts" value={takes.length} />
          <Stat label="votes" value={totalVotes} />
        </div>
      )}

      <TopRoastsPanel
        open={showTop}
        onClose={() => setShowTop(false)}
        takes={takes}
        onPick={(t) => {
          setDraft(null);
          setSelected(t);
          if (window.innerWidth < 1024) setShowTop(false); // phones: get out of the way so the pin is visible
        }}
      />

      {toast && (
        <div className="absolute left-1/2 top-24 -translate-x-1/2 rounded-full bg-fg px-4 py-2 text-sm font-semibold text-bg shadow-lg">
          {toast}
        </div>
      )}

      {/* first-visit how-to-play */}
      {showIntro && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 p-6 backdrop-blur-sm">
          <div className="banner-in w-full max-w-sm space-y-4 rounded-3xl bg-surface p-6 shadow-2xl">
            <h2 className="text-2xl font-black">🔥 Roast Toronto</h2>
            <p className="text-muted">What's wrong with this city? Put it on the map. The best roasts go up on the big screen.</p>
            <ol className="space-y-3">
              {[
                ["＋", "Tap Add a roast", "Write your hot take and pick a category."],
                ["📍", "Tap the map to place it", "Where does it happen? Union, the Gardiner, your landlord's building..."],
                ["👍", "Tap any pin to vote", "Agree with the roasts that hit home."],
              ].map(([icon, head, body]) => (
                <li key={head} className="flex gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-500 font-bold text-black">
                    {icon}
                  </span>
                  <div>
                    <p className="font-semibold">{head}</p>
                    <p className="text-sm text-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <button onClick={closeIntro} className="w-full rounded-xl bg-orange-500 py-3 font-bold text-black">
              Let's roast
            </button>
            <p className="text-center text-xs text-muted">Anonymous. Up to 5 roasts each. Keep it fun.</p>
            <FollowLinks />
          </div>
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
          className={`absolute bottom-8 -translate-x-1/2 rounded-full bg-orange-500 px-6 py-4 text-lg font-bold text-black shadow-2xl transition hover:scale-105 ${
            showTop ? "hidden sm:block sm:left-[calc((100%-440px)/2)]" : "left-1/2"
          }`}
        >
          ＋ Add a roast
        </button>
      )}

      {/* compose sheet */}
      {draft && (
        <div className="sheet absolute inset-x-0 bottom-0 z-30 rounded-t-3xl bg-surface p-5 pb-8 shadow-2xl">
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
        <div className="sheet absolute inset-x-0 bottom-0 z-30 rounded-t-3xl bg-surface p-5 pb-8 shadow-2xl">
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

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-panel px-5 py-3 shadow-lg backdrop-blur">
      <div className="text-3xl font-black tabular-nums">{value}</div>
      <div className="text-xs uppercase tracking-widest text-muted">{label}</div>
    </div>
  );
}
