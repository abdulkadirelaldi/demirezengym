import bcrypt from "bcryptjs";

export const BCRYPT_COST = 12;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

/** bcrypt.compare kendi içinde sabit zamanlı karşılaştırma yapar. */
export async function verifyPassword(plain: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) {
    await burnPasswordCheck(plain);
    return false;
  }
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

// Kullanıcı bulunamadığında da aynı süre harcansın diye (numaralandırmayı önler).
let dummyHash: string | null = null;
export async function burnPasswordCheck(plain: string): Promise<void> {
  dummyHash ??= await bcrypt.hash("zamanlama-esitleme-icin-sahte-sifre", BCRYPT_COST);
  await bcrypt.compare(plain, dummyHash);
}
