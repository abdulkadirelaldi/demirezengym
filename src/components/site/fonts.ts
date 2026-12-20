import { Kaushan_Script } from "next/font/google";

/** Başlıkların üstündeki kırmızı el yazısı satır — yalnızca public sitede yüklenir (SiteShell). */
export const script = Kaushan_Script({ variable: "--font-script", subsets: ["latin", "latin-ext"], weight: "400", display: "swap", preload: false });
