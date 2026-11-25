"use client";
import { useRouter } from "next/navigation";
import { MediaUploader } from "./media-client";

/** Kütüphane sayfasındaki yükleme alanı: yükleme bitince liste tazelenir. */
export function LibraryUploader() {
  const router = useRouter();
  return <MediaUploader onUploaded={() => router.refresh()} />;
}
