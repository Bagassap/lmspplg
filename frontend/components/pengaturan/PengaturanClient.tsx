"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Briefcase, ChevronRight, FileSpreadsheet, FileText, GraduationCap, Info, Loader2, Settings,
  ShieldCheck, ToggleRight, UserPlus, UsersRound, type LucideIcon,
} from "lucide-react";
import { useToast } from "@/components/shared/ToastSystem";
import { DataSiswaHeader } from "@/components/data-siswa/DataSiswaHeader";
import { ResetPasswordModal } from "@/components/shared/ResetPasswordModal";
import { PasswordSiswaModal } from "@/components/shared/PasswordSiswaModal";
import { KelolaGuruModal } from "@/components/akun/KelolaGuruModal";
import { KelolaAdminModal } from "@/components/akun/KelolaAdminModal";
import { ImportSiswaModal } from "@/components/akun/ImportSiswaModal";
import { CreateAccountModal } from "@/components/akun/CreateAccountModal";
import type { Kelas } from "@/components/absensi-harian/types";

type Pengaturan = { magangAktif: boolean; ukkAktif: boolean };
type Key = keyof Pengaturan;
type TargetAkun = { id: string; nama: string; loginId?: string; mustChangePassword: boolean };

const GRADIEN = "linear-gradient(135deg, #2D0281 0%, #3E03B3 45%, #7C3AED 100%)";

function Saklar({ checked, onClick, disabled }: { checked: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={onClick} disabled={disabled} data-keep-style
      className="relative block shrink-0 cursor-pointer rounded-full border-0 p-0 disabled:cursor-not-allowed disabled:opacity-60"
      style={{ width: 52, height: 30, minWidth: 52, minHeight: 30, background: checked ? GRADIEN : "#CBD5E1", transition: "background .2s" }}>
      <span className="absolute block rounded-full"
        style={{ top: 3, left: checked ? 25 : 3, width: 24, height: 24, background: "#FFFFFF", boxShadow: "0 2px 6px rgba(15,23,42,0.3)", transition: "left .2s" }} />
    </button>
  );
}

function JudulBagian({ ikon: Ikon, children }: { ikon: LucideIcon; children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 px-1 text-[15px] font-extrabold text-slate-900 dark:text-white">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
        <Ikon size={14} />
      </span>
      {children}
    </h2>
  );
}

function KartuFitur({ ikon: Ikon, judul, keterangan, checked, saving, onToggle }: {
  ikon: LucideIcon; judul: string; keterangan: string; checked: boolean; saving: boolean; onToggle: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-[0_4px_18px_-10px_rgba(15,23,42,0.25)] dark:bg-slate-800">
      <div className="flex items-center gap-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${checked ? "text-white" : "bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500"}`}
          style={checked ? { background: GRADIEN } : undefined}>
          <Ikon size={21} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{judul}</p>
          <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${checked
            ? "bg-[#22A06B]/12 text-[#15803D] dark:bg-[#22A06B]/20 dark:text-[#86EFAC]"
            : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${checked ? "bg-[#22A06B]" : "bg-slate-400"}`} />
            {checked ? "Aktif" : "Nonaktif"}
          </span>
        </div>
        {saving ? <Loader2 size={22} className="animate-spin text-[#7C3AED]" /> : <Saklar checked={checked} onClick={onToggle} />}
      </div>
      <p className="rounded-2xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-900/50 dark:text-slate-300">{keterangan}</p>
    </div>
  );
}

function KartuAkun({ ikon: Ikon, warna, judul, keterangan, onClick }: {
  ikon: LucideIcon; warna: string; judul: string; keterangan: string; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} data-keep-style
      className="group flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left shadow-[0_4px_18px_-12px_rgba(15,23,42,0.3)] transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] dark:bg-slate-800">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${warna}1A`, color: warna }}>
        <Ikon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-extrabold text-slate-900 dark:text-white">{judul}</span>
        <span className="block truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{keterangan}</span>
      </span>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:text-[#3E03B3] dark:bg-slate-900/50 dark:group-hover:text-[#C4B5FD]">
        <ChevronRight size={16} />
      </span>
    </button>
  );
}

