"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  CalendarDays, User, GraduationCap, BookOpen, Phone, UserCheck, Users, Pencil, X, MapPin, CheckCircle2, Hash, KeyRound,
  Eye, Trash2, Lock, IdCard, ShieldCheck, AlertCircle, MessageCircle, School, type LucideIcon,
} from "lucide-react";
import { type SiswaCardData, getNama, kelasShort, formatTempatTanggalLahir, formatAlamatLengkap, completeness, missingFields, waLink } from "./shared";
import { ZoomAvatar as Avatar } from "./ZoomAvatar";
import { ProgressRing } from "./ProgressRing";
import { useSheetHeader } from "@/components/app/AppUI";
import { AppSheet } from "@/components/app/AppSheet";
import { namaSiswa, namaOrang } from "@/lib/nama";

const GRADIEN = "linear-gradient(140deg, #2D0281 0%, #3E03B3 50%, #7C3AED 100%)";

type Baris = { icon: LucideIcon; label: string; value: string | null | undefined; href?: string | null; lebar?: boolean };

function Bagian({ ikon: Ikon, judul, aksi, children, className = "" }: { ikon: LucideIcon; judul: string; aksi?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-white p-5 shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] dark:bg-[#1E293B] ${className}`}>
      <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-slate-700/60">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"><Ikon size={16} /></span>
        <h3 className="min-w-0 flex-1 truncate text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">{judul}</h3>
        {aksi}
      </div>
      {children}
    </section>
  );
}

function Info({ icon: Icon, label, value, href, lebar }: Baris) {
  return (
    <div className={`flex items-start gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70 ${lebar ? "sm:col-span-2" : ""}`}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#6D28D9] shadow-sm dark:bg-slate-700 dark:text-[#C4B5FD]"><Icon size={14} /></span>
      <div className="min-w-0">
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        {href && value ? (
          <a href={href} target="_blank" rel="noopener noreferrer" title="Kirim pesan WhatsApp"
            className="mt-0.5 inline-flex items-center gap-1.5 break-words text-sm font-bold text-[#6D28D9] hover:underline dark:text-[#C4B5FD]">
            {value} <MessageCircle size={13} />
          </a>
        ) : (
          <p className={`mt-0.5 break-words text-sm font-bold ${value ? "text-slate-800 dark:text-slate-100" : "text-slate-300 dark:text-slate-600"}`}>{value || "Belum diisi"}</p>
        )}
      </div>
    </div>
  );
}

function TileHero({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl px-4 py-3" style={{ background: "rgba(255,255,255,0.12)" }}>
      <p className="flex items-center gap-1.5 text-[10.5px] font-semibold" style={{ color: "rgba(255,255,255,0.75)" }}><Icon size={12} />{label}</p>
      <div className="mt-1" style={{ color: "#FFFFFF" }}>{children}</div>
    </div>
  );
}

function TombolAksi({ icon: Icon, label, onClick, nada = "ungu" }: { icon: LucideIcon; label: string; onClick: () => void; nada?: "ungu" | "merah" }) {
  return (
    <button type="button" onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-sm font-bold transition-colors ${
        nada === "merah"
          ? "bg-[#DC2626]/[0.07] text-[#B91C1C] hover:bg-[#DC2626]/[0.12] dark:bg-[#DC2626]/15 dark:text-[#FCA5A5]"
          : "bg-slate-50 text-slate-700 hover:bg-[#7C3AED]/10 hover:text-[#6D28D9] dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-[#7C3AED]/20"
      }`}>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${nada === "merah" ? "bg-white text-[#DC2626] dark:bg-slate-800" : "bg-white text-[#6D28D9] shadow-sm dark:bg-slate-700 dark:text-[#C4B5FD]"}`}><Icon size={14} /></span>
      {label}
    </button>
  );
}

