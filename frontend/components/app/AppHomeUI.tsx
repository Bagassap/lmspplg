"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { salamWaktu } from "@/lib/salam";
import { namaPanggilan } from "@/lib/nama";
import { motion } from "framer-motion";
import { ChevronRight, LayoutGrid, type LucideIcon } from "lucide-react";

export const APP_GRADIENT = "linear-gradient(135deg, #2D0281 0%, #3E03B3 45%, #7C3AED 100%)";
const HERO_GRADIENT = "linear-gradient(180deg, #2D0281 0%, #3E03B3 50%, #6D28D9 100%)";

export type AksiHome = { href: string; label: string; icon: LucideIcon; warna: string };

export function AppHomeHero({ nama, nilai, keterangan, href }: { nama: string; nilai: string; keterangan?: string; href?: string }) {
  const [salam, setSalam] = useState("");
  useEffect(() => { setSalam(salamWaktu()); }, []);
  const isi = (
    <>
      <div className="pointer-events-none absolute -left-16 top-6 h-44 w-44 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }} />
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
      <p className="relative truncate text-sm font-bold text-white">{salam ? `${salam}, ${namaPanggilan(nama)} 👋` : namaPanggilan(nama)}</p>
      <p className="relative mt-2 text-[38px] font-extrabold leading-none tabular-nums text-white">{nilai}</p>
      {keterangan && <p className="relative mt-2 text-xs font-medium text-white/80">{keterangan}</p>}
    </>
  );
  const cls = "relative -mx-4 -mt-4 block overflow-hidden px-6 pb-16 pt-4 text-center md:-mx-6 md:-mt-6";
  return href
    ? <Link href={href} className={cls} style={{ background: HERO_GRADIENT }}>{isi}</Link>
    : <div className={cls} style={{ background: HERO_GRADIENT }}>{isi}</div>;
}

export function AppAksiCepat({ items }: { items: AksiHome[] }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
      className="relative z-10 -mt-12 grid grid-cols-4 gap-1 rounded-3xl bg-white p-3 shadow-[0_14px_30px_-12px_rgba(62,3,179,0.45)] dark:bg-[#1E293B]">
      {items.slice(0, 4).map((a) => (
        <Link key={a.href} href={a.href} className="flex flex-col items-center gap-1.5 rounded-2xl py-1.5 active:bg-[#F1EDFA] dark:active:bg-slate-700">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: `${a.warna}1A`, color: a.warna }}>
            <a.icon size={19} />
          </span>
          <span className="w-full truncate text-center text-[11px] font-semibold text-slate-700 dark:text-slate-200">{a.label}</span>
        </Link>
      ))}
    </motion.div>
  );
}

export function AppJudulBagian({ children, href, aksi = "Lihat semua" }: { children: React.ReactNode; href?: string; aksi?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-[15px] font-extrabold text-slate-900 dark:text-white">{children}</h2>
      {href && <Link href={href} className="text-xs font-bold text-[#7C3AED] dark:text-[#C4B5FD]">{aksi}</Link>}
    </div>
  );
}

export function AppGridMenu({ judul, items, lainnyaHref }: { judul: string; items: AksiHome[]; lainnyaHref?: string }) {
  const tampil = lainnyaHref ? [...items.slice(0, 7), { href: lainnyaHref, label: "Lainnya", icon: LayoutGrid, warna: "#7C3AED" }] : items;
  return (
    <section>
      <AppJudulBagian>{judul}</AppJudulBagian>
      <div className="grid grid-cols-4 gap-x-2 gap-y-4">
        {tampil.map((a, i) => (
          <motion.div key={a.href + a.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.05 + i * 0.03 }}>
            <Link href={a.href} className="flex flex-col items-center gap-1.5 active:opacity-70">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ background: a.warna }}>
                  <a.icon size={16} />
                </span>
              </span>
              <span className="w-full truncate text-center text-[11px] font-semibold text-slate-600 dark:text-slate-300">{a.label}</span>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export type BannerHome = { key: string; judul: string; teks?: string; aksi?: string; onClick?: () => void; href?: string };

export function AppBanner({ judul, href, items, kosong }: { judul: string; href?: string; items: BannerHome[]; kosong: string }) {
  return (
    <section>
      <AppJudulBagian href={href}>{judul}</AppJudulBagian>
      {items.length === 0 ? (
        <p className="rounded-3xl bg-slate-100 px-4 py-8 text-center text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">{kosong}</p>
      ) : (
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
          {items.map((b, i) => {
            const isi = (
              <>
                <div className="pointer-events-none absolute -bottom-10 -right-8 h-36 w-36 rounded-full" style={{ background: "rgba(255,255,255,0.10)" }} />
                <div className="pointer-events-none absolute -right-2 top-4 h-16 w-16 rotate-12 rounded-2xl" style={{ background: "rgba(255,255,255,0.10)" }} />
                <p className="relative line-clamp-2 text-lg font-extrabold leading-snug text-white">{b.judul}</p>
                {b.teks && <p className="relative mt-1 line-clamp-1 text-xs font-medium text-white/75">{b.teks}</p>}
                <span className="relative mt-4 inline-flex w-fit items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold" style={{ background: "#FFFFFF", color: "#3E03B3" }}>
                  {b.aksi ?? "Buka"} <ChevronRight size={12} />
                </span>
              </>
            );
            const cls = "relative flex w-[78%] shrink-0 snap-start flex-col overflow-hidden rounded-3xl p-5 text-left";
            const style = { background: i % 2 === 0 ? APP_GRADIENT : "linear-gradient(135deg, #1E1B4B 0%, #3E03B3 100%)" };
            return b.href
              ? <Link key={b.key} href={b.href} className={cls} style={style}>{isi}</Link>
              : <button key={b.key} type="button" onClick={b.onClick} className={cls} style={style}>{isi}</button>;
          })}
        </div>
      )}
    </section>
  );
}
