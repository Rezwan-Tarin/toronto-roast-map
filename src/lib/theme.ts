"use client";

import { useEffect, useState } from "react";

export type Theme = "light" | "dark";

const KEY = "roast-theme";
const EVENT = "roast-theme-change";

/** Inline script for <head>: applies the saved or system theme before first paint (no flash). */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${KEY}");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}document.documentElement.classList.toggle("dark",t==="dark");document.documentElement.style.colorScheme=t}catch(e){document.documentElement.classList.add("dark")}})()`;

function current(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    setThemeState(current());
    const sync = () => setThemeState(current());
    window.addEventListener(EVENT, sync);
    // follow the OS if the user hasn't picked one
    const mq = matchMedia("(prefers-color-scheme: light)");
    const onOs = () => {
      if (localStorage.getItem(KEY)) return;
      apply(mq.matches ? "light" : "dark", false);
    };
    mq.addEventListener("change", onOs);
    return () => {
      window.removeEventListener(EVENT, sync);
      mq.removeEventListener("change", onOs);
    };
  }, []);

  const toggle = () => apply(theme === "dark" ? "light" : "dark", true);
  return { theme, toggle };
}

function apply(t: Theme, save: boolean) {
  document.documentElement.classList.toggle("dark", t === "dark");
  document.documentElement.style.colorScheme = t;
  if (save) localStorage.setItem(KEY, t);
  window.dispatchEvent(new Event(EVENT));
}
