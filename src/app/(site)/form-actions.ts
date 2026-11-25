"use server";
// JS kapalıyken (MPA) form gönderimi için ince sarmalayıcılar. Sözleşme fonksiyonlarını DEĞİŞTİRMEZ, yalnızca çağırır.
//
// Neden: cacheComponents/PPR ile MPA action yanıtı statik kabuk + akış (streaming) parçaları olarak gelir; dinamik
// içerik <div hidden> içinde, yerine koyma betiği ($RC) çalışınca görünür. JS kapalıyken bu betik çalışmaz ve sayfa
// boş kalır (BUG-01). Çözüm: JS'siz gönderimi (formdaki <noscript> içindeki `_nojs` alanıyla tanınır; JS açıkken
// <noscript> içeriği DOM'a girmez, alan gönderilmez) statik bir sayfaya 303 ile yönlendirmek.
import { redirect } from "next/navigation";
import { requestTrial, sendContactMessage } from "@/server/actions/public";
import type { ActionState } from "@/server/queries/types";

const isNoJs = (fd: FormData) => fd.get("_nojs") === "1";

export async function requestTrialForm(prev: ActionState, formData: FormData): Promise<ActionState> {
  const res = await requestTrial(prev, formData);
  if (isNoJs(formData)) redirect(res?.ok ? "/tesekkurler" : "/form-hatasi");
  return res;
}

export async function sendContactForm(prev: ActionState, formData: FormData): Promise<ActionState> {
  const res = await sendContactMessage(prev, formData);
  if (isNoJs(formData)) redirect(res?.ok ? "/tesekkurler" : "/form-hatasi");
  return res;
}
