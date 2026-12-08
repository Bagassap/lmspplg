"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Bell, ChevronRight, Clock, Pin, type LucideIcon } from "lucide-react";
import { useSapaan } from "@/components/app/AppHomeUI";
import { namaOrang, namaPanggilan } from "@/lib/nama";
import { timeAgo } from "@/components/dashboard/ActivityList";

export const GRADIEN_DASHBOARD = "linear-gradient(140deg, #2D0281 0%, #3E03B3 50%, #7C3AED 100%)";

export type TileHero = { label: string; nilai: ReactNode; ikon: LucideIcon; href?: string };

function jamSekarang() {
  return new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date()).replace(/\./g, ":");
}

function JamDashboard() {
  const [jam, setJam] = useState("");
  useEffect(() => {
    const tick = () => setJam(jamSekarang());
    const awal = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => { clearTimeout(awal); clearInterval(id); };
  }, []);
  return (
    <div className="flex shrink-0 items-baseline gap-2 rounded-2xl px-5 py-3" style={{ background: "rgba(255,255,255,0.12)" }}>
      <span className="font-digital text-4xl font-bold leading-none tracking-wider tabular-nums" style={{ color: "#FFFFFF" }}>{jam || "--:--:--"}</span>
      <span className="text-xs font-bold" style={{ color: "rgba(255,255,255,0.75)" }}>WIB</span>
    </div>
  );
}

export function HeroDashboard({ nama, tiles }: { nama: string; tiles: TileHero[] }) {
  const { salam } = useSapaan();
  return (
    <motion.div data-no-tone initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-3xl p-7 shadow-[0_18px_40px_-22px_rgba(45,2,129,0.9)]" style={{ background: GRADIEN_DASHBOARD, color: "#FFFFFF" }}>
      <span className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
      <span className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }} />
      <div className="relative flex items-center justify-between gap-6">
        <p className="min-w-0 flex-1 truncate text-2xl font-extrabold leading-tight" style={{ color: "#FFFFFF" }}>
          <span className="font-semibold" style={{ color: "rgba(255,255,255,0.8)" }}>{salam ? `${salam}, ` : ""}</span>{namaPanggilan(nama) || nama} 👋
        </p>
        <JamDashboard />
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
    <div data-no-tone className="grid gap-3" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((a, i) => (
        <motion.div key={a.href + a.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: delay + i * 0.04 }}>
          <Link href={a.href}
            className="group relative flex h-full flex-col items-center gap-2.5 overflow-hidden rounded-3xl bg-white px-3 py-4 text-center shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-16px_rgba(62,3,179,0.5)] dark:bg-[#1E293B]">
            <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7C3AED]/10 text-[#6D28D9] transition-all duration-300 group-hover:scale-105 group-hover:bg-[#7C3AED] group-hover:text-white dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD] dark:group-hover:bg-[#7C3AED] dark:group-hover:text-white">
              <a.ikon size={20} />
              {!!a.badge && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[10px] font-extrabold text-white ring-2 ring-white dark:ring-[#1E293B]">{a.badge}</span>
              )}
            </span>
            <span className="w-full truncate text-[13px] font-bold text-slate-700 transition-colors group-hover:text-[#6D28D9] dark:text-slate-200 dark:group-hover:text-[#C4B5FD]">{a.label}</span>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

const WARNA_STATUS = [
  { key: "hadir", label: "Hadir", warna: "#7C3AED" },
  { key: "sakit", label: "Sakit", warna: "#F59E0B" },
  { key: "izin", label: "Izin", warna: "#0EA5E9" },
  { key: "alpa", label: "Alpa", warna: "#F43F5E" },
] as const;

export function StatistikKehadiran({ hadir, sakit, izin, alpa, total }: { hadir: number; sakit: number; izin: number; alpa: number; total: number }) {
  const nilai: Record<string, number> = { hadir, sakit, izin, alpa };
  const jumlah = Math.max(total, hadir + sakit + izin + alpa);
  const persen = (n: number) => (jumlah > 0 ? Math.round((n / jumlah) * 100) : 0);
  const r = 70;
  const keliling = 2 * Math.PI * r;
  const celah = jumlah > 0 ? 4 : 0;
  const busur = WARNA_STATUS.map((st, i) => {
    const panjangDari = (k: string) => (jumlah > 0 ? (nilai[k] / jumlah) * keliling : 0);
    const mulai = WARNA_STATUS.slice(0, i).reduce((t, x) => t + panjangDari(x.key), 0);
    const panjang = panjangDari(st.key);
    return { ...st, panjang: Math.max(0, panjang - (panjang > celah ? celah : 0)), mulai };
  }).filter((x) => x.panjang > 0);
  return (
    <div className="flex h-full flex-col justify-center gap-5">
      <div className="relative mx-auto h-48 w-48">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
          <circle cx="90" cy="90" r={r} fill="none" strokeWidth="16" className="stroke-[#EDE9FE] dark:stroke-slate-700" />
          {busur.map((b) => (
            <motion.circle key={b.key} cx="90" cy="90" r={r} fill="none" stroke={b.warna} strokeWidth="16" strokeLinecap="round"
              strokeDasharray={`${b.panjang} ${keliling}`} initial={{ strokeDashoffset: keliling }} animate={{ strokeDashoffset: -b.mulai }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-extrabold leading-none tracking-tight text-slate-900 dark:text-white">{persen(hadir)}%</span>
          <span className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">Hadir dari {jumlah}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {WARNA_STATUS.map((s) => (
          <div key={s.key} className="rounded-2xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">
                <span className="h-2 w-2 rounded-full" style={{ background: s.warna }} />{s.label}
              </span>
              <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">{persen(nilai[s.key])}%</span>
            </div>
            <p className="mt-1 text-lg font-extrabold leading-none text-slate-900 dark:text-white">{nilai[s.key]}</p>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700">
              <motion.div className="h-full rounded-full" style={{ background: s.warna }} initial={{ width: 0 }} animate={{ width: `${persen(nilai[s.key])}%` }} transition={{ duration: 0.9 }} />
            </div>
          </div>
        ))}
      </div>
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
