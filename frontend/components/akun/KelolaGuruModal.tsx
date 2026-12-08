"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap, X, Plus, KeyRound, Eye, Ban, RotateCcw, School, Loader2, Search, BookOpen, UserCheck, UserX, Users,
} from "lucide-react";
import { useToast } from "@/components/shared/ToastSystem";
import { Avatar } from "@/components/shared/Avatar";
import { avatarColor } from "@/components/absensi-harian/shared";
import { KelolaKelasModal, type Guru as GuruRef } from "@/components/absensi-harian/KelolaKelasModal";
import type { Kelas } from "@/components/absensi-harian/types";
import { namaOrang } from "@/lib/nama";

type MapelItem = { id: string; nama: string };

type GuruRow = {
  id: string;
  nama: string;
  loginId: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
  fotoProfil?: string | null;
  guru: {
    id: string;
    nip: string | null;
    noWa: string | null;
    mapelDiampu: MapelItem[];
    kelasWali: { id: string; nama: string }[];
  } | null;
};

export function KelolaGuruModal({
  open, kelasList, onClose, onResetPassword, onLihatPassword, onChanged,
}: {
  open: boolean;
  kelasList: Kelas[];
  onClose: () => void;
  onResetPassword: (target: { id: string; nama: string; loginId?: string; mustChangePassword: boolean }) => void;
  onLihatPassword: (target: { id: string; nama: string; loginId?: string; mustChangePassword: boolean }) => void;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [guruList, setGuruList] = useState<GuruRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [mapelInput, setMapelInput] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [kelolaKelasOpen, setKelolaKelasOpen] = useState(false);
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState<"semua" | "aktif" | "nonaktif" | "wali">("semua");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users/guru", { cache: "no-store" });
      if (res.ok) setGuruList(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (open) load(); }, [open, load]);

  async function tambahMapel(guruId: string) {
    const nama = (mapelInput[guruId] ?? "").trim();
    if (!nama) return;
    setBusyId(guruId);
    try {
      const res = await fetch(`/api/mapel/guru/${guruId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama }),
      });
      if (res.ok) {
        setMapelInput((prev) => ({ ...prev, [guruId]: "" }));
        load();
      } else {
        const d = await res.json().catch(() => null);
        toast.error(d?.message ?? "Gagal menambah mapel", "");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function hapusMapel(guruId: string, mapelId: string) {
    setBusyId(guruId);
    try {
      const res = await fetch(`/api/mapel/guru/${guruId}/${mapelId}`, { method: "DELETE" });
      if (res.ok) load();
      else {
        const d = await res.json().catch(() => null);
        toast.error(d?.message ?? "Gagal menghapus mapel", "");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function toggleAktif(g: GuruRow) {
    const nama = namaOrang(g.nama);
    if (g.isActive) {
      const ok = await toast.confirm(
        "Nonaktifkan akun guru ini?",
        `Akun ${nama} tidak akan bisa login lagi. Data & riwayat (materi, nilai UKK, bimbingan magang, dsb) tetap tersimpan. Lanjutkan?`,
        "Ya, Nonaktifkan",
      );
      if (!ok) return;
    }
    setBusyId(g.id);
    try {
      const res = await fetch(`/api/users/guru/${g.id}/${g.isActive ? "nonaktifkan" : "aktifkan"}`, { method: "PATCH" });
      const d = await res.json().catch(() => null);
      if (res.ok) {
        toast.success(g.isActive ? "Akun dinonaktifkan" : "Akun diaktifkan kembali", "");
        load();
        onChanged();
      } else {
        toast.error(d?.message ?? "Gagal memproses akun", "");
      }
    } finally {
      setBusyId(null);
    }
  }

  const guruRefList: GuruRef[] = guruList
    .filter((g) => g.guru)
    .map((g) => ({ id: g.guru!.id, user: { id: g.id, nama: namaOrang(g.nama) } }));

  const jumlahAktif = guruList.filter((g) => g.isActive).length;
  const jumlahWali = guruList.filter((g) => (g.guru?.kelasWali.length ?? 0) > 0).length;
  const q = cari.trim().toLowerCase();
  const tampil = guruList
    .filter((g) => (filter === "aktif" ? g.isActive : filter === "nonaktif" ? !g.isActive : filter === "wali" ? (g.guru?.kelasWali.length ?? 0) > 0 : true))
    .filter((g) => !q || [g.nama, g.loginId ?? "", g.guru?.nip ?? "", ...(g.guru?.mapelDiampu ?? []).map((m) => m.nama)].some((v) => v.toLowerCase().includes(q)));

  const statistik = [
    { label: "Total", nilai: guruList.length, ikon: Users },
    { label: "Aktif", nilai: jumlahAktif, ikon: UserCheck },
    { label: "Nonaktif", nilai: guruList.length - jumlahAktif, ikon: UserX },
    { label: "Wali kelas", nilai: jumlahWali, ikon: School },
  ];
  const pilihanFilter = [
    { key: "semua", label: "Semua" },
    { key: "aktif", label: "Aktif" },
    { key: "nonaktif", label: "Nonaktif" },
    { key: "wali", label: "Wali kelas" },
  ] as const;

  return (
    <AnimatePresence>
      {open && (
        <div data-plain className="fixed inset-0 z-60 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose} className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="relative z-10 flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[28px] bg-slate-100 shadow-2xl dark:bg-slate-900 sm:h-[88dvh] sm:rounded-[28px]">

            <div className="relative shrink-0 overflow-hidden px-5 pb-5 pt-5 sm:px-6" style={{ background: "linear-gradient(140deg, #2D0281 0%, #3E03B3 50%, #7C3AED 100%)", color: "#FFFFFF" }}>
              <span className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
              <span className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }} />
              <div className="relative flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: "rgba(255,255,255,0.16)" }}><GraduationCap size={20} /></span>
                <h2 className="min-w-0 flex-1 truncate text-lg font-extrabold" style={{ color: "#FFFFFF" }}>Kelola Guru</h2>
                <button type="button" data-keep-style onClick={() => setKelolaKelasOpen(true)}
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-opacity hover:opacity-90" style={{ background: "rgba(255,255,255,0.96)", color: "#2D0281" }}>
                  <School size={14} /> <span className="hidden sm:inline">Atur Wali Kelas</span>
                </button>
                <button type="button" data-keep-style onClick={onClose} aria-label="Tutup"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}>
                  <X size={17} />
                </button>
              </div>

              <div className="relative mt-4 grid grid-cols-4 gap-2">
                {statistik.map((s) => (
                  <div key={s.label} className="rounded-2xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.12)" }}>
                    <p className="flex items-center gap-1 text-[10.5px] font-semibold" style={{ color: "rgba(255,255,255,0.75)" }}><s.ikon size={11} />{s.label}</p>
                    <p className="mt-0.5 text-xl font-black leading-none tabular-nums" style={{ color: "#FFFFFF" }}>{loading ? "–" : s.nilai}</p>
                  </div>
                ))}
              </div>

              <div className="relative mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative min-w-0 flex-1">
                  <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "rgba(255,255,255,0.75)" }} />
                  <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama, ID login, NIP, atau mapel..."
                    className="h-10 w-full rounded-xl border-0 pl-10 pr-3 text-sm font-semibold outline-none placeholder:text-white/70 focus:ring-2 focus:ring-white/40"
                    style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }} />
                </div>
                <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
                  {pilihanFilter.map((f) => (
                    <button key={f.key} type="button" data-keep-style onClick={() => setFilter(f.key)}
                      className="h-9 shrink-0 rounded-xl px-3.5 text-xs font-bold transition-colors"
                      style={filter === f.key ? { background: "rgba(255,255,255,0.96)", color: "#2D0281" } : { background: "rgba(255,255,255,0.14)", color: "#FFFFFF" }}>
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
              {loading ? (
                <div className="grid gap-3 lg:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-52 animate-pulse rounded-3xl bg-white dark:bg-[#1E293B]" />
                  ))}
                </div>
              ) : tampil.length === 0 ? (
                <div className="flex h-full min-h-[16rem] flex-col items-center justify-center gap-3 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"><GraduationCap size={28} /></span>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white">{guruList.length === 0 ? "Belum ada akun guru" : "Tidak ada guru yang cocok"}</p>
                  {guruList.length === 0 && <p className="max-w-xs text-xs text-slate-500 dark:text-slate-400">Buat akun guru lewat menu Buat Akun.</p>}
                </div>
              ) : (
                <div className="grid items-start gap-3 lg:grid-cols-2">
                  {tampil.map((g) => {
                    const nama = namaOrang(g.nama);
                    const busy = busyId === g.id;
                    const mapel = g.guru?.mapelDiampu ?? [];
                    const wali = g.guru?.kelasWali ?? [];
                    return (
                      <div key={g.id}
                        className={`flex flex-col rounded-3xl bg-white p-4 shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] transition-opacity dark:bg-[#1E293B] ${g.isActive ? "" : "opacity-75"}`}>
                        <div className="flex items-center gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-700/60">
                          <div className={g.isActive ? "" : "grayscale"}>
                            <Avatar src={g.fotoProfil} nama={nama} sizePx={44} fallbackBg={avatarColor(nama)} textClassName="text-xs font-extrabold" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{nama}</p>
                            <p className="truncate text-[11px] font-semibold text-slate-400">
                              {g.loginId ?? "—"}{g.guru?.nip ? ` · NIP ${g.guru.nip}` : ""}
                            </p>
                          </div>
                          <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
                            g.isActive ? "bg-[#16A34A]/10 text-[#15803D] dark:bg-[#16A34A]/20 dark:text-[#86EFAC]" : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
                          }`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${g.isActive ? "bg-[#16A34A]" : "bg-slate-400"}`} />
                            {g.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </div>

                        <div className="mt-3.5 space-y-3">
                          <div>
                            <p className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400"><BookOpen size={11} /> Mapel diampu</p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {mapel.map((m) => (
                                <span key={m.id} className="group flex items-center gap-1 rounded-lg bg-[#7C3AED]/10 py-1 pl-2.5 pr-1 text-[11px] font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
                                  {m.nama}
                                  <button type="button" disabled={busy} onClick={() => hapusMapel(g.id, m.id)} aria-label={`Hapus ${m.nama}`}
                                    className="flex h-4 w-4 items-center justify-center rounded-md opacity-60 hover:bg-[#7C3AED]/20 hover:opacity-100 disabled:opacity-30">
                                    <X size={10} />
                                  </button>
                                </span>
                              ))}
                              <span className="flex items-center rounded-lg bg-slate-50 pr-0.5 dark:bg-slate-800">
                                <input
                                  value={mapelInput[g.id] ?? ""}
                                  onChange={(e) => setMapelInput((prev) => ({ ...prev, [g.id]: e.target.value }))}
                                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambahMapel(g.id); } }}
                                  placeholder="Tambah mapel"
                                  className="h-7 w-28 border-0 bg-transparent px-2.5 text-[11px] font-semibold text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200"
                                />
                                <button type="button" disabled={busy || !(mapelInput[g.id] ?? "").trim()} onClick={() => tambahMapel(g.id)} aria-label="Tambah mapel"
                                  className="flex h-6 w-6 items-center justify-center rounded-md bg-[#3E03B3] text-white disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-700">
                                  {busy ? <Loader2 size={11} className="animate-spin" /> : <Plus size={12} />}
                                </button>
                              </span>
                            </div>
                          </div>

                          <div>
                            <p className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400"><School size={11} /> Wali kelas</p>
                            <div className="flex flex-wrap gap-1.5">
                              {wali.length === 0 ? (
                                <span className="text-[11px] font-semibold text-slate-400">Bukan wali kelas</span>
                              ) : wali.map((k) => (
                                <span key={k.id} className="rounded-lg px-2.5 py-1 text-[11px] font-bold" style={{ background: "#3E03B3", color: "#FFFFFF" }}>{k.nama}</span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-3 gap-1.5">
                          <button type="button" data-keep-style
                            onClick={() => onLihatPassword({ id: g.id, nama, loginId: g.loginId ?? undefined, mustChangePassword: g.mustChangePassword })}
                            className="flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11px] font-bold" style={{ background: "linear-gradient(140deg, #3E03B3 0%, #7C3AED 100%)", color: "#FFFFFF" }}>
                            <Eye size={13} /> Password
                          </button>
                          <button type="button" disabled={!g.loginId}
                            onClick={() => onResetPassword({ id: g.id, nama, loginId: g.loginId ?? undefined, mustChangePassword: g.mustChangePassword })}
                            className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#7C3AED]/10 text-[11px] font-bold text-[#6D28D9] hover:bg-[#7C3AED]/20 disabled:opacity-40 dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
                            <KeyRound size={13} /> Reset
                          </button>
                          <button type="button" disabled={busy} onClick={() => toggleAktif(g)}
                            className={`flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11px] font-bold disabled:opacity-40 ${
                              g.isActive
                                ? "bg-[#DC2626]/10 text-[#B91C1C] hover:bg-[#DC2626]/15 dark:bg-[#DC2626]/20 dark:text-[#FCA5A5]"
                                : "bg-[#16A34A]/10 text-[#15803D] hover:bg-[#16A34A]/15 dark:bg-[#16A34A]/20 dark:text-[#86EFAC]"
                            }`}>
                            {busy ? <Loader2 size={13} className="animate-spin" /> : g.isActive ? <Ban size={13} /> : <RotateCcw size={13} />}
                            {g.isActive ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>

          {kelolaKelasOpen && (
            <KelolaKelasModal
              kelasList={kelasList}
              guruList={guruRefList}
              onClose={() => setKelolaKelasOpen(false)}
              onSaved={() => { load(); onChanged(); }}
            />
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
