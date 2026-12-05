"use client";

import {
  ClipboardCheck,
  Megaphone,
  Users,
  BookOpen,
  NotebookPen,
  Briefcase,
  FileText,
  Settings,
  School,
  KeyRound,
  ClipboardList,
} from "lucide-react";
import { AppCard, AppEmpty } from "@/components/app/AppUI";
import { APP_GRADIENT, AppAksiCepat, AppBanner, AppGridMenu, AppHomeHero, AppJudulBagian, type AksiHome } from "@/components/app/AppHomeUI";
import { timeAgo } from "@/components/dashboard/ActivityList";
import { namaOrang } from "@/lib/nama";

type Pengumuman = {
  id: string; judul: string; slug: string; kategori: string; isPinned: boolean; createdAt: string;
  author: { id: string; nama: string; role: string };
  _count: { komentar: number };
};

export type AdminHomeData = {
  totalSiswa: number; totalGuru: number; totalKelas: number;
  kehadiran: { hadir: number; izin: number; sakit: number; alpa: number; total: number; persen: number };
  pengumuman: Pengumuman[];
  kehadiranPerKelas: { kelas: string; totalSiswa: number; hadir: number; tidakHadir: number; persentase: number }[];
};

const AKSI: AksiHome[] = [
  { href: "/admin/absensi-harian", label: "Absensi", icon: ClipboardCheck, warna: "#22A06B" },
  { href: "/admin/data-siswa", label: "Data Siswa", icon: Users, warna: "#0EA5E9" },
  { href: "/admin/pengumuman", label: "Pengumuman", icon: Megaphone, warna: "#F26A3D" },
  { href: "/admin/materi", label: "Materi", icon: BookOpen, warna: "#7C3AED" },
];

const MENU: AksiHome[] = [
  { href: "/admin/catatan-siswa", label: "Catatan", icon: NotebookPen, warna: "#0EA5E9" },
  { href: "/admin/magang/pendaftaran", label: "Daftar PKL", icon: Briefcase, warna: "#F26A3D" },
  { href: "/admin/magang/penempatan", label: "Penempatan", icon: School, warna: "#22A06B" },
  { href: "/admin/ujian-ukk/jadwal-soal", label: "UKK", icon: FileText, warna: "#7C3AED" },
  { href: "/admin/manajemen-password", label: "Password", icon: KeyRound, warna: "#D97706" },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings, warna: "#3E03B3" },
  { href: "/admin/materi?tab=tugas", label: "Tugas", icon: ClipboardList, warna: "#EC4899" },
];

export function AdminAppHome({ data, nama, onOpenPengumuman }: { data: AdminHomeData; nama: string; onOpenPengumuman: (slug: string) => void }) {
  const k = data.kehadiran;

  return (
    <div className="space-y-6">
      <div>
        <AppHomeHero nama={nama} nilai={`${k.persen}%`} keterangan={`Kehadiran hari ini · ${k.hadir} dari ${data.totalSiswa} siswa hadir`} href="/admin/absensi-harian" />
        <AppAksiCepat items={AKSI} />
      </div>

      <AppGridMenu judul="Menu Admin" items={MENU} lainnyaHref="/admin/menu" />

      <AppBanner judul="Pengumuman Terbaru" href="/admin/pengumuman" kosong="Belum ada pengumuman"
        items={data.pengumuman.slice(0, 5).map((p) => ({ key: p.id, judul: p.judul, teks: `${namaOrang(p.author.nama)} • ${timeAgo(p.createdAt)}`, aksi: "Baca", onClick: () => onOpenPengumuman(p.slug) }))} />

      <section>
        <AppJudulBagian href="/admin/absensi-harian">Kehadiran per Kelas</AppJudulBagian>
        <div className="space-y-3">
        {data.kehadiranPerKelas.length === 0 ? (
          <AppEmpty icon={School} title="Belum ada data kehadiran kelas" />
        ) : (
          data.kehadiranPerKelas.map((c) => (
            <AppCard key={c.kelas} className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
                <School size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[15px] font-bold text-slate-900 dark:text-white">{c.kelas}</p>
                  <span className="shrink-0 text-sm font-extrabold text-[#7C3AED] dark:text-[#C4B5FD]">{c.persentase}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                  <div className="h-full rounded-full" style={{ width: `${c.persentase}%`, background: APP_GRADIENT }} />
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{c.hadir} hadir dari {c.totalSiswa} siswa</p>
              </div>
            </AppCard>
          ))
        )}
        </div>
      </section>
    </div>
  );
}
