/**
 * GEÇİCİ "şifresiz panel" modu (2026-12-01, proje sahibinin isteği: müşteriye sunumda giriş/2FA ile
 * uğraşılmasın). `PANEL_SIFRESIZ=1` iken:
 *  - /panel/giris → /panel/giris/sifresiz: ilk aktif OWNER hesabıyla oturum açılır (şifre sorulmaz),
 *  - OWNER için zorunlu 2FA kurulumu atlanır.
 * Adresi bilen HERKES panele girer (içerik düzenleme + aday kişisel verileri). Gerçek veri girilmeden
 * önce env'den kaldırılmalı; kaldırınca giriş/2FA eskisi gibi çalışır (kod değişikliği gerekmez).
 * Edge (proxy) ve Node'da çalışır: yalnızca process.env okur.
 */
export function isPanelOpen(): boolean {
  return process.env.PANEL_SIFRESIZ === "1";
}

export const OPEN_PANEL_LOGIN_PATH = "/panel/giris/sifresiz";
