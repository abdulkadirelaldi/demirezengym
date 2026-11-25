"use client";
import { useEffect, useRef } from "react";

/**
 * Değerini sayfa adresindeki bir sorgu parametresinden alan gizli alan. Sunucuda searchParams okunmadığı
 * için sayfa statik kalır (JS kapalıyken de form çalışır); JS açıkken değer tarayıcıda doldurulur.
 */
export function QueryParamInput({ name, param = name, maxLength = 200 }: { name: string; param?: string; maxLength?: number }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get(param);
    if (ref.current && v) ref.current.value = v.slice(0, maxLength);
  }, [param, maxLength]);
  return <input ref={ref} type="hidden" name={name} defaultValue="" />;
}
