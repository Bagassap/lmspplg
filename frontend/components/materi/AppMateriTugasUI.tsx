"use client";

import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";

export type AppItemMeta = { icon: React.ElementType; text: string; done?: boolean };

export const GRADIEN_APP = "linear-gradient(135deg, #2D0281 0%, #3E03B3 45%, #7C3AED 100%)";

export function relDeadline(deadline: string) {
  const ms = new Date(deadline).getTime() - Date.now();
  if (ms <= 0) return "Berakhir";
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 24) return `${Math.max(hours, 1)} jam lagi`;
  return `${Math.floor(hours / 24)} hari lagi`;
}

const NADA = {
  hijau: "bg-[#22A06B]/12 text-[#15803D] dark:bg-[#22A06B]/20 dark:text-[#86EFAC]",
  merah: "bg-[#DC2626]/10 text-[#B91C1C] dark:bg-[#DC2626]/20 dark:text-[#FCA5A5]",
  ungu: "bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]",
  abu: "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300",
};

export function ChipStatus({ meta }: { meta: AppItemMeta }) {
  const nada = meta.done ? NADA.hijau : meta.text === "Berakhir" ? NADA.abu : /jam lagi/.test(meta.text) ? NADA.merah : NADA.ungu;
  return (
    <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${nada}`}>
      <meta.icon size={11} className="shrink-0" /><span className="truncate">{meta.text}</span>
    </span>
  );
}

export function KotakIkon({ icon: Icon, jenis, ukuran = "h-12 w-12", ikon = 20 }: { icon: React.ElementType; jenis: "materi" | "tugas"; ukuran?: string; ikon?: number }) {
  const cls = jenis === "materi"
    ? "bg-[#7C3AED]/12 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"
    : "bg-[#2563EB]/10 text-[#1D4ED8] dark:bg-[#2563EB]/25 dark:text-[#93C5FD]";
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-2xl ${ukuran} ${cls}`}>
      <Icon size={ikon} />
    </span>
  );
}

export function TabSegmen<T extends string>({ tabs, value, onChange, layoutId }: {
  tabs: readonly (readonly [T, string, number?])[]; value: T; onChange: (v: T) => void; layoutId: string;
}) {
  return (
    <div className="flex gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
      {tabs.map(([key, label, badge]) => {
        const active = value === key;
        return (
          <button key={key} type="button" onClick={() => onChange(key)}
            className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[13px] font-bold transition-colors ${active ? "text-white" : "text-slate-500 dark:text-slate-400"}`}>
            {active && <motion.span layoutId={layoutId} className="absolute inset-0 rounded-xl shadow-[0_6px_14px_-6px_rgba(62,3,179,0.7)]" style={{ background: GRADIEN_APP }} transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
            <span className="relative">{label}</span>
            {!!badge && <span className={`relative flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold ${active ? "bg-white text-[#3E03B3]" : "bg-[#3E03B3] text-white"}`}>{badge}</span>}
          </button>
        );
      })}
    </div>
  );
}

export const AppUnderlineTabs = TabSegmen;

export function PilMapel({ aktif, children, onClick }: { aktif: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-colors ${aktif ? "bg-[#3E03B3] text-white shadow-[0_6px_14px_-8px_rgba(62,3,179,0.8)]" : "bg-white text-slate-600 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.2)] dark:bg-slate-800 dark:text-slate-300"}`}>
      {children}
    </button>
  );
}

export function KartuUnggulan({ icon: Icon, jenis, judul, mapel, meta, onOpen }: {
  icon: React.ElementType; jenis: "materi" | "tugas"; judul: string; mapel: string; meta: AppItemMeta; onOpen: () => void;
}) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={onOpen}
      className="w-44 shrink-0 overflow-hidden rounded-3xl bg-white text-left shadow-[0_8px_22px_-10px_rgba(62,3,179,0.35)] dark:bg-[#1E293B]">
      <div className="relative flex h-20 items-end overflow-hidden p-3" style={{ background: GRADIEN_APP }}>
        <span className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full" style={{ background: "rgba(255,255,255,0.10)" }} />
        <span className="relative flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ background: "rgba(255,255,255,0.18)" }}>
          <Icon size={19} />
        </span>
        <span className="relative ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "rgba(255,255,255,0.18)", color: "#FFFFFF" }}>{jenis === "materi" ? "Materi" : "Tugas"}</span>
      </div>
      <div className="p-3">
        <p className="line-clamp-2 min-h-9 text-[13px] font-bold leading-snug text-slate-900 dark:text-white">{judul}</p>
        <p className="mt-1.5 flex items-center gap-1 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400"><GraduationCap size={11} className="shrink-0" /><span className="truncate">{mapel}</span></p>
        <div className="mt-2"><ChipStatus meta={meta} /></div>
      </div>
    </motion.button>
  );
}

export function BarisItem({ icon, jenis, judul, mapel, tanggal, meta, badge, onOpen }: {
  icon: React.ElementType; jenis: "materi" | "tugas"; judul: string; mapel: string; tanggal: string; meta: AppItemMeta; badge?: number; onOpen: () => void;
}) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-3xl bg-white p-3 text-left shadow-[0_4px_16px_-8px_rgba(15,23,42,0.18)] dark:bg-[#1E293B]">
      <KotakIkon icon={icon} jenis={jenis} />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 dark:text-white">{judul}</p>
        <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{mapel} · {tanggal}</p>
        <div className="mt-1.5"><ChipStatus meta={meta} /></div>
      </div>
      {!!badge && <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-[#3E03B3] px-2 text-[11px] font-bold text-white">{badge}</span>}
    </motion.button>
  );
}

export function AppFeaturedRow<T extends { id: string; judul: string; mapel: string }>({ judul, items, icon, meta, onOpen, jenis = "materi" }: {
  judul: string; items: T[]; icon: React.ElementType; meta: (x: T) => AppItemMeta; onOpen: (x: T) => void; jenis?: "materi" | "tugas";
}) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="mb-3 text-[15px] font-extrabold text-slate-900 dark:text-white">{judul}</h2>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => (
          <KartuUnggulan key={item.id} icon={icon} jenis={jenis} judul={item.judul} mapel={item.mapel} meta={meta(item)} onOpen={() => onOpen(item)} />
        ))}
      </div>
    </section>
  );
}

export function AppListItem({ icon, judul, mapel, tanggal, meta, badge, onOpen, jenis = "materi" }: {
  i?: number; icon: React.ElementType; judul: string; mapel: string; tanggal: string; meta: AppItemMeta; badge?: number; onOpen: () => void; jenis?: "materi" | "tugas";
}) {
  return <BarisItem icon={icon} jenis={jenis} judul={judul} mapel={mapel} tanggal={tanggal} meta={meta} badge={badge} onOpen={onOpen} />;
}
