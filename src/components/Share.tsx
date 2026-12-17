"use client";
import { useId, useRef, useState } from "react";
import { Copy, Printer, Share2, X } from "lucide-react";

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
  const dialog = useRef<HTMLDialogElement>(null);
  const address = useRef<HTMLElement>(null);
  const title = useId();
  const [qr, setQr] = useState<string | null>(null);
  const [status, notify] = useState("");
  const t = (de: string, english: string) => (en ? english : de);
  const name = `${demo ? "Demo · " : ""}${label}`;
  async function open() {
    notify("");
    dialog.current?.showModal();
    if (qr) return;
    setQr(null);
    try {
      const QR = await import("qrcode");
      setQr(await QR.toDataURL(url, { width: 480, errorCorrectionLevel: "M" }));
    } catch {
      setQr("");
    }
  }
  return (
    <>
      <button onClick={open} aria-haspopup="dialog">
        <Share2 />
        {t("Teilen · QR", "Share · QR")}
      </button>
      <dialog ref={dialog} className="share-sheet" aria-labelledby={title}>
        <header className="row">
          <h2 id={title}>{t("Teilen", "Share")}</h2>
          <button
            className="icon"
            aria-label={t("Schließen", "Close")}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <div className={qr ? "poster" : "share-pending"}>
          <strong>{name}</strong>
          {qr ? (
            // Local data URI. The QR encodes the public deep link only.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} width={240} height={240} alt={`QR · ${label}`} />
          ) : (
            <p role="status">
              {qr === null
                ? t("QR-Code wird erstellt …", "Creating QR code…")
                : t(
                    "QR-Code nicht verfügbar. Nutze den Link.",
                    "QR code unavailable. Use the link.",
                  )}
            </p>
          )}
          <small ref={address}>{url}</small>
        </div>
        <button
          className="primary"
          onClick={async () => {
            try {
              if (!navigator.clipboard)
                throw new Error("Clipboard unavailable");
              await navigator.clipboard.writeText(url);
              notify(t("Link kopiert", "Link copied"));
            } catch {
              const selection = window.getSelection();
              if (selection && address.current && dialog.current?.open) {
                selection.selectAllChildren(address.current);
                notify(
                  t(
                    "Adresse markiert. Kopiere sie über das Kontextmenü.",
                    "Address selected. Use the context menu to copy it.",
                  ),
                );
              } else
                notify(
                  t(
                    "Zum Kopieren die Adresse markieren.",
                    "Select the address to copy it.",
                  ),
                );
            }
          }}
        >
          <Copy size={18} />
          {t("Link kopieren", "Copy link")}
        </button>
        {status && <small role="status">{status}</small>}
        {typeof navigator.share === "function" && (
          <button
            onClick={async () => {
              try {
                await navigator.share({ title: name, url });
              } catch (error) {
                if (!(
                  error instanceof DOMException && error.name === "AbortError"
                ))
                  notify(
                    t(
                      "Teilen nicht möglich. Kopiere den Link.",
                      "Sharing unavailable. Copy the link.",
                    ),
                  );
              }
            }}
          >
            <Share2 size={18} />
            {t("Weitere Optionen", "More options")}
          </button>
        )}
        <button disabled={!qr} onClick={() => window.print()}>
          <Printer size={18} />
          {t("Drucken", "Print")}
        </button>
      </dialog>
    </>
  );
}
