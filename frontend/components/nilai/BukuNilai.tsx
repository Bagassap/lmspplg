"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpenCheck, CalendarRange, Download, GraduationCap, Library, Loader2, Search, TrendingDown, Trophy, Users, X } from "lucide-react";
import { useToast } from "@/components/shared/ToastSystem";
import { Avatar } from "@/components/shared/Avatar";
import { HeaderHalaman } from "@/components/shared/HeaderHalaman";
import { namaSiswa } from "@/lib/nama";
import { daftarSemester } from "@/lib/periode";
import { unduhBerkas } from "@/lib/unduhBerkas";

const GRADIEN = "linear-gradient(135deg, #2D0281 0%, #3E03B3 45%, #7C3AED 100%)";
const KUNCI_KKM = "lms_kkm";

type Status = "BELUM" | "TERKIRIM" | "DITERIMA" | "REVISI";
type Tugas = { id: string; judul: string; tipe: string; deadline: string };
type Siswa = { siswaId: string; nis: string; nama: string; fotoProfil: string | null; nilai: Record<string, number | null>; status: Record<string, Status> };
type Buku = { kelas: { id: string; nama: string }; mapel: string; tugas: Tugas[]; siswa: Siswa[] };
type Opsi = { kelas: { id: string; nama: string }[]; mapel: string[] };

const LABEL_TIPE: Record<string, string> = { SUBMIT: "Upload", PILIHAN_GANDA: "Pilihan Ganda", ESSAY: "Essay", PRAKTIK: "Praktik" };

function tglPendek(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
}

function rata(n: (number | null)[]) {
  const isi = n.filter((x): x is number => x !== null);
  return isi.length ? Math.round((isi.reduce((a, b) => a + b, 0) / isi.length) * 10) / 10 : null;
}

function warnaNilai(n: number | null, kkm: number) {
  if (n === null) return "bg-slate-100 text-slate-400 dark:bg-slate-700/60 dark:text-slate-500";
  if (n < kkm) return "bg-[#F26A3D]/12 text-[#C2410C] dark:bg-[#F26A3D]/20 dark:text-[#FDBA74]";
  if (n >= 90) return "bg-[#22A06B]/12 text-[#15803D] dark:bg-[#22A06B]/20 dark:text-[#86EFAC]";
  return "bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]";
}

function Sel({ nilai, status, kkm }: { nilai: number | null; status: Status; kkm: number }) {
  if (nilai !== null) return <span className={`inline-flex min-w-9 justify-center rounded-lg px-2 py-1 text-xs font-extrabold tabular-nums ${warnaNilai(nilai, kkm)}`}>{nilai}</span>;
  if (status === "BELUM") return <span className="text-xs font-bold text-slate-300 dark:text-slate-600">–</span>;
  return <span className="inline-flex rounded-lg bg-amber-100 px-1.5 py-1 text-[9.5px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" title="Sudah dikumpulkan, belum dinilai">Belum dinilai</span>;
}

