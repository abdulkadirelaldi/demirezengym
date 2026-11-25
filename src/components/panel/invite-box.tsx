"use client";
import Link from "next/link";
import { useActionState } from "react";
import { inviteMessage } from "@/lib/invite-message";
import { whatsappLink } from "@/lib/phone";
import { issueInviteAction } from "@/server/actions/panel/members";
import { buttonBase, buttonVariants, FormMessage, type PanelFormState } from "./action-form";
import { CopyButton } from "./copy-button";

/** Bir kez gösterilen davet linki: kopyala / WhatsApp hazır mesaj / e-posta. */
export function InviteResult({ data, showMemberLink = false }: { data: Record<string, string>; showMemberLink?: boolean }) {
  const url = data.inviteUrl;
  const msg = inviteMessage(data.firstName ?? "", url);
  return (
    <div className="space-y-3 rounded-xl border border-red-700 bg-red-900/15 p-4" role="status">
      <p className="text-sm font-medium text-white">Davet linki (yalnızca şimdi gösterilir — güvenli kanaldan iletin)</p>
      <p className="select-all break-all rounded-lg bg-ink-950 px-3 py-2 font-mono text-xs text-ink-100">{url}</p>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={url} label="Linki kopyala" />
        <CopyButton text={msg} label="Mesajı kopyala" />
        {data.phone ? (
          <a href={whatsappLink(data.phone, msg)} target="_blank" rel="noopener noreferrer" className={`${buttonBase} ${buttonVariants.primary}`}>
            WhatsApp ile gönder
          </a>
        ) : null}
        {data.email && data.memberId ? <EmailInviteButton memberId={data.memberId} /> : null}
        {showMemberLink && data.memberId ? (
          <Link href={`/panel/uyeler/${data.memberId}`} className={`${buttonBase} ${buttonVariants.secondary}`}>Üye sayfasına git →</Link>
        ) : null}
      </div>
      <p className="text-xs text-ink-400">Link 7 gün geçerli ve tek kullanımlıktır. Yeni link üretildiğinde eskisi geçersiz olur.</p>
    </div>
  );
}

function EmailInviteButton({ memberId }: { memberId: string }) {
  const [state, action, pending] = useActionState<PanelFormState, FormData>(issueInviteAction, null);
  return (
    <form action={action} className="contents">
      <input type="hidden" name="memberId" value={memberId} />
      <input type="hidden" name="intent" value="email" />
      <button type="submit" disabled={pending} className={`${buttonBase} ${buttonVariants.secondary}`} title="Yeni bir link üretip e-postayla gönderir">
        {pending ? "Gönderiliyor…" : "E-postayla gönder"}
      </button>
      {state ? <span className="basis-full"><FormMessage state={state} /></span> : null}
    </form>
  );
}

/** Üye detayında: yeni davet/şifre linki üret */
export function InviteBox({ memberId, hasEmail, label }: { memberId: string; hasEmail: boolean; label: string }) {
  const [state, action, pending] = useActionState<PanelFormState, FormData>(issueInviteAction, null);
  return (
    <div className="space-y-3">
      <form action={action} className="flex flex-wrap gap-2">
        <input type="hidden" name="memberId" value={memberId} />
        <button type="submit" name="intent" value="link" disabled={pending} className={`${buttonBase} ${buttonVariants.primary}`}>
          {pending ? "Hazırlanıyor…" : label}
        </button>
        {hasEmail ? (
          <button type="submit" name="intent" value="email" disabled={pending} className={`${buttonBase} ${buttonVariants.secondary}`}>
            Link üret + e-postayla gönder
          </button>
        ) : null}
      </form>
      {state?.ok && state.data?.inviteUrl ? <InviteResult data={state.data} /> : null}
      <FormMessage state={state} />
    </div>
  );
}
