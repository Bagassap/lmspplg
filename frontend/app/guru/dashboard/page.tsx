"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Users, Calendar, GraduationCap,
  Bell, AlertCircle, RefreshCw, ChevronRight, ArrowRight,
  TrendingUp, Megaphone, ClipboardCheck, BookOpen, Briefcase, FileText, PieChart,
} from "lucide-react";
import { HeroDashboard, KartuDashboard, LihatSemua, LegendaDashboard, AksiCepatDashboard, DaftarPengumumanDashboard, KosongDashboard, GRADIEN_DASHBOARD } from "@/components/dashboard/DesktopDashboard";
import { KehadiranAreaChart } from "@/components/dashboard/KehadiranAreaChart";
import { StatisticRainbow } from "@/components/dashboard/StatisticRainbow";
import { timeAgo } from "@/components/dashboard/ActivityList";
import { useRouter } from "next/navigation";
import { icon3dStyle, toneAt } from "@/components/shared/Icon3D";
import { GuruAppHome } from "@/components/dashboard/GuruAppHome";
import { useIsAppMode } from "@/lib/pwaInstall";
import { namaOrang } from "@/lib/nama";

interface Pengumuman {
  id: string; judul: string; slug: string; kategori: string;
  isPinned: boolean; createdAt: string;
  author: { id: string; nama: string; role: string };
  _count: { komentar: number };
}
interface KelasWali { id: string; nama: string }
interface WeeklyItem { hari: string; hadir: number; total: number }
interface DashboardData {
  kelasWali: KelasWali[]; siswaAmpu: number;
  kehadiran: { hadir: number; izin: number; sakit: number; alpa: number; total: number; persen: number };
  weeklyAbsensi: WeeklyItem[];
  pengumuman: Pengumuman[];
}