export function BukuNilai() {
  const toast = useToast();
  const semester = useMemo(() => daftarSemester(), []);
  const [opsi, setOpsi] = useState<Opsi | null>(null);
  const [kelasId, setKelasId] = useState("");
  const [mapel, setMapel] = useState("");
  const [periode, setPeriode] = useState("semua");
  const [kosongNol, setKosongNol] = useState(false);
  const [kkm, setKkm] = useState(75);
  const [data, setData] = useState<Buku | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState("");
  const [cari, setCari] = useState("");
  const [detail, setDetail] = useState<Siswa | null>(null);
  const [unduh, setUnduh] = useState(false);
  const [sekarang, setSekarang] = useState(0);

  useEffect(() => {
    let batal = false;
    try {
      const k = Number(localStorage.getItem(KUNCI_KKM));
      if (k > 0 && k <= 100) queueMicrotask(() => { if (!batal) setKkm(k); });
    } catch {}
    fetch("/api/nilai/opsi", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Opsi | null) => {
        if (batal || !d) return;
        setOpsi(d);
        setKelasId((v) => v || d.kelas[0]?.id || "");
        setMapel((v) => v || d.mapel[0] || "");
      })
      .catch(() => { if (!batal) setGalat("Server tidak dapat dijangkau"); });
    return () => { batal = true; };
  }, []);

  const rentang = semester.find((s) => s.key === periode);
  const qs = useMemo(() => {
    const p = new URLSearchParams({ kelasId, mapel });
    if (rentang) { p.set("dari", rentang.dari); p.set("sampai", rentang.sampai); }
    return p.toString();
  }, [kelasId, mapel, rentang]);

  useEffect(() => {
    if (!kelasId || !mapel) return;
    let batal = false;
    queueMicrotask(() => { if (!batal) { setMemuat(true); setGalat(""); } });
    fetch(`/api/nilai/buku?${qs}`, { cache: "no-store" })
      .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => null) }))
      .then(({ ok, d }) => {
        if (batal) return;
        if (!ok) { setGalat(typeof d?.message === "string" ? d.message : "Gagal memuat nilai"); setData(null); return; }
        setSekarang(Date.now());
        setData(d as Buku);
      })
      .catch(() => { if (!batal) setGalat("Server tidak dapat dijangkau"); })
      .finally(() => { if (!batal) setMemuat(false); });
    return () => { batal = true; };
  }, [qs, kelasId, mapel]);

  const efektif = useCallback((s: Siswa, t: Tugas) => s.nilai[t.id] ?? (kosongNol && new Date(t.deadline).getTime() < sekarang ? 0 : null), [kosongNol, sekarang]);

  const baris = useMemo(() => {
    if (!data) return [];
    const q = cari.trim().toLowerCase();
    return data.siswa
      .filter((s) => !q || s.nama.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q))
      .map((s) => ({ s, rata: rata(data.tugas.map((t) => efektif(s, t))) }));
  }, [data, cari, efektif]);

  const ringkas = useMemo(() => {
    const semua = baris.map((b) => b.rata).filter((x): x is number => x !== null);
    return {
      rataKelas: rata(semua),
      tertinggi: semua.length ? Math.max(...semua) : null,
      bawahKkm: semua.filter((x) => x < kkm).length,
    };
  }, [baris, kkm]);

  function gantiKkm(v: string) {
    const n = Math.max(0, Math.min(100, Number(v) || 0));
    setKkm(n);
    try { localStorage.setItem(KUNCI_KKM, String(n)); } catch {}
  }

  async function unduhExcel() {
    setUnduh(true);
    try { await unduhBerkas(`/api/nilai/buku/excel?${qs}${kosongNol ? "&kosongNol=1" : ""}`, "Buku_Nilai.xlsx"); }
    catch (e) { toast.error("Gagal mengunduh", e instanceof Error ? e.message : "Coba lagi"); }
    finally { setUnduh(false); }
  }

  const PILIH = "w-full min-w-0 rounded-xl bg-slate-100 px-3 py-2.5 text-[12.5px] font-bold text-slate-700 outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:bg-slate-900/60 dark:text-slate-200";
  const KARTU = "rounded-3xl bg-white shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] dark:bg-[#1E293B]";

  return (
    <div className="space-y-4 pb-24">
      <HeaderHalaman judul="Buku Nilai" ikon={BookOpenCheck}
        aksi={data && data.tugas.length > 0 ? (
          <button type="button" data-keep-style onClick={unduhExcel} disabled={unduh}
            className="flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-60" style={{ background: "rgba(255,255,255,0.96)", color: "#2D0281" }}>
            {unduh ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} Unduh Excel
          </button>
        ) : undefined} />

      <div className={`${KARTU} grid grid-cols-2 gap-2 p-3 lg:grid-cols-[1fr_1.3fr_1fr_auto_auto]`}>
        <label className="relative col-span-1 flex items-center">
          <Users size={13} className="pointer-events-none absolute left-3 text-[#6D28D9] dark:text-[#C4B5FD]" />
          <select value={kelasId} onChange={(e) => setKelasId(e.target.value)} aria-label="Kelas" className={`${PILIH} pl-8`}>
            {!opsi && <option value="">Memuat…</option>}
            {opsi?.kelas.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
          </select>
        </label>
        <label className="relative col-span-1 flex items-center">
          <Library size={13} className="pointer-events-none absolute left-3 text-[#6D28D9] dark:text-[#C4B5FD]" />
          <select value={mapel} onChange={(e) => setMapel(e.target.value)} aria-label="Mata pelajaran" className={`${PILIH} pl-8`}>
            {opsi && opsi.mapel.length === 0 && <option value="">Belum ada mapel</option>}
            {opsi?.mapel.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label className="relative col-span-1 flex items-center">
          <CalendarRange size={13} className="pointer-events-none absolute left-3 text-[#6D28D9] dark:text-[#C4B5FD]" />
          <select value={periode} onChange={(e) => setPeriode(e.target.value)} aria-label="Periode" className={`${PILIH} pl-8`}>
            <option value="semua">Semua periode</option>
            {semester.map((s) => <option key={s.key} value={s.key}>Semester {s.label}</option>)}
          </select>
        </label>
        <label className="col-span-1 flex items-center gap-2 rounded-xl bg-slate-100 px-3 text-[11.5px] font-bold text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
          KKM
          <input type="number" min={0} max={100} value={kkm} onChange={(e) => gantiKkm(e.target.value)}
            className="w-12 bg-transparent py-2.5 text-center text-[12.5px] font-extrabold text-slate-800 outline-none dark:text-slate-100" />
        </label>
        <label className="col-span-2 flex cursor-pointer items-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-[11.5px] font-bold text-slate-600 dark:bg-slate-900/60 dark:text-slate-300 lg:col-span-1">
          <input type="checkbox" checked={kosongNol} onChange={(e) => setKosongNol(e.target.checked)} className="h-3.5 w-3.5 accent-[#7C3AED]" />
          Tidak mengumpulkan = 0
        </label>
      </div>

      {data && (
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { ikon: GraduationCap, label: "Rata-rata kelas", nilai: ringkas.rataKelas ?? "–" },
            { ikon: Trophy, label: "Tertinggi", nilai: ringkas.tertinggi ?? "–" },
            { ikon: TrendingDown, label: `Di bawah KKM`, nilai: ringkas.bawahKkm },
          ].map((r) => (
            <div key={r.label} className={`${KARTU} flex items-center gap-2.5 p-3 lg:p-4`}>
              <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD] sm:flex"><r.ikon size={18} /></span>
              <div className="min-w-0">
                <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white lg:text-xl">{r.nilai}</p>
                <p className="truncate text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 lg:text-xs">{r.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="relative">
        <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama atau NIS..."
          className={`${KARTU} w-full py-3 pl-10 pr-3 text-xs text-slate-700 outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:text-slate-200`} />
      </div>

      {galat ? (
        <p className={`${KARTU} px-6 py-14 text-center text-sm font-semibold text-slate-500`}>{galat}</p>
      ) : memuat || !data ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-[#7C3AED]" /></div>
      ) : data.tugas.length === 0 ? (
        <p className={`${KARTU} px-6 py-14 text-center text-sm font-semibold text-slate-500 dark:text-slate-400`}>Belum ada tugas {data.mapel} untuk kelas {data.kelas.nama} pada periode ini</p>
      ) : (
        <>
          <div className="space-y-2 lg:hidden">
            {baris.length === 0 && <p className={`${KARTU} py-10 text-center text-xs font-semibold text-slate-400`}>Tidak ada siswa</p>}
            {baris.map(({ s, rata: r }, i) => {
              const dinilai = data.tugas.filter((t) => s.nilai[t.id] !== null).length;
              return (
                <button key={s.siswaId} type="button" data-keep-style onClick={() => setDetail(s)}
                  className={`${KARTU} flex w-full items-center gap-3 p-3 text-left active:scale-[0.99]`}>
                  <span className="w-5 shrink-0 text-center text-[10px] font-bold text-slate-300 dark:text-slate-600">{i + 1}</span>
                  <Avatar src={s.fotoProfil} nama={s.nama} sizePx={34} fallbackBg="#3E03B3" textClassName="text-[10px] font-extrabold" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold text-slate-800 dark:text-slate-100">{namaSiswa(s.nama)}</span>
                    <span className="block truncate text-[10.5px] font-medium text-slate-500 dark:text-slate-400">{dinilai}/{data.tugas.length} tugas dinilai</span>
                  </span>
                  <span className={`shrink-0 rounded-xl px-2.5 py-1.5 text-xs font-extrabold tabular-nums ${warnaNilai(r, kkm)}`}>{r ?? "–"}</span>
                </button>
              );
            })}
          </div>

          <div className={`${KARTU} hidden overflow-hidden lg:block`}>
            <div className="max-h-[calc(100vh-20rem)] overflow-auto">
              <table className="w-full border-separate border-spacing-0 text-left">
                <thead className="sticky top-0 z-20">
                  <tr>
                    <th className="sticky left-0 z-30 w-10 bg-[#0F172A] px-3 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white">No</th>
                    <th className="sticky left-10 z-30 min-w-56 bg-[#0F172A] px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-white">Nama</th>
                    {data.tugas.map((t) => (
                      <th key={t.id} className="min-w-24 max-w-36 bg-[#0F172A] px-2 py-2.5 text-center align-top" title={t.judul}>
                        <span className="line-clamp-2 text-[10.5px] font-bold leading-tight text-white">{t.judul}</span>
                        <span className="mt-0.5 block text-[9.5px] font-semibold text-white/60">{LABEL_TIPE[t.tipe] ?? t.tipe} · {tglPendek(t.deadline)}</span>
                      </th>
                    ))}
                    <th className="sticky right-0 z-30 bg-[#2D0281] px-3 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white">Rata-rata</th>
                  </tr>
                </thead>
                <tbody>
                  {baris.length === 0 && <tr><td colSpan={data.tugas.length + 3} className="py-12 text-center text-sm text-slate-400">Tidak ada siswa</td></tr>}
                  {baris.map(({ s, rata: r }, i) => (
                    <tr key={s.siswaId} className="group">
                      <td className="sticky left-0 z-10 bg-white px-3 py-2.5 text-center text-[11px] font-bold text-slate-300 group-hover:bg-slate-50 dark:bg-[#1E293B] dark:text-slate-600 dark:group-hover:bg-slate-800">{i + 1}</td>
                      <td className="sticky left-10 z-10 bg-white px-3 py-2.5 group-hover:bg-slate-50 dark:bg-[#1E293B] dark:group-hover:bg-slate-800">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar src={s.fotoProfil} nama={s.nama} sizePx={30} fallbackBg="#3E03B3" textClassName="text-[9px] font-extrabold" />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-bold text-slate-800 dark:text-slate-100">{namaSiswa(s.nama)}</p>
                            <p className="text-[10.5px] tabular-nums text-slate-400">{s.nis}</p>
                          </div>
                        </div>
                      </td>
                      {data.tugas.map((t) => (
                        <td key={t.id} className="px-2 py-2.5 text-center group-hover:bg-slate-50 dark:group-hover:bg-slate-800">
                          <Sel nilai={efektif(s, t)} status={s.status[t.id]} kkm={kkm} />
                        </td>
                      ))}
                      <td className="sticky right-0 z-10 bg-white px-3 py-2.5 text-center group-hover:bg-slate-50 dark:bg-[#1E293B] dark:group-hover:bg-slate-800">
                        <span className={`inline-flex min-w-11 justify-center rounded-lg px-2 py-1 text-[13px] font-extrabold tabular-nums ${warnaNilai(r, kkm)}`}>{r ?? "–"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <button type="button" data-keep-style onClick={unduhExcel} disabled={unduh}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold disabled:opacity-60 lg:hidden" style={{ background: GRADIEN, color: "#FFFFFF" }}>
            {unduh ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Unduh Excel
          </button>
        </>
      )}

      <AnimatePresence>
        {detail && data && (
          <motion.div className="fixed inset-0 z-70 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) setDetail(null); }}>
            <motion.div initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }}
              className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl dark:bg-slate-800 sm:rounded-3xl">
              <div className="app-sheet-header flex shrink-0 items-center gap-3 px-5 py-4" style={{ background: GRADIEN, color: "#FFFFFF" }}>
                <Avatar src={detail.fotoProfil} nama={detail.nama} sizePx={36} fallbackBg="rgba(255,255,255,0.2)" textClassName="text-[10px] font-extrabold" />
                <p className="min-w-0 flex-1 truncate text-[15px] font-extrabold" style={{ color: "#FFFFFF" }}>{namaSiswa(detail.nama)}</p>
                <button type="button" data-keep-style onClick={() => setDetail(null)} aria-label="Tutup"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}><X size={16} /></button>
              </div>
              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-4">
                {data.tugas.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-900/40">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-bold text-slate-800 dark:text-slate-100">{t.judul}</p>
                      <p className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">{LABEL_TIPE[t.tipe] ?? t.tipe} · {tglPendek(t.deadline)}</p>
                    </div>
                    <Sel nilai={efektif(detail, t)} status={detail.status[t.id]} kkm={kkm} />
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

type MapelSaya = { mapel: string; rataRata: number | null; dinilai: number; tugas: { id: string; judul: string; tipe: string; deadline: string; nilai: number | null; status: Status }[] };

export function NilaiSaya() {
  const [data, setData] = useState<MapelSaya[] | null>(null);
  const [galat, setGalat] = useState("");
  const [buka, setBuka] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    fetch("/api/nilai/saya", { cache: "no-store" })
      .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => null) }))
      .then(({ ok, d }) => { if (!batal) { if (ok && Array.isArray(d)) setData(d); else setGalat(typeof d?.message === "string" ? d.message : "Gagal memuat nilai"); } })
      .catch(() => { if (!batal) setGalat("Server tidak dapat dijangkau"); });
    return () => { batal = true; };
  }, []);

  const semua = (data ?? []).map((m) => m.rataRata).filter((x): x is number => x !== null);
  const rataUmum = rata(semua);
  const KARTU = "rounded-3xl bg-white shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] dark:bg-[#1E293B]";

  return (
    <div className="space-y-4 pb-24">
      <HeaderHalaman judul="Nilai Saya" ikon={Trophy} />
      {galat ? (
        <p className={`${KARTU} px-6 py-14 text-center text-sm font-semibold text-slate-500`}>{galat}</p>
      ) : !data ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-[#7C3AED]" /></div>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-3xl p-4 text-white shadow-[0_18px_40px_-22px_rgba(45,2,129,0.9)] lg:p-5" style={{ background: GRADIEN }}>
            <span className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
            <div className="relative flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: "rgba(255,255,255,0.16)" }}><GraduationCap size={20} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold" style={{ color: "rgba(255,255,255,0.8)" }}>Rata-rata semua mapel</p>
                <p className="text-2xl font-extrabold tabular-nums" style={{ color: "#FFFFFF" }}>{rataUmum ?? "–"}</p>
              </div>
              <span className="shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold" style={{ background: "rgba(255,255,255,0.16)" }}>{data.length} mapel</span>
            </div>
          </div>
          {data.length === 0 ? (
            <p className={`${KARTU} px-6 py-14 text-center text-sm font-semibold text-slate-500 dark:text-slate-400`}>Belum ada tugas</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {data.map((m) => {
                const terbuka = buka === m.mapel;
                return (
                  <div key={m.mapel} className={`${KARTU} self-start overflow-hidden`}>
                    <button type="button" data-keep-style onClick={() => setBuka(terbuka ? null : m.mapel)} className="flex w-full items-center gap-3 p-4 text-left">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"><Library size={18} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-extrabold text-slate-900 dark:text-white">{m.mapel}</span>
                        <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">{m.dinilai}/{m.tugas.length} tugas dinilai</span>
                      </span>
                      <span className={`shrink-0 rounded-xl px-3 py-1.5 text-sm font-extrabold tabular-nums ${warnaNilai(m.rataRata, 75)}`}>{m.rataRata ?? "–"}</span>
                    </button>
                    {terbuka && (
                      <div className="space-y-1.5 px-3 pb-3">
                        {m.tugas.map((t) => (
                          <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-900/40">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12.5px] font-bold text-slate-800 dark:text-slate-100">{t.judul}</p>
                              <p className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">{LABEL_TIPE[t.tipe] ?? t.tipe} · {tglPendek(t.deadline)}</p>
                            </div>
                            {t.status === "BELUM"
                              ? <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500 dark:bg-slate-700 dark:text-slate-300">Belum dikumpulkan</span>
                              : <Sel nilai={t.nilai} status={t.status} kkm={75} />}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
