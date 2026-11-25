"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { CheckIcon, CopyIcon, ShareIcon, WhatsappIcon } from "@/components/ui/icons";
import { buttonClass } from "@/components/ui/button";

/** Davet linki: kopyala, WhatsApp ile paylaş, (destekleniyorsa) yerel paylaşım */
export function ReferralShare({ shareUrl, code, firstName, friendText }: { shareUrl: string; code: string; firstName: string; friendText: string }) {
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(
    () => () => {},
    () => "share" in navigator,
    () => false,
  );
  const message = `${firstName} seni Demirezen Gym'e davet ediyor! ${friendText}. Davet linkin: ${shareUrl}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };
  const nativeShare = async () => {
    try {
      await navigator.share({ title: "Demirezen Gym daveti", text: message, url: shareUrl });
    } catch {
      /* kullanıcı iptal etti */
    }
  };
  return (
    <div className="space-y-4">
      <div className="flex items-stretch gap-2">
        <label htmlFor="ref-link" className="sr-only">
          Davet linkin
        </label>
        <input id="ref-link" readOnly value={shareUrl} onFocus={(e) => e.currentTarget.select()} className="h-12 min-w-0 flex-1 rounded-xl border border-ink-700 bg-ink-950 px-4 text-sm text-white" />
        <Button variant="secondary" onClick={copy} aria-label="Linki kopyala" className="shrink-0">
          {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
          <span className="hidden sm:inline">{copied ? "Kopyalandı" : "Kopyala"}</span>
        </Button>
      </div>
      <p role="status" className="sr-only">
        {copied ? "Link panoya kopyalandı" : ""}
      </p>
      <p className="text-sm text-ink-400">
        Kodun: <strong className="font-display text-xl tracking-wider text-white">{code}</strong>
      </p>
      <div className="flex flex-wrap gap-3">
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "lg")}>
          <WhatsappIcon size={20} /> WhatsApp ile paylaş
        </a>
        {canShare ? (
          <Button variant="outline" size="lg" onClick={nativeShare} className="text-white">
            <ShareIcon size={18} /> Paylaş
          </Button>
        ) : null}
      </div>
    </div>
  );
}
