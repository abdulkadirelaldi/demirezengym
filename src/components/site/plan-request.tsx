"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { LeadForm } from "./forms/lead-form";

/** Paket kartındaki "Bilgi al" → modal içinde PLAN kaynaklı talep formu. JS yoksa /ucretsiz-deneme?paket=... bağlantısı çalışır. */
export function PlanRequestButton({ planId, planName, featured }: { planId: string; planName: string; featured?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <a
        href={`/ucretsiz-deneme?paket=${encodeURIComponent(planId)}`}
        onClick={(e) => {
          e.preventDefault();
          setOpen(true);
        }}
        role="button"
        aria-haspopup="dialog"
        className={cx(buttonClass(featured ? "secondary" : "primary", "md", "w-full"))}
      >
        Bu paketle başla
      </a>
      <Modal open={open} onClose={() => setOpen(false)} title={planName} description="Bilgilerini bırak, paketi ve uygun başlangıç gününü birlikte planlayalım. Ödeme salonda yapılır.">
        <LeadForm
          source="PLAN"
          interestedPlanId={planId}
          context={JSON.stringify({ planId })}
          compact
          showMessage={false}
          submitLabel="Talep gönder"
          successTitle="Talebin bize ulaştı"
        />
      </Modal>
    </>
  );
}
