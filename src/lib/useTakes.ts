"use client";

import { useEffect, useState } from "react";
import { supabase, type Take } from "./supabase";

/** Loads all takes and keeps them live via Supabase Realtime. `fresh` holds ids inserted since load (for pulse). */
export function useTakes() {
  const [takes, setTakes] = useState<Take[]>([]);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    supabase
      .from("takes")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data }) => {
        if (alive && data) setTakes(data as Take[]);
        setLoading(false);
      });

    const channel = supabase
      .channel("takes-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "takes" }, (payload) => {
        if (payload.eventType === "DELETE") {
          const id = (payload.old as Take).id;
          setTakes((prev) => prev.filter((t) => t.id !== id));
          return;
        }
        const row = payload.new as Take;
        setTakes((prev) => {
          const i = prev.findIndex((t) => t.id === row.id);
          if (i === -1) return [row, ...prev];
          const next = prev.slice();
          next[i] = row;
          return next;
        });
        if (payload.eventType === "INSERT") {
          setFresh((s) => new Set(s).add(row.id));
          setTimeout(() => {
            setFresh((s) => {
              const n = new Set(s);
              n.delete(row.id);
              return n;
            });
          }, 4000);
        }
      })
      .subscribe();

    return () => {
      alive = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { takes, setTakes, fresh, loading };
}
