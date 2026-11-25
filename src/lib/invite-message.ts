// Davet linki için hazır WhatsApp mesajı (saf).
export function inviteMessage(firstName: string, url: string): string {
  return `Merhaba ${firstName}, Demirezen Gym üye portalına hoş geldin! 💪 Şifreni belirleyip giriş yapmak için bu bağlantıyı kullan (7 gün geçerli): ${url}`;
}
