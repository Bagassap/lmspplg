"use client";

import { useState, type ReactNode } from "react";
import { BarChart3, CalendarDays, ChevronDown, Search } from "lucide-react";
import { formatTglSlash } from "./shared";
import type { FilterAbsensi } from "./types";

type OpsiFilter = { key: FilterAbsensi | null; label: string; count: number };

type Statistik = {
  total: number; hadir: number; izin: number; sakit: number; alpa: number; pulang: number; sudahAbsen: number;
};

function KotakPilihan({ label, nilai, ikon, children }: { label: string; nilai: string; ikon?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2 transition-colors focus-within:ring-2 focus-within:ring-primary hover:bg-slate-100 dark:bg-slate-900/60 dark:hover:bg-slate-900">
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{nilai}</p>
      </div>
      {ikon ?? <ChevronDown size={16} className="shrink-0 text-slate-400" />}
      {children}
    </div>
  );
}

function Gauge({ persen }: { persen: number }) {
  const r = 70;
  const keliling = 2 * Math.PI * r;
  const busur = keliling * 0.75;
  const isi = busur * Math.min(100, Math.max(0, persen)) / 100;
  return (
    <div className="relative mx-auto h-44 w-44">
      <svg viewBox="0 0 180 180" className="h-full w-full rotate-[135deg]">
        <circle cx="90" cy="90" r={r} fill="none" strokeWidth="14" strokeLinecap="round"
          className="stroke-slate-100 dark:stroke-slate-700" strokeDasharray={`${busur} ${keliling}`} />
        <circle cx="90" cy="90" r={r} fill="none" strokeWidth="14" strokeLinecap="round" stroke="url(#gaugeAbsensi)"
          strokeDasharray={`${isi} ${keliling}`} className="transition-all duration-700" />
        <defs>
          <linearGradient id="gaugeAbsensi" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#3E03B3" />
          </linearGradient>
        </defs>
      </svg>
      <p className="absolute inset-0 flex items-center justify-center text-3xl font-black tabular-nums text-slate-900 dark:text-white">{persen}%</p>
    </div>
  );
}

function Petak({ label, nilai, warna }: { label: string; nilai: number; warna: string }) {
  return (
    <div className="rounded-2xl p-3.5" style={{ background: `${warna}1F` }}>
      <p className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: warna }}>{label}</p>
      <p className="mt-1.5 text-2xl font-black leading-none tabular-nums text-slate-900 dark:text-white">
        {nilai} <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">siswa</span>
      </p>
    </div>
  );
}

