import { redirect } from "next/navigation";

// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default function ContentIndex() {
  redirect("/panel/icerik/hizmetler");
}
