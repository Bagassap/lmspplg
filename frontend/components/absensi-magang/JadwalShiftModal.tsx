"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CalendarClock, Check, ChevronLeft, Clock, Loader2, Moon, Search, Shuffle, Sun, Sunrise, X, type LucideIcon } from "lucide-react";
import { Portal } from "@/components/shared/Portal";
import { Avatar } from "@/components/shared/Avatar";
import { useToast } from "@/components/shared/ToastSystem";
import { namaSiswa } from "@/lib/nama";
import { warnaInisial } from "@/lib/inisial";

type Mode = "NORMAL" | "KHUSUS" | "BEBAS";

type BarisJadwal = {
  id: string;
  jadwalMode: Mode;
  hadirMulai: number | null;
  hadirSelesai: number | null;
  pulangMulai: number | null;
  pulangSelesai: number | null;
  catatanJadwal: string | null;
  tempatMagang: { id: string; namaTempat: string };
  siswa: { id: string; nis: string; user: { nama: string; fotoProfil?: string | null } | null; kelas: { nama: string } | null };
};

const GRADIEN = "linear-gradient(135deg, #2D0281 0%, #3E03B3 45%, #7C3AED 100%)";

const PRESET: { label: string; ikon: LucideIcon; jam: [number, number, number, number] }[] = [
  { label: "Shift Pagi", ikon: Sunrise, jam: [5 * 60, 7 * 60, 13 * 60, 15 * 60] },
  { label: "Shift Siang", ikon: Sun, jam: [12 * 60, 14 * 60, 20 * 60, 22 * 60] },
  { label: "Shift Malam", ikon: Moon, jam: [20 * 60, 22 * 60, 5 * 60, 7 * 60] },
];

function keJam(menit: number | null) {
  if (menit == null) return "";
  return `${String(Math.floor(menit / 60)).padStart(2, "0")}:${String(menit % 60).padStart(2, "0")}`;
}

