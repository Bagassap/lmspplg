"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Bell, CalendarDays, ChevronRight, Clock, Pin, type LucideIcon } from "lucide-react";
import { useSapaan } from "@/components/app/AppHomeUI";
import { namaOrang, namaPanggilan } from "@/lib/nama";
import { timeAgo } from "@/components/dashboard/ActivityList";

export const GRADIEN_DASHBOARD = "linear-gradient(140deg, #2D0281 0%, #3E03B3 50%, #7C3AED 100%)";

export type TileHero = { label: string; nilai: ReactNode; ikon: LucideIcon; href?: string };

function tanggalHariIni() {
  return new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
}

export function HeroDashboard({ nama, pengajar = false, chip, tiles }: { nama: string; pengajar?: boolean; chip?: string; tiles: TileHero[] }) {
  const { salam, semangat } = useSapaan(pengajar);
  return (
    <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-3xl p-7 shadow-[0_18px_40px_-22px_rgba(45,2,129,0.9)]" style={{ background: GRADIEN_DASHBOARD, color: "#FFFFFF" }}>
      <span className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
      <span className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }} />
      <div className="relative flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <p className="truncate text-2xl font-extrabold leading-tight" style={{ color: "#FFFFFF" }}>
            <span className="font-semibold" style={{ color: "rgba(255,255,255,0.8)" }}>{salam ? `${salam}, ` : ""}</span>{namaPanggilan(nama) || nama} 👋
          </p>
          <p className="mt-1.5 truncate text-sm font-medium" style={{ color: "rgba(255,255,255,0.82)" }}>{semangat || " "}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {chip && <span className="rounded-full px-3 py-1.5 text-[11px] font-bold" style={{ background: "rgba(255,255,255,0.96)", color: "#2D0281" }}>{chip}</span>}
          <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: "rgba(255,255,255,0.8)" }}>
            <CalendarDays size={13} />{tanggalHariIni()}
          </span>
        </div>
      </div>
      <div className="relative mt-6 grid gap-3" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>
        {tiles.map((t, i) => {
          const isi = (
            <>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}><t.ikon size={18} /></span>
              <div className="min-w-0">
                <p className="truncate text-xl font-extrabold leading-none tabular-nums" style={{ color: "#FFFFFF" }}>{t.nilai}</p>
                <p className="mt-1 truncate text-[11.5px] font-semibold" style={{ color: "rgba(255,255,255,0.75)" }}>{t.label}</p>
              </div>
            </>
          );
          const cls = "flex items-center gap-3 rounded-2xl px-4 py-3.5 transition-colors";
          const style = { background: "rgba(255,255,255,0.10)" };
          return (
            <motion.div key={t.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.1 + i * 0.05 }}>
              {t.href
                ? <Link href={t.href} data-keep-style className={`${cls} hover:bg-[rgba(255,255,255,0.18)]`} style={style}>{isi}</Link>
                : <div className={cls} style={style}>{isi}</div>}
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

export function KartuDashboard({ ikon: Ikon, judul, aksi, className = "", bodyClass = "", delay = 0, children }: {
  ikon: LucideIcon; judul: ReactNode; aksi?: ReactNode; className?: string; bodyClass?: string; delay?: number; children: ReactNode;
}) {
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`flex min-w-0 flex-col rounded-3xl bg-white p-5 shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] dark:bg-[#1E293B] ${className}`}>
      <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-700/60">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"><Ikon size={16} /></span>
        <h2 className="min-w-0 flex-1 truncate text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">{judul}</h2>
        {aksi}
      </div>
      <div className={`flex-1 ${bodyClass}`}>{children}</div>
    </motion.section>
  );
}

export function LihatSemua({ href, teks = "Lihat semua" }: { href: string; teks?: string }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-0.5 rounded-full bg-[#7C3AED]/10 px-3 py-1.5 text-[11px] font-bold text-[#6D28D9] transition-colors hover:bg-[#7C3AED]/15 dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
      {teks} <ChevronRight size={12} />
    </Link>
  );
}

export function LegendaDashboard({ items }: { items: { label: string; warna: string }[] }) {
  return (
    <div className="flex shrink-0 items-center gap-3 rounded-full bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
      {items.map((l) => (
        <span key={l.label} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: l.warna }} />{l.label}</span>
      ))}
    </div>
  );
}

export type AksiDashboard = { href: string; label: string; ikon: LucideIcon; badge?: number };

export function AksiCepatDashboard({ items, delay = 0 }: { items: AksiDashboard[]; delay?: number }) {
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((a, i) => (
        <motion.div key={a.href + a.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: delay + i * 0.04 }}>
          <Link href={a.href}
            className="group flex h-full items-center gap-3 rounded-2xl bg-white p-3.5 shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(62,3,179,0.55)] dark:bg-[#1E293B]">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: GRADIEN_DASHBOARD, color: "#FFFFFF" }}>
              <a.ikon size={17} />
              {!!a.badge && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-white px-1 text-[9.5px] font-extrabold text-[#3E03B3] shadow-sm dark:bg-[#0F172A] dark:text-[#C4B5FD]">{a.badge}</span>
              )}
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-slate-700 group-hover:text-[#6D28D9] dark:text-slate-200 dark:group-hover:text-[#C4B5FD]">{a.label}</span>
            <ChevronRight size={14} className="shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#7C3AED] dark:text-slate-600" />
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

export type PengumumanDashboard = {
  id: string; judul: string; slug: string; kategori: string; isPinned: boolean; createdAt: string;
  author: { nama: string };
};

export function DaftarPengumumanDashboard({ items, onOpen, batas = 5 }: { items: PengumumanDashboard[]; onOpen: (slug: string) => void; batas?: number }) {
  if (items.length === 0) return <KosongDashboard ikon={Bell} teks="Belum ada pengumuman" />;
  return (
    <ul className="space-y-1.5">
      {items.slice(0, batas).map((p, i) => (
        <motion.li key={p.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.05 }}>
          <button type="button" onClick={() => onOpen(p.slug)}
            className="group flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors hover:bg-[#7C3AED]/6 dark:hover:bg-[#7C3AED]/15">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
              {p.isPinned ? <Pin size={15} /> : <Bell size={15} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold text-slate-800 group-hover:text-[#6D28D9] dark:text-white dark:group-hover:text-[#C4B5FD]">{p.judul}</p>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                <Clock size={10} className="shrink-0" />{namaOrang(p.author.nama)} · {timeAgo(p.createdAt)}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#7C3AED]/10 px-2.5 py-1 text-[10px] font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">{p.kategori}</span>
          </button>
        </motion.li>
      ))}
    </ul>
  );
}

export function KosongDashboard({ ikon: Ikon, teks }: { ikon: LucideIcon; teks: string }) {
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2.5 rounded-2xl bg-slate-50 px-4 py-8 text-center dark:bg-slate-800/50">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"><Ikon size={18} /></span>
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{teks}</p>
    </div>
  );
}
