"use client";

import { QRCodeSVG } from "qrcode.react";
import { BUILDER } from "@/lib/config";

/** Big-screen card: QR codes to follow the builder. Hidden until a link is set in lib/config.ts. */
export default function FollowCard({ className = "" }: { className?: string }) {
  const links = [
    { label: "LinkedIn", url: BUILDER.linkedin, color: "#0A66C2" },
    { label: "Instagram", url: BUILDER.instagram, color: "#E1306C" },
  ].filter((l) => l.url);
  if (!links.length) return null;

  return (
    <a
      href={links[0].url}
      target="_blank"
      rel="noopener noreferrer"
      className={`items-center gap-3 rounded-2xl bg-white p-3 text-black shadow-xl transition hover:scale-[1.02] ${className}`}
    >
      {links.map((l) => (
        <QRCodeSVG key={l.label} value={l.url} size={88} fgColor={l.color} className="shrink-0" />
      ))}
      <div className="max-w-[170px]">
        <p className="text-sm font-black leading-tight">Liked the roast?</p>
        <p className="mt-1 text-xs leading-snug text-neutral-600">
          Connect with <b className="text-black">{BUILDER.name}</b> on{" "}
          {links.map((l, i) => (
            <span key={l.label}>
              {i > 0 && " & "}
              <b style={{ color: l.color }}>{l.label}</b>
            </span>
          ))}
        </p>
      </div>
    </a>
  );
}

/** Small text links for the phone page. */
export function FollowLinks({ className = "" }: { className?: string }) {
  const links = [
    { label: "LinkedIn", url: BUILDER.linkedin },
    { label: "Instagram", url: BUILDER.instagram },
  ].filter((l) => l.url);
  if (!links.length) return null;
  return (
    <p className={`text-center text-xs text-muted ${className}`}>
      Built by {BUILDER.name} ·{" "}
      {links.map((l, i) => (
        <span key={l.label}>
          {i > 0 && " · "}
          <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-orange-500 underline">
            {l.label}
          </a>
        </span>
      ))}
    </p>
  );
}