function dariJam(v: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function labelMenit(m: number) {
  return keJam(m).replace(":", ".");
}

export function labelJadwal(b: Pick<BarisJadwal, "jadwalMode" | "hadirMulai" | "hadirSelesai" | "pulangMulai" | "pulangSelesai">) {
  if (b.jadwalMode === "BEBAS") return "Jam bebas";
  if (b.jadwalMode === "KHUSUS" && b.hadirMulai != null && b.pulangMulai != null && b.hadirSelesai != null && b.pulangSelesai != null) {
    return `${labelMenit(b.hadirMulai)}–${labelMenit(b.hadirSelesai)} · ${labelMenit(b.pulangMulai)}–${labelMenit(b.pulangSelesai)}`;
  }
  return "07.00–10.00 · 15.00–17.00";
}

function ChipMode({ mode }: { mode: Mode }) {
  const gaya = mode === "KHUSUS"
    ? "bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"
    : mode === "BEBAS"
      ? "bg-[#F59E0B]/12 text-[#B45309] dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]"
      : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300";
  return <span className={`inline-flex shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-bold ${gaya}`}>{mode === "KHUSUS" ? "Shift khusus" : mode === "BEBAS" ? "Jam bebas" : "Normal"}</span>;
}

function PilihanMode({ aktif, ikon: Ikon, judul, keterangan, onClick }: { aktif: boolean; ikon: LucideIcon; judul: string; keterangan: string; onClick: () => void }) {
  return (
    <button type="button" data-keep-style onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-all ${aktif ? "bg-[#7C3AED]/10 ring-2 ring-[#7C3AED] dark:bg-[#7C3AED]/20" : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/60 dark:hover:bg-slate-900"}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${aktif ? "text-white" : "bg-white text-slate-500 dark:bg-slate-800 dark:text-slate-300"}`} style={aktif ? { background: GRADIEN } : undefined}>
        <Ikon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold text-slate-900 dark:text-white">{judul}</span>
        <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">{keterangan}</span>
      </span>
      {aktif && <Check size={16} className="shrink-0 text-[#6D28D9] dark:text-[#C4B5FD]" />}
    </button>
  );
}

const INPUT_JAM = "w-full rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm font-bold tabular-nums text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] dark:bg-slate-900/60 dark:text-slate-100";

function Editor({ baris, onBatal, onTersimpan }: { baris: BarisJadwal; onBatal: () => void; onTersimpan: (b: BarisJadwal) => void }) {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(baris.jadwalMode);
  const [jam, setJam] = useState<[string, string, string, string]>([
    keJam(baris.hadirMulai ?? 5 * 60), keJam(baris.hadirSelesai ?? 7 * 60), keJam(baris.pulangMulai ?? 13 * 60), keJam(baris.pulangSelesai ?? 15 * 60),
  ]);
  const [catatan, setCatatan] = useState(baris.catatanJadwal ?? "");
  const [simpan, setSimpan] = useState(false);
  const [galat, setGalat] = useState("");

  const menit = jam.map(dariJam);
  const lintasHari = mode === "KHUSUS" && menit[2] != null && menit[0] != null && menit[2] < menit[0];

  async function kirim() {
    setGalat("");
    if (mode === "KHUSUS" && menit.some((m) => m == null)) { setGalat("Lengkapi keempat jam shift."); return; }
    setSimpan(true);
    try {
      const body = mode === "KHUSUS"
        ? { jadwalMode: mode, hadirMulai: menit[0], hadirSelesai: menit[1], pulangMulai: menit[2], pulangSelesai: menit[3], catatanJadwal: catatan }
        : { jadwalMode: mode, catatanJadwal: catatan };
      const res = await fetch(`/api/magang/penempatan/${baris.id}/jadwal`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const pesan = Array.isArray(data?.message) ? data.message.join(", ") : data?.message ?? "Gagal menyimpan jadwal";
        setGalat(pesan);
        return;
      }
      toast.success("Jadwal absen disimpan", namaSiswa(baris.siswa.user?.nama ?? ""));
      onTersimpan({ ...baris, ...data });
    } finally {
      setSimpan(false);
    }
  }

  const nama = namaSiswa(baris.siswa.user?.nama ?? "Siswa");
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        <div className="flex items-center gap-3">
          <button type="button" data-keep-style onClick={onBatal} aria-label="Kembali ke daftar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 lg:hidden dark:bg-slate-700 dark:text-slate-300">
            <ChevronLeft size={17} />
          </button>
          <Avatar src={baris.siswa.user?.fotoProfil} nama={nama} sizePx={40} fallbackBg={warnaInisial(nama)} textClassName="text-xs font-bold" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{nama}</p>
            <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{baris.tempatMagang.namaTempat}</p>
          </div>
        </div>

        <div className="space-y-2">
          <PilihanMode aktif={mode === "NORMAL"} ikon={Clock} judul="Jadwal normal" keterangan="Datang 07.00–10.00 · Pulang 15.00–17.00" onClick={() => setMode("NORMAL")} />
          <PilihanMode aktif={mode === "KHUSUS"} ikon={CalendarClock} judul="Shift khusus" keterangan="Jam datang dan pulang sesuai shift instansi" onClick={() => setMode("KHUSUS")} />
          <PilihanMode aktif={mode === "BEBAS"} ikon={Shuffle} judul="Jam bebas" keterangan="Shift bergilir, absen bisa kapan saja" onClick={() => setMode("BEBAS")} />
        </div>

        {mode === "KHUSUS" && (
          <div className="space-y-3 rounded-2xl bg-white p-4 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.15)] dark:bg-slate-800">
            <div className="flex flex-wrap gap-1.5">
              {PRESET.map((p) => (
                <button key={p.label} type="button" data-keep-style onClick={() => setJam(p.jam.map(keJam) as [string, string, string, string])}
                  className="flex items-center gap-1.5 rounded-full bg-[#7C3AED]/10 px-3 py-1.5 text-[11px] font-bold text-[#5B21B6] hover:bg-[#7C3AED]/20 dark:bg-[#7C3AED]/25 dark:text-[#DDD6FE]">
                  <p.ikon size={12} />{p.label}
                </button>
              ))}
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">Absen datang</p>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <input type="time" value={jam[0]} onChange={(e) => setJam([e.target.value, jam[1], jam[2], jam[3]])} className={INPUT_JAM} aria-label="Datang mulai" />
                <span className="text-xs font-bold text-slate-400">s/d</span>
                <input type="time" value={jam[1]} onChange={(e) => setJam([jam[0], e.target.value, jam[2], jam[3]])} className={INPUT_JAM} aria-label="Datang selesai" />
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">Absen pulang</p>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <input type="time" value={jam[2]} onChange={(e) => setJam([jam[0], jam[1], e.target.value, jam[3]])} className={INPUT_JAM} aria-label="Pulang mulai" />
                <span className="text-xs font-bold text-slate-400">s/d</span>
                <input type="time" value={jam[3]} onChange={(e) => setJam([jam[0], jam[1], jam[2], e.target.value])} className={INPUT_JAM} aria-label="Pulang selesai" />
              </div>
            </div>
            {lintasHari && (
              <p className="flex items-start gap-2 rounded-xl bg-[#7C3AED]/[0.07] px-3 py-2.5 text-[11px] font-semibold leading-relaxed text-[#5B21B6] dark:bg-[#7C3AED]/15 dark:text-[#DDD6FE]">
                <Moon size={13} className="mt-0.5 shrink-0" />Shift malam: absen pulang dilakukan keesokan paginya dan tetap tercatat di tanggal absen datang.
              </p>
            )}
          </div>
        )}

        {mode !== "NORMAL" && (
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">Catatan (opsional)</span>
            <input value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={200} placeholder="Contoh: shift sesuai jadwal toko"
              className="w-full rounded-xl border-0 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] dark:bg-slate-900/60 dark:text-slate-100" />
          </label>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 bg-white px-5 py-4 dark:bg-slate-800">
        <p className="min-w-0 flex-1 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">{galat}</p>
        <button type="button" data-keep-style onClick={onBatal}
          className="h-10 rounded-xl bg-slate-100 px-4 text-sm font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-200">Batal</button>
        <button type="button" data-keep-style onClick={kirim} disabled={simpan}
          className="flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white disabled:opacity-60" style={{ background: GRADIEN }}>
          {simpan && <Loader2 size={14} className="animate-spin" />}Simpan
        </button>
      </div>
    </div>
  );
}

export function JadwalShiftModal({ tempatId, onClose }: { tempatId?: string; onClose: () => void }) {
  const [rows, setRows] = useState<BarisJadwal[]>([]);
  const [loading, setLoading] = useState(true);
  const [cari, setCari] = useState("");
  const [hanyaTempat, setHanyaTempat] = useState(!!tempatId);
  const [dipilih, setDipilih] = useState<string | null>(null);

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/magang/penempatan/jadwal", { cache: "no-store" });
      const data = await res.json().catch(() => []);
      setRows(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return rows
      .filter((r) => (hanyaTempat && tempatId ? r.tempatMagang.id === tempatId : true))
      .filter((r) => (q ? (r.siswa.user?.nama ?? "").toLowerCase().includes(q) || r.tempatMagang.namaTempat.toLowerCase().includes(q) : true));
  }, [rows, cari, hanyaTempat, tempatId]);

  const jumlahShift = rows.filter((r) => r.jadwalMode !== "NORMAL").length;
  const baris = rows.find((r) => r.id === dipilih) ?? null;

  return (
    <Portal>
      <div data-plain className="fixed inset-0 z-[80] flex items-end justify-center lg:items-center lg:p-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", damping: 26, stiffness: 320 }}
          className="relative z-10 flex h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[28px] bg-slate-100 shadow-2xl dark:bg-slate-900 lg:h-[80dvh] lg:rounded-[28px]">
          <div className="relative flex shrink-0 items-center gap-3 overflow-hidden px-6 py-4 text-white" style={{ background: GRADIEN }}>
            <span className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ background: "rgba(255,255,255,0.16)" }}>
              <CalendarClock size={19} />
            </span>
            <h2 className="relative min-w-0 flex-1 truncate text-base font-extrabold">Jadwal Shift PKL</h2>
            <span className="relative hidden rounded-full px-3 py-1 text-[11px] font-bold sm:inline" style={{ background: "rgba(255,255,255,0.16)" }}>{jumlahShift} siswa shift</span>
            <button type="button" onClick={onClose} aria-label="Tutup" className="relative flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)" }}>
              <X size={17} />
            </button>
          </div>

          <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className={`min-h-0 flex-col ${baris ? "hidden lg:flex" : "flex"}`}>
              <div className="shrink-0 space-y-2.5 p-4">
                <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-[#7C3AED] dark:bg-slate-800">
                  <Search size={15} className="shrink-0 text-slate-400" />
                  <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari siswa atau instansi..." aria-label="Cari siswa atau instansi"
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100" />
                </label>
                {tempatId && (
                  <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm dark:bg-slate-800">
                    {([[true, "Tempat terpilih"], [false, "Semua tempat"]] as const).map(([v, l]) => (
                      <button key={l} type="button" data-keep-style onClick={() => setHanyaTempat(v)}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${hanyaTempat === v ? "text-white" : "text-slate-500 dark:text-slate-400"}`}
                        style={hanyaTempat === v ? { background: GRADIEN } : undefined}>{l}</button>
                    ))}
                  </div>
                )}
              </div>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-4">
                {loading ? (
                  [0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-white dark:bg-slate-800" />)
                ) : tampil.length === 0 ? (
                  <p className="py-12 text-center text-sm font-semibold text-slate-400">Tidak ada siswa PKL aktif</p>
                ) : tampil.map((r) => {
                  const nama = namaSiswa(r.siswa.user?.nama ?? "Siswa");
                  const aktif = r.id === dipilih;
                  return (
                    <button key={r.id} type="button" data-keep-style onClick={() => setDipilih(r.id)}
                      className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-all ${aktif ? "bg-white ring-2 ring-[#7C3AED] dark:bg-slate-800" : "bg-white hover:shadow-md dark:bg-slate-800"}`}>
                      <Avatar src={r.siswa.user?.fotoProfil} nama={nama} sizePx={36} fallbackBg={warnaInisial(nama)} textClassName="text-[11px] font-bold" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">{nama}</span>
                        <span className="block truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{r.tempatMagang.namaTempat}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <ChipMode mode={r.jadwalMode} />
                        <span className="text-[10.5px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">{labelJadwal(r)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`min-h-0 flex-col bg-white/60 dark:bg-slate-800/40 lg:flex ${baris ? "flex" : "hidden"}`}>
              {baris ? (
                <Editor key={baris.id} baris={baris} onBatal={() => setDipilih(null)}
                  onTersimpan={(b) => { setRows((prev) => prev.map((x) => (x.id === b.id ? b : x))); setDipilih(null); }} />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                  <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"><CalendarClock size={24} /></span>
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Pilih siswa untuk mengatur jadwalnya</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </Portal>
  );
}
