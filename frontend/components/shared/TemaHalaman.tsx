"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { halamanSelaluTerang, terapkanTema } from "@/lib/tema";

export function TemaHalaman() {
  const pathname = usePathname();
  useEffect(() => {
    if (halamanSelaluTerang(pathname)) document.documentElement.classList.remove("dark");
    else terapkanTema();
  }, [pathname]);
  return null;
}