export function PengaturanClient({ superAdmin = false }: { superAdmin?: boolean }) {
  const toast = useToast();
  const [data, setData] = useState<Pengaturan | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Key | null>(null);

  const [kelasList, setKelasList] = useState<Kelas[]>([]);
  const [kelolaGuru, setKelolaGuru] = useState(false);
  const [kelolaAdmin, setKelolaAdmin] = useState(false);
  const [impor, setImpor] = useState(false);
  const [buatAkun, setBuatAkun] = useState(false);
  const [resetTarget, setResetTarget] = useState<TargetAkun | null>(null);
  const [lihatGuru, setLihatGuru] = useState<TargetAkun | null>(null);

  useEffect(() => {
    fetch("/api/pengaturan", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData({ magangAktif: !!d?.magangAktif, ukkAktif: !!d?.ukkAktif }))
      .catch(() => toast.error("Gagal memuat pengaturan"))
      .finally(() => setLoading(false));
  }, []);

  const muatKelas = useCallback(async () => {
    const res = await fetch("/api/kelas", { cache: "no-store" });
    const list = await res.json().catch(() => []);
    setKelasList(Array.isArray(list) ? list : []);
  }, []);

  useEffect(() => { if (superAdmin) muatKelas(); }, [superAdmin, muatKelas]);

  async function toggle(key: Key) {
    if (!data || saving) return;
    const nextValue = !data[key];
    const prev = data;
    setSaving(key);
    setData({ ...data, [key]: nextValue });
    try {
      const res = await fetch("/api/pengaturan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: nextValue }),
      });
      if (!res.ok) throw new Error();
      const label = key === "magangAktif" ? "Menu PKL/Magang" : "Menu UKK";
      toast.success(nextValue ? `${label} diaktifkan` : `${label} dinonaktifkan`,
        nextValue ? "Siswa kelas XII sekarang bisa mengakses." : "Siswa kelas XII tidak lagi bisa mengakses.");
    } catch {
      setData(prev);
      toast.error("Gagal menyimpan pengaturan", "Coba lagi.");
    } finally {
      setSaving(null);
    }
  }

  const jumlahAktif = data ? Number(data.magangAktif) + Number(data.ukkAktif) : 0;

  return (
    <div>
      <DataSiswaHeader eyebrow="Admin" title="Pengaturan Sistem" />

      <div className="mt-0 space-y-5 lg:mt-5">
        <div className="relative hidden overflow-hidden rounded-3xl p-6 text-white shadow-[0_16px_36px_-18px_rgba(62,3,179,0.8)] lg:block" style={{ background: GRADIEN }}>
          <span className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
          <span className="pointer-events-none absolute -bottom-16 right-32 h-32 w-32 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }} />
          <div className="relative flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: "rgba(255,255,255,0.16)" }}>
              <Settings size={22} />
            </span>
            <h1 className="min-w-0 flex-1 text-lg font-extrabold lg:text-xl">Pengaturan Sistem</h1>
            {data && (
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold sm:inline-flex" style={{ background: "rgba(255,255,255,0.16)" }}>
                <ToggleRight size={14} /> {jumlahAktif}/2 fitur aktif
              </span>
            )}
          </div>
        </div>

        <div className={`grid grid-cols-1 items-start gap-5 ${superAdmin ? "lg:grid-cols-[minmax(0,1fr)_22rem]" : ""}`}>
          <section>
            <JudulBagian ikon={ToggleRight}>Akses Fitur Kelas XII</JudulBagian>
            {loading || !data ? (
              <div className="flex items-center justify-center gap-2 rounded-3xl bg-white py-14 text-sm font-semibold text-slate-400 dark:bg-slate-800">
                <Loader2 size={16} className="animate-spin" /> Memuat…
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <KartuFitur ikon={Briefcase} judul="Menu PKL / Magang"
                    keterangan="Siswa kelas XII bisa membuka menu PKL (Penempatan, Absensi, Rekap). Kelas X/XI tetap terkunci; guru dan admin selalu bisa mengelola data PKL."
                    checked={data.magangAktif} saving={saving === "magangAktif"} onToggle={() => toggle("magangAktif")} />
                  <KartuFitur ikon={FileText} judul="Menu UKK"
                    keterangan="Siswa kelas XII bisa membuka menu UKK (Jadwal & Soal, Nilai Saya). Kelas X/XI tetap terkunci; guru dan admin selalu bisa menyiapkan jadwal dan soal."
                    checked={data.ukkAktif} saving={saving === "ukkAktif"} onToggle={() => toggle("ukkAktif")} />
                </div>
                <div className="flex items-start gap-3 rounded-2xl bg-[#7C3AED]/[0.07] px-4 py-3.5 dark:bg-[#7C3AED]/15">
                  <Info size={16} className="mt-0.5 shrink-0 text-[#6D28D9] dark:text-[#C4B5FD]" />
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    Periode PKL dan UKK berbeda tiap tahun ajaran, jadi saklar tidak menyala otomatis. Nyalakan saat jadwal resmi dimulai dan matikan setelah selesai. Perubahan langsung berlaku untuk semua siswa kelas XII.
                  </p>
                </div>
              </div>
            )}
          </section>

          {superAdmin && (
            <section>
              <JudulBagian ikon={UsersRound}>Akun & Pengguna</JudulBagian>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                <KartuAkun ikon={GraduationCap} warna="#0EA5E9" judul="Kelola Guru" keterangan="Akun, mapel, dan wali kelas" onClick={() => setKelolaGuru(true)} />
                <KartuAkun ikon={ShieldCheck} warna="#7C3AED" judul="Kelola Admin" keterangan="Daftar dan password admin" onClick={() => setKelolaAdmin(true)} />
                <KartuAkun ikon={FileSpreadsheet} warna="#16A34A" judul="Impor Siswa Massal" keterangan="Tambah banyak siswa dari Excel" onClick={() => setImpor(true)} />
                <KartuAkun ikon={UserPlus} warna="#F26A3D" judul="Buat Akun" keterangan="Admin, guru, atau siswa baru" onClick={() => setBuatAkun(true)} />
              </div>
            </section>
          )}
        </div>
      </div>

      {superAdmin && (
        <>
          <KelolaGuruModal open={kelolaGuru} kelasList={kelasList} onClose={() => setKelolaGuru(false)}
            onResetPassword={setResetTarget} onLihatPassword={setLihatGuru} onChanged={muatKelas} />
          <KelolaAdminModal open={kelolaAdmin} onClose={() => setKelolaAdmin(false)} onResetPassword={setResetTarget} />
          <ImportSiswaModal open={impor} onClose={() => setImpor(false)} onImported={muatKelas} />
          <CreateAccountModal open={buatAkun} kelasList={kelasList.map((k) => ({ id: k.id, nama: k.nama }))}
            onClose={() => setBuatAkun(false)} onCreated={muatKelas} />
        </>
      )}

      {lihatGuru && (
        <PasswordSiswaModal jenis="guru" userId={lihatGuru.id} nama={lihatGuru.nama}
          onClose={() => setLihatGuru(null)}
          onReset={() => { setResetTarget(lihatGuru); setLihatGuru(null); }} />
      )}

      {resetTarget && (
        <ResetPasswordModal userId={resetTarget.id} userName={resetTarget.nama} loginId={resetTarget.loginId}
          mustChangePassword={resetTarget.mustChangePassword}
          onClose={() => setResetTarget(null)} onSuccess={muatKelas} />
      )}
    </div>
  );
}