export function SiswaDetailModal({ siswa, onEdit, onResetPassword, onLihatPassword, onImpersonate, onKeluarkan, onClose }: {
  siswa: SiswaCardData; onEdit?: () => void; onResetPassword?: () => void; onLihatPassword?: () => void; onImpersonate?: () => void; onKeluarkan?: () => void; onClose: () => void;
}) {
  const h = useSheetHeader("#3E03B3");
  const displayNama = namaSiswa(getNama(siswa));
  const tempatTanggal = formatTempatTanggalLahir(siswa.tempatLahir, siswa.tanggalLahir);
  const waliKelas = siswa.kelas.waliKelasGuru?.user.nama ? namaOrang(siswa.kelas.waliKelasGuru.user.nama) : null;
  const alamatLengkap = formatAlamatLengkap(siswa);
  const pct = completeness(siswa);
  const missing = missingFields(siswa);
  const sudahGanti = siswa.user ? siswa.user.mustChangePassword === false : null;
  const labelPassword = sudahGanti === null ? "Belum ada akun" : sudahGanti ? "Sudah diganti" : "Masih NIS";
  const akun = !!siswa.user;

  const pribadi: Baris[] = [
    { icon: CalendarDays, label: "Tempat, tanggal lahir", value: tempatTanggal, lebar: true },
    { icon: User, label: "Jenis kelamin", value: siswa.jenisKelamin },
    { icon: Phone, label: "No. HP", value: siswa.noHp, href: waLink(siswa.noHp) },
    { icon: MapPin, label: "Alamat", value: alamatLengkap, lebar: true },
  ];
  const sekolah: Baris[] = [
    { icon: Hash, label: "NIS", value: siswa.nis },
    { icon: GraduationCap, label: "Kelas", value: kelasShort(siswa.kelas.nama) },
    { icon: BookOpen, label: "Jurusan", value: siswa.jurusan },
    { icon: CalendarDays, label: "Angkatan", value: siswa.angkatan ? String(siswa.angkatan) : null },
    { icon: UserCheck, label: "Wali kelas", value: waliKelas },
    { icon: Users, label: "Nama orang tua", value: siswa.namaOrtu },
  ];

  useEffect(() => {
    if (h.app) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [h.app, onClose]);

  if (h.app as boolean) {
    const aksiApp = [
      onEdit && { icon: Pencil, label: "Edit", onClick: onEdit, utama: true },
      onLihatPassword && akun && { icon: Lock, label: "Password", onClick: onLihatPassword },
      onResetPassword && akun && { icon: KeyRound, label: "Reset", onClick: onResetPassword },
      onImpersonate && akun && { icon: Eye, label: "Pantau", onClick: onImpersonate },
      onKeluarkan && { icon: Trash2, label: "Keluarkan", onClick: onKeluarkan, merah: true },
    ].filter(Boolean) as { icon: LucideIcon; label: string; onClick: () => void; utama?: boolean; merah?: boolean }[];

    const barisApp = (r: Baris) => (
      <div key={r.label} className="flex items-start gap-3 px-3.5 py-2.5">
        <r.icon size={14} className="mt-0.5 shrink-0 text-[#6D28D9] dark:text-[#C4B5FD]" />
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">{r.label}</p>
          {r.href && r.value ? (
            <a href={r.href} target="_blank" rel="noopener noreferrer" className="break-words text-[13px] font-bold text-[#6D28D9] underline dark:text-[#C4B5FD]">{r.value}</a>
          ) : (
            <p className={`break-words text-[13px] font-bold ${r.value ? "text-slate-900 dark:text-white" : "text-slate-300 dark:text-slate-600"}`}>{r.value || "Belum diisi"}</p>
          )}
        </div>
      </div>
    );

    return (
      <AppSheet open onClose={onClose} title={displayNama}>
        <div className="relative overflow-hidden rounded-3xl p-4" style={{ background: GRADIEN, color: "#FFFFFF" }}>
          <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
          <div className="relative flex items-center gap-3">
            <div className="rounded-2xl p-0.5" style={{ background: "rgba(255,255,255,0.25)" }}>
              <Avatar src={siswa.user?.fotoProfil} nama={displayNama} sizePx={52} fallbackBg="rgba(255,255,255,0.22)" textClassName="text-base font-extrabold" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-lg px-2 py-0.5 text-[10.5px] font-bold" style={{ background: "rgba(255,255,255,0.96)", color: "#2D0281" }}>{kelasShort(siswa.kelas.nama)}</span>
                <span className="rounded-lg px-2 py-0.5 text-[10.5px] font-bold" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}>NIS {siswa.nis}</span>
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold" style={{ color: "rgba(255,255,255,0.85)" }}><KeyRound size={11} />Password {labelPassword.toLowerCase()}</p>
            </div>
          </div>
          <div className="relative mt-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: "rgba(255,255,255,0.85)" }}>
              <span>Kelengkapan data</span><span className="font-extrabold" style={{ color: "#FFFFFF" }}>{pct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.18)" }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "#FFFFFF" }} />
            </div>
          </div>
        </div>

        {missing.length > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-[#7C3AED]/[0.07] px-3.5 py-2.5 dark:bg-[#7C3AED]/15">
            <AlertCircle size={13} className="mt-0.5 shrink-0 text-[#6D28D9] dark:text-[#C4B5FD]" />
            <p className="text-[11.5px] font-semibold text-slate-700 dark:text-slate-200">Belum lengkap: {missing.map((m) => m.label).join(", ")}</p>
          </div>
        )}

        <p className="mb-1.5 mt-4 px-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Data Pribadi</p>
        <div className="divide-y divide-slate-100 rounded-2xl bg-white shadow-[0_6px_18px_-12px_rgba(45,2,129,0.45)] dark:divide-slate-700/60 dark:bg-[#1E293B]">
          {pribadi.map(barisApp)}
        </div>

        <p className="mb-1.5 mt-4 px-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Data Sekolah</p>
        <div className="divide-y divide-slate-100 rounded-2xl bg-white shadow-[0_6px_18px_-12px_rgba(45,2,129,0.45)] dark:divide-slate-700/60 dark:bg-[#1E293B]">
          {sekolah.filter((r) => r.label !== "NIS" && r.label !== "Kelas").map(barisApp)}
        </div>

        {aksiApp.length > 0 && (
          <div className="mt-4 grid grid-flow-col auto-cols-fr gap-2">
            {aksiApp.map((a) => (
              <button key={a.label} type="button" onClick={a.onClick}
                className={`flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-[11px] font-bold ${
                  a.utama ? "bg-[#3E03B3] text-white" : a.merah ? "bg-[#DC2626]/10 text-[#B91C1C] dark:bg-[#DC2626]/20 dark:text-[#FCA5A5]" : "bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"
                }`}>
                <a.icon size={16} /> {a.label}
              </button>
            ))}
          </div>
        )}
      </AppSheet>
    );
  }

  const adaAksiAkun = (akun && (onLihatPassword || onResetPassword || onImpersonate)) || onKeluarkan;

  return (
    <div data-plain className="fixed inset-0 z-100 flex items-center justify-center p-4 lg:p-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", damping: 26, stiffness: 320 }}
        className="relative z-10 flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] bg-slate-100 shadow-2xl dark:bg-slate-900">

        <div className="relative shrink-0 overflow-hidden px-6 pb-5 pt-6" style={{ background: GRADIEN, color: "#FFFFFF" }}>
          <span className="pointer-events-none absolute -right-14 -top-20 h-56 w-56 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
          <span className="pointer-events-none absolute -bottom-24 left-1/4 h-48 w-48 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }} />
          <button type="button" data-keep-style onClick={onClose} aria-label="Tutup"
            className="absolute right-5 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}>
            <X size={17} />
          </button>

          <div className="relative flex items-center gap-4 pr-12">
            <div className="rounded-[20px] p-1" style={{ background: "rgba(255,255,255,0.22)" }}>
              <Avatar src={siswa.user?.fotoProfil} nama={displayNama} sizePx={76} fallbackBg="rgba(255,255,255,0.22)" textClassName="text-xl font-extrabold" />
            </div>
            <div className="min-w-0">
              <h2 className="break-words text-2xl font-extrabold leading-tight" style={{ color: "#FFFFFF" }}>{displayNama}</h2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <span className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold" style={{ background: "rgba(255,255,255,0.96)", color: "#2D0281" }}><School size={12} />{kelasShort(siswa.kelas.nama)}</span>
                <span className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}><IdCard size={12} />NIS {siswa.nis}</span>
                {siswa.jenisKelamin && <span className="rounded-lg px-2.5 py-1 text-[11px] font-bold" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}>{siswa.jenisKelamin}</span>}
                {siswa.angkatan ? <span className="rounded-lg px-2.5 py-1 text-[11px] font-bold" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}>Angkatan {siswa.angkatan}</span> : null}
              </div>
            </div>
          </div>

          <div className="relative mt-5 grid grid-cols-3 gap-2.5">
            <TileHero icon={CheckCircle2} label="Kelengkapan data">
              <p className="text-lg font-black leading-none tabular-nums">{pct}%</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.18)" }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "#FFFFFF" }} />
              </div>
            </TileHero>
            <TileHero icon={KeyRound} label="Status password">
              <p className="flex items-center gap-1.5 text-sm font-extrabold">
                <span className="h-2 w-2 rounded-full" style={{ background: sudahGanti === null ? "#CBD5E1" : sudahGanti ? "#86EFAC" : "#FCD34D" }} />{labelPassword}
              </p>
            </TileHero>
            <TileHero icon={UserCheck} label="Wali kelas">
              <p className="truncate text-sm font-extrabold" title={waliKelas ?? undefined}>{waliKelas ?? "Belum ditetapkan"}</p>
            </TileHero>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="space-y-4">
              <Bagian ikon={User} judul="Data Pribadi">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">{pribadi.map((r) => <Info key={r.label} {...r} />)}</div>
              </Bagian>
              <Bagian ikon={GraduationCap} judul="Data Sekolah">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">{sekolah.map((r) => <Info key={r.label} {...r} />)}</div>
              </Bagian>
            </div>

            <div className="space-y-4">
              <Bagian ikon={CheckCircle2} judul="Kelengkapan">
                <div className="flex items-center gap-3">
                  <ProgressRing percent={pct} size={44} />
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">{missing.length === 0 ? "Data lengkap" : `${missing.length} data belum diisi`}</p>
                </div>
                {missing.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {missing.map((m) => (
                      <span key={m.key} className="rounded-lg bg-[#7C3AED]/10 px-2.5 py-1 text-[11px] font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">{m.label}</span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-[#86EFAC]"><CheckCircle2 size={13} /> Semua data sudah terisi</p>
                )}
              </Bagian>

              {adaAksiAkun && (
                <Bagian ikon={ShieldCheck} judul="Akun">
                  <div className="space-y-2">
                    {onLihatPassword && akun && <TombolAksi icon={Lock} label="Lihat Password" onClick={onLihatPassword} />}
                    {onResetPassword && akun && <TombolAksi icon={KeyRound} label="Reset Password" onClick={onResetPassword} />}
                    {onImpersonate && akun && <TombolAksi icon={Eye} label="Pantau Akun" onClick={onImpersonate} />}
                    {onKeluarkan && <TombolAksi icon={Trash2} label="Keluarkan Siswa" onClick={onKeluarkan} nada="merah" />}
                  </div>
                </Bagian>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 bg-white px-5 py-3.5 dark:bg-[#1E293B]">
          <button type="button" onClick={onClose}
            className="h-10 rounded-xl bg-slate-100 px-4 text-sm font-bold text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200">
            Tutup
          </button>
          {onEdit && (
            <button type="button" data-keep-style onClick={onEdit}
              className="flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-bold shadow-[0_10px_22px_-12px_rgba(62,3,179,0.8)]" style={{ background: GRADIEN, color: "#FFFFFF" }}>
              <Pencil size={14} /> Edit Data
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
