import { createClient } from "@supabase/supabase-js";

// Public values (safe in the browser; RLS protects the data). Env vars override.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://iqenydiifyygkveyxhbu.supabase.co";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_RWLjL97_nEfahCxFvbbQsw_VefUdixb";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export type Category = "transit" | "housing" | "food" | "weather" | "sports" | "other";

export type Take = {
  id: string;
  user_id: string;
  body: string;
  category: Category;
  lat: number;
  lng: number;
  vote_count: number;
  created_at: string;
};

export const CATEGORIES: { id: Category; label: string; emoji: string; color: string }[] = [
  { id: "transit", label: "Transit", emoji: "🚇", color: "#ef4444" },
  { id: "housing", label: "Housing", emoji: "🏚️", color: "#f97316" },
  { id: "food", label: "Food", emoji: "🥪", color: "#eab308" },
  { id: "weather", label: "Weather", emoji: "🌨️", color: "#38bdf8" },
  { id: "sports", label: "Sports", emoji: "🏒", color: "#a855f7" },
  { id: "other", label: "Other", emoji: "🔥", color: "#22c55e" },
];

export const catMeta = (c: string) => CATEGORIES.find((x) => x.id === c) ?? CATEGORIES[5];

export const pinSize = (votes: number) => Math.min(12 + votes * 3, 64);

export const TORONTO = { longitude: -79.3832, latitude: 43.6532, zoom: 11 };
export const MAP_STYLES = {
  dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
} as const;

/** Returns the current user id, signing in anonymously on first visit. */
export async function ensureUser(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error || !anon.user) throw error ?? new Error("Anonymous sign-in failed");
  return anon.user.id;
}