const P = "#3E03B3";
const R = "#3E03B3";
const G = "#3E03B3";

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-700 ${className}`} />;
}

const KATEGORI_COLOR: Record<string, string> = {
  UMUM: P, AKADEMIK: "#3E03B3", EKSKUL: G, DARURAT: R,
};
const kColor = (k: string) => KATEGORI_COLOR[k] ?? P;

function ViewAll({ href }: { href: string }) {
  return (
    <Link href={href} className="flex items-center gap-0.5 text-[11px] font-semibold"
      style={{ color: P }}>
      Lihat Semua <ChevronRight size={12} />
    </Link>
  );
}

export default function GuruDashboardPage() {
  const appMode = useIsAppMode();
  const [user, setUser]       = useState<{ nama: string; role: string; id: string } | null>(null);
  const [data, setData]       = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const router = useRouter();
  const setSelectedSlug = (slug: string) => router.push(`/guru/pengumuman/${slug}`);

  async function load() {
    setLoading(true); setError(null);
    try {
      const [meRes, dashRes] = await Promise.all([fetch("/api/auth/me"), fetch("/api/dashboard/guru")]);
      if (!meRes.ok || !dashRes.ok) throw new Error("Gagal memuat data");
      const [me, dash] = await Promise.all([meRes.json(), dashRes.json()]);
      if (dash.error) throw new Error(dash.error);
      setUser({ nama: me.nama ?? "", role: me.role ?? "GURU", id: me.id ?? "" });
      setData(dash);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div className="space-y-5">
      <Skeleton className="h-28 rounded-3xl" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0,1,2,3].map(i => <Skeleton key={i} className="h-28" />)}</div>
      <div className="grid grid-cols-12 gap-4">
        <Skeleton className="col-span-12 h-72 xl:col-span-4" />
        <Skeleton className="col-span-12 h-72 xl:col-span-8" />
      </div>
      <div className="grid grid-cols-12 gap-4">
        <Skeleton className="col-span-12 h-80 xl:col-span-7" />
        <Skeleton className="col-span-12 h-80 xl:col-span-5" />
      </div>
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <AlertCircle size={40} className="text-[#5D900F] dark:text-[#C4B5FD]" />
      <p className="text-sm text-slate-500 dark:text-slate-400">{error}</p>
      <button onClick={load} className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
        style={{ backgroundColor: P }}>
        <RefreshCw size={14} /> Coba lagi
      </button>
    </div>
  );

  if (!data || !user) return null;

  const hadirCount = data.kehadiran.hadir;
  const sakit      = data.kehadiran.sakit;
  const izin       = data.kehadiran.izin;
  const alpha      = data.kehadiran.alpa;
  const kelasWali  = data.kelasWali ?? [];

  return (
    <>
    <div className="hidden space-y-5 lg:block">
      <HeroDashboard nama={user.nama} pengajar chip="Guru" tiles={[
        { label: "Siswa diampu", nilai: data.siswaAmpu, ikon: Users, href: "/guru/data-siswa" },
        { label: "Kelas wali", nilai: kelasWali.length, ikon: GraduationCap },
        { label: "Hadir hari ini", nilai: data.kehadiran.hadir, ikon: TrendingUp, href: "/guru/absensi-harian" },
        { label: "Persentase hadir", nilai: `${data.kehadiran.persen}%`, ikon: Calendar, href: "/guru/absensi-harian" },
      ]} />

      <AksiCepatDashboard delay={0.15} items={[
        { href: "/guru/absensi-harian", label: "Absensi Harian", ikon: ClipboardCheck },
        { href: "/guru/data-siswa", label: "Data Siswa", ikon: Users },
        { href: "/guru/materi", label: "Materi & Tugas", ikon: BookOpen },
        { href: "/guru/magang", label: "PKL", ikon: Briefcase },
        { href: "/guru/ujian-ukk/jadwal-soal", label: "UKK", ikon: FileText },
        { href: "/guru/pengumuman", label: "Pengumuman", ikon: Megaphone, badge: data.pengumuman.length },
      ]} />

      <div className="grid grid-cols-[minmax(0,1fr)_22rem] items-stretch gap-5">
        <KartuDashboard ikon={TrendingUp} judul="Overview Kehadiran" delay={0.2}
          aksi={<LegendaDashboard items={[{ label: "Hadir", warna: "#7C3AED" }, { label: "Total", warna: "#C4B5FD" }]} />}>
          {data.weeklyAbsensi.length === 0
            ? <KosongDashboard ikon={TrendingUp} teks="Belum ada data kehadiran" />
            : <KehadiranAreaChart data={data.weeklyAbsensi} />}
        </KartuDashboard>
        <KartuDashboard ikon={PieChart} judul="Statistik Kehadiran" delay={0.25}>
          <StatisticRainbow hadir={hadirCount} sakit={sakit} izin={izin} alpha={alpha} total={data.kehadiran.total} />
        </KartuDashboard>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_22rem] items-stretch gap-5">
        <KartuDashboard ikon={Megaphone} judul="Pengumuman Terbaru" delay={0.3} aksi={<LihatSemua href="/guru/pengumuman" />}>
          <DaftarPengumumanDashboard items={data.pengumuman} onOpen={setSelectedSlug} />
        </KartuDashboard>
        <KartuDashboard ikon={GraduationCap} judul="Kelas Wali Saya" delay={0.35} aksi={<LihatSemua href="/guru/absensi-harian" teks="Absensi" />}>
          {kelasWali.length === 0 ? <KosongDashboard ikon={GraduationCap} teks="Anda belum menjadi wali kelas" /> : (
            <ul className="space-y-1.5">
              {kelasWali.map((k) => (
                <li key={k.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5 dark:bg-slate-800/50">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[12px] font-extrabold" style={{ background: GRADIEN_DASHBOARD, color: "#FFFFFF" }}>{k.nama.charAt(0)}</span>
                  <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-slate-800 dark:text-white">{k.nama}</p>
                  <span className="shrink-0 rounded-full bg-[#7C3AED]/10 px-2.5 py-1 text-[10px] font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">Wali</span>
                </li>
              ))}
            </ul>
          )}
        </KartuDashboard>
      </div>
    </div>

    {appMode ? (
      <div className="lg:hidden">
        <GuruAppHome data={data} nama={user.nama} onOpenPengumuman={setSelectedSlug} />
      </div>
    ) : (
    <div className="relative isolate -m-4 overflow-hidden lg:hidden">
      <div className="absolute inset-x-0 top-0 h-40 rounded-b-[32px]" style={{ background: "#3E03B3" }} />

      <div className="relative z-10 space-y-5 p-4">

      <div className="rounded-3xl bg-white p-3 shadow-[0_10px_28px_-10px_rgba(62,3,179,0.35)] dark:bg-[#1E293B]">
        <Link
          href="/guru/absensi-harian"
          className="relative flex flex-col overflow-hidden rounded-2xl p-4 text-white"
          style={{ background: `linear-gradient(135deg, ${P}, #0EA5E9)` }}
        >
          <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-8 -left-6 h-24 w-24 rounded-full bg-white/8" />
          <div className="relative flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <ClipboardCheck size={17} />
            </div>
            <span className="rounded-xl bg-white/20 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wide">
              Absensi Harian
            </span>
          </div>
          <div className="relative mt-3 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-2xl font-black leading-none tabular-nums">{data.kehadiran.persen}%</p>
              <p className="mt-1 truncate text-[10.5px] text-white/75">{data.kehadiran.hadir} siswa hadir hari ini</p>
            </div>
            <span className="flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-bold" style={{ color: P }}>
              Detail <ArrowRight size={12} />
            </span>
          </div>
        </Link>

        <div className="grid grid-cols-5 gap-1.5 pt-4">
          {[
            { href: "/guru/materi", label: "Materi", icon: BookOpen, tone: "indigo" as const },
            { href: "/guru/data-siswa", label: "Data Siswa", icon: Users, tone: "emerald" as const },
            { href: "/guru/magang", label: "PKL", icon: Briefcase, tone: "amber" as const },
            { href: "/guru/ujian-ukk/jadwal-soal", label: "UKK", icon: FileText, tone: "violet" as const },
            { href: "/guru/pengumuman", label: "Pengumuman", icon: Megaphone, tone: "sky" as const, badge: data.pengumuman.length },
          ].map((s, i) => (
            <motion.div key={s.href}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.35 + i * 0.05 }}
              whileTap={{ scale: 0.92 }}
            >
              <Link href={s.href} className="flex flex-col items-center gap-1.5">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={icon3dStyle(s.tone)}>
                  <s.icon size={19} style={{ color: "#fff" }} />
                  {!!s.badge && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-xl bg-[#3E03B3] px-1 text-[9px] font-bold text-white shadow-sm">
                      {s.badge}
                    </span>
                  )}
                </span>
                <span className="text-center text-[9.5px] font-semibold leading-tight text-slate-600 dark:text-slate-300">{s.label}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {[
          { icon: Users, label: "Siswa Diampu", value: data.siswaAmpu },
          { icon: GraduationCap, label: "Kelas Wali", value: kelasWali.length },
          { icon: TrendingUp, label: "Hadir", value: hadirCount },
          { icon: Calendar, label: "% Hadir", value: `${data.kehadiran.persen}%` },
        ].map((s, i) => {
          return (
            <motion.div key={s.label}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.4 + i * 0.05 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2.5 rounded-2xl bg-white p-3 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.08)] dark:bg-[#1E293B]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={icon3dStyle(toneAt(i))}>
                <s.icon size={17} style={{ color: "#fff" }} />
              </span>
              <div className="flex min-w-0 items-baseline gap-1.5">
                <p className="text-sm font-extrabold leading-none text-slate-800 dark:text-white">{s.value}</p>
                <p className="truncate text-[10px] leading-none text-slate-500 dark:text-slate-400">{s.label}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="rounded-3xl bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:bg-[#1E293B]">
        <h2 className="text-sm font-bold text-slate-800 dark:text-white">Statistik Kehadiran</h2>
        <StatisticRainbow
          hadir={hadirCount} sakit={sakit} izin={izin} alpha={alpha}
          total={data.kehadiran.total}
        />
      </div>

      <div className="rounded-3xl bg-white shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:bg-[#1E293B]">
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 className="text-sm font-bold text-slate-800 dark:text-white">Kelas Wali Saya</h2>
        </div>
        {kelasWali.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Anda belum menjadi wali kelas</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-700/40">
            {kelasWali.map((k) => (
              <li key={k.id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold text-white"
                  style={{ background: "#3E03B3" }}>
                  {k.nama.charAt(0)}
                </div>
                <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{k.nama}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-3xl bg-white shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:bg-[#1E293B]">
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 className="text-sm font-bold text-slate-800 dark:text-white">Pengumuman Terbaru</h2>
          <ViewAll href="/guru/pengumuman" />
        </div>
        {data.pengumuman.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada pengumuman</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-700/40">
            {data.pengumuman.slice(0, 3).map((p) => (
              <li key={p.id}
                onClick={() => setSelectedSlug(p.slug)}
                className="flex cursor-pointer items-center gap-3 px-5 py-3.5 active:bg-slate-50 dark:active:bg-slate-700/20">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "#F1F5F9" }}>
                  <Bell size={14} style={{ color: kColor(p.kategori) }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[13px] font-semibold text-slate-800 dark:text-white">{p.judul}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{namaOrang(p.author.nama)} · {timeAgo(p.createdAt)}</p>
                </div>
                <ChevronRight size={15} className="shrink-0 text-slate-300" />
              </li>
            ))}
          </ul>
        )}
      </div>
      </div>
    </div>
    )}

    </>
  );
}
