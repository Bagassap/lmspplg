"use client";

import {
  ClipboardCheck,
  Megaphone,
  Users,
  NotebookPen,
  GraduationCap,
  Bell,
  ChevronRight,
  BookOpen,
  ClipboardList,
  Briefcase,
  FileText,
} from "lucide-react";
import { AppCard, AppEmpty } from "@/components/app/AppUI";
import { AppAksiCepat, AppBanner, AppGridMenu, AppHomeHero, AppJudulBagian, type AksiHome } from "@/components/app/AppHomeUI";
import { timeAgo } from "@/components/dashboard/ActivityList";
import { namaOrang } from "@/lib/nama";

type Pengumuman = {
  id: string; judul: string; slug: string; kategori: string; isPinned: boolean; createdAt: string;
  author: { id: string; nama: string; role: string };
  _count: { komentar: number };
};

export type GuruHomeData = {
  kelasWali: { id: string; nama: string }[];
  siswaAmpu: number;
  kehadiran: { hadir: number; izin: number; sakit: number; alpa: number; total: number; persen: number };
  pengumuman: Pengumuman[];
};

const AKSI: AksiHome[] = [
  { href: "/guru/absensi-harian", label: "Absensi", icon: ClipboardCheck, warna: "#22A06B" },
  { href: "/guru/data-siswa", label: "Data Siswa", icon: Users, warna: "#0EA5E9" },
  { href: "/guru/pengumuman", label: "Pengumuman", icon: Megaphone, warna: "#F26A3D" },
  { href: "/guru/catatan-siswa", label: "Catatan", icon: NotebookPen, warna: "#7C3AED" },
];

const MENU: AksiHome[] = [
  { href: "/guru/materi", label: "Materi", icon: BookOpen, warna: "#7C3AED" },
  { href: "/guru/materi?tab=tugas", label: "Tugas", icon: ClipboardList, warna: "#EC4899" },
  { href: "/guru/magang/penempatan", label: "Bimbingan", icon: Briefcase, warna: "#F26A3D" },
  { href: "/guru/magang/absensi", label: "Absensi PKL", icon: ClipboardCheck, warna: "#22A06B" },
  { href: "/guru/ujian-ukk/jadwal-soal", label: "UKK", icon: FileText, warna: "#0EA5E9" },
  { href: "/guru/notifikasi", label: "Notifikasi", icon: Bell, warna: "#D97706" },
];

export function GuruAppHome({ data, nama, onOpenPengumuman }: { data: GuruHomeData; nama: string; onOpenPengumuman: (slug: string) => void }) {
  const k = data.kehadiran;

  return (
    <div className="space-y-6">
      <div>
        <AppHomeHero nama={nama} nilai={`${k.persen}%`} keterangan={`Kehadiran hari ini · ${k.hadir} hadir dari ${data.siswaAmpu} siswa diampu`} href="/guru/absensi-harian" />
        <AppAksiCepat items={AKSI} />
      </div>

      <AppGridMenu judul="Menu Guru" items={MENU} lainnyaHref="/guru/menu" />

      <AppBanner judul="Pengumuman Terbaru" href="/guru/pengumuman" kosong="Belum ada pengumuman"
        items={data.pengumuman.slice(0, 5).map((p) => ({ key: p.id, judul: p.judul, teks: `${namaOrang(p.author.nama)} • ${timeAgo(p.createdAt)}`, aksi: "Baca", onClick: () => onOpenPengumuman(p.slug) }))} />

      <section>
        <AppJudulBagian>Kelas Wali Saya</AppJudulBagian>
        <div className="space-y-3">
        {data.kelasWali.length === 0 ? (
          <AppEmpty icon={GraduationCap} title="Anda belum menjadi wali kelas" />
        ) : (
          data.kelasWali.map((kls) => (
            <AppCard key={kls.id} className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
                <GraduationCap size={22} />
              </span>
              <p className="min-w-0 flex-1 truncate text-[15px] font-bold text-slate-900 dark:text-white">{kls.nama}</p>
              <ChevronRight size={18} className="shrink-0 text-slate-300" />
            </AppCard>
          ))
        )}
        </div>
      </section>
    </div>
  );
}
