"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";
export function Share({
  url,
  label,
  en,
  demo,
}: {
  url: string;
  label: string;
  en: boolean;
  demo: boolean;
}) {
  const [qr, show] = useState(""),
    [status, notify] = useState("");
  async function toggle() {
    if (qr) {
      show("");
      return;
    }
    try {
      const QR = await import("qrcode");
      show(await QR.toDataURL(url, { width: 320, errorCorrectionLevel: "M" }));
    } catch {
      notify(
        en ? "QR generation failed" : "QR-Code konnte nicht erstellt werden",
      );
    }
  }
  return (
    <>
      <button onClick={toggle} aria-expanded={!!qr}>
        <Share2 size={18} />
        {en ? "Share · QR" : "Teilen · QR"}
      </button>
      {qr && (
        <div className="poster block">
          <strong>
            {demo ? "Demo · " : ""}
            {label}
          </strong>
          {/* Generated local data URI, never sent through the image optimizer. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} width={320} height={320} alt={`QR · ${label}`} />
          <small>{url}</small>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                notify(en ? "Link copied" : "Link kopiert");
              } catch {
                notify(url);
              }
            }}
          >
            {en ? "Copy link" : "Link kopieren"}
          </button>
          <button onClick={() => window.print()}>
            {en ? "Print" : "Drucken"}
          </button>
        </div>
      )}
      {status && <small role="status">{status}</small>}
    </>
  );
}
