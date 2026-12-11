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
    <div className={`rounded-2xl bg-white p-3 text-black shadow-xl ${className}`}>
      <p className="mb-2 text-center text-sm font-bold">Liked it? Follow {BUILDER.name.split(" ")[0]}</p>
      <div className="flex gap-3">
        {links.map((l) => (
          <div key={l.label} className="flex flex-col items-center gap-1">
            <QRCodeSVG value={l.url} size={84} fgColor={l.color} />
            <span className="text-xs font-semibold" style={{ color: l.color }}>
              {l.label}
            </span>
          </div>
        ))}
      </div>
    </div>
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