export function AbsensiDesktopShell({
  judul, aksi, kelasOptions, selectedId, onKelas, tanggal, onTanggal, filterOptions, activeFilter, onFilter,
  onCari, filterTambahan, tabel, statistik, samping, labelPilihan = "Kelas",
}: {
  judul: string;
  labelPilihan?: string;
  aksi?: ReactNode;
  kelasOptions: { id: string; nama: string }[];
  selectedId: string;
  onKelas: (id: string) => void;
  tanggal: string;
  onTanggal: (v: string) => void;
  filterOptions: OpsiFilter[];
  activeFilter: FilterAbsensi | null;
  onFilter: (v: FilterAbsensi | null) => void;
  onCari: (q: string) => void;
  filterTambahan?: ReactNode;
  tabel: ReactNode;
  statistik: Statistik;
  samping?: ReactNode;
}) {
  const [kata, setKata] = useState("");
  const kelas = kelasOptions.find((k) => k.id === selectedId);
  const filterAktif = filterOptions.find((f) => f.key === activeFilter) ?? filterOptions[0];
  const persen = statistik.total > 0 ? Math.round((statistik.hadir / statistik.total) * 100) : 0;
  const persenAbsen = statistik.total > 0 ? Math.round((statistik.sudahAbsen / statistik.total) * 100) : 0;
  const lengkap = statistik.total > 0 && statistik.sudahAbsen >= statistik.total;

  return (
    <div className="hidden grid-cols-[minmax(0,1fr)_19rem] items-stretch gap-4 p-1 lg:grid xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
      <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">{judul}</h1>
          {aksi && <div className="flex flex-wrap items-center justify-end gap-2">{aksi}</div>}
        </div>
        <div className={`mt-4 grid gap-3 ${filterTambahan ? "grid-cols-3 2xl:grid-cols-5" : "grid-cols-3"}`}>
          <KotakPilihan label={`Pilih ${labelPilihan}`} nilai={kelas?.nama ?? `Pilih ${labelPilihan.toLowerCase()}`}>
            <select value={selectedId} onChange={(e) => onKelas(e.target.value)} aria-label={`Pilih ${labelPilihan.toLowerCase()}`}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
              {kelasOptions.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>
          </KotakPilihan>
          <KotakPilihan label="Tanggal" nilai={formatTglSlash(tanggal)} ikon={<CalendarDays size={16} className="shrink-0 text-slate-400" />}>
            <input type="date" value={tanggal} onChange={(e) => e.target.value && onTanggal(e.target.value)} aria-label="Pilih tanggal"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          </KotakPilihan>
          <KotakPilihan label="Status" nilai={`${filterAktif?.label ?? "Semua"} (${filterAktif?.count ?? 0})`}>
            <select value={activeFilter ?? ""} onChange={(e) => onFilter((e.target.value || null) as FilterAbsensi | null)} aria-label="Filter status"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
              {filterOptions.map((f) => <option key={String(f.key)} value={f.key ?? ""}>{f.label} ({f.count})</option>)}
            </select>
          </KotakPilihan>
          {filterTambahan}
        </div>
      </div>

        <div className="min-w-0 flex-1 overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-slate-800">
          <div className="flex items-center gap-3 px-5 py-4">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#22A06B]" />
            <p className="min-w-0 flex-1 truncate text-sm font-bold text-slate-900 dark:text-white">
              Data Kehadiran <span className="font-medium text-slate-400">({statistik.total})</span>
            </p>
            <form onSubmit={(e) => { e.preventDefault(); onCari(kata.trim()); }}
              className="flex w-full max-w-xs items-center gap-2 rounded-xl bg-slate-50 py-1 pl-3 pr-1 focus-within:ring-2 focus-within:ring-primary dark:bg-slate-900/60">
              <Search size={14} className="shrink-0 text-slate-400" />
              <input value={kata} onChange={(e) => { setKata(e.target.value); if (!e.target.value.trim()) onCari(""); }}
                placeholder="Cari nama atau NIS..." aria-label="Cari siswa"
                className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100" />
              <button type="submit" className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white">Cari</button>
            </form>
          </div>
          {tabel}
        </div>
      </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
            <div className="flex items-center gap-2.5">
              <span className="icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: "#EFE9FD" }}>
                <BarChart3 size={18} />
              </span>
              <p className="min-w-0 flex-1 truncate text-base font-extrabold text-slate-900 dark:text-white">Statistik Kehadiran</p>
            </div>

            <div className="mt-4"><Gauge persen={persen} /></div>
            <div className="-mt-4 flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                <span className={`h-2 w-2 rounded-full ${lengkap ? "bg-[#22A06B]" : "bg-[#F26A3D]"}`} />
                {lengkap ? "Absensi lengkap" : "Belum lengkap"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <Petak label="Hadir" nilai={statistik.hadir} warna="#22A06B" />
              <Petak label="Izin" nilai={statistik.izin} warna="#3B82F6" />
              <Petak label="Sakit" nilai={statistik.sakit} warna="#F26A3D" />
              <Petak label="Alpa" nilai={statistik.alpa} warna="#94A3B8" />
            </div>

            <div className="mt-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900/60">
              <p className="text-sm font-black tabular-nums text-slate-900 dark:text-white">
                {statistik.sudahAbsen} / {statistik.total} <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">siswa sudah absen · {statistik.pulang} pulang</span>
              </p>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div className="h-full rounded-full transition-all" style={{ width: `${persenAbsen}%`, background: "#3E03B3" }} />
              </div>
            </div>
          </div>
          {samping && <div className="flex min-h-0 flex-1 flex-col [&>*]:flex-1">{samping}</div>}
        </div>
    </div>
  );
}
