"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Award, Check, ChevronLeft, ChevronRight, Download, Eye, Hash, ImageIcon, Loader2, RotateCcw, Search, Sparkles, Upload, X } from "lucide-react";
import { useToast } from "@/components/shared/ToastSystem";
import { useIsAppMode } from "@/lib/pwaInstall";
import { namaOrang, namaSiswa } from "@/lib/nama";
import { Avatar } from "@/components/shared/Avatar";
import { JudulKolom } from "@/components/shared/JudulKolom";
import { PageSizeToggle, paginate } from "@/components/shared/PageSizeToggle";

const GRADIEN = "linear-gradient(140deg, #2D0281 0%, #3E03B3 50%, #7C3AED 100%)";
const FORMAT_AWAL = "C.{no}/SMK.NU/XXIII.10/2026";

type BarisSertifikat = { siswaId: string; nama: string; nis: string; kelas: string; nomor: string | null; rataRata: number | null; tahapan: string | null };

function fmtNilai(n: number) {
  return Number.isInteger(n) ? String(n) : n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

async function unduhBerkas(url: string, cadangan: string) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const d = await res.json().catch(() => null);
    throw new Error(typeof d?.message === "string" ? d.message : "Gagal mengunduh sertifikat");
  }
  const blob = await res.blob();
  const nama = /filename="?([^";]+)"?/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? cadangan;
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function PratinjauSertifikat({ url, judul, onClose }: { url: string; judul: string; onClose: () => void }) {
  const toast = useToast();
  const [unduh, setUnduh] = useState(false);
  return (
    <div className="fixed inset-0 z-80 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex shrink-0 items-center gap-3 px-5 py-4" style={{ background: GRADIEN, color: "#FFFFFF" }}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)" }}><Award size={17} /></span>
          <p className="min-w-0 flex-1 truncate text-[15px] font-extrabold" style={{ color: "#FFFFFF" }}>{judul}</p>
          <button type="button" data-keep-style disabled={unduh}
            onClick={async () => { setUnduh(true); try { await unduhBerkas(`${url}?unduh=1`, "Sertifikat_UKK.pdf"); } catch (e) { toast.error("Gagal mengunduh", e instanceof Error ? e.message : "Coba lagi"); } finally { setUnduh(false); } }}
            className="flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold disabled:opacity-60" style={{ background: "rgba(255,255,255,0.96)", color: "#2D0281" }}>
            {unduh ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} Unduh PDF
          </button>
          <button type="button" data-keep-style onClick={onClose} aria-label="Tutup"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}><X size={16} /></button>
        </div>
        <iframe src={url} title={judul} className="min-h-0 flex-1 bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

type InfoBackground = Record<"sertifikat" | "nilai", { kustom: boolean; ada: boolean }>;

function PanelBackground() {
  const toast = useToast();
  const [info, setInfo] = useState<InfoBackground | null>(null);
  const [versi, setVersi] = useState(() => Date.now());
  const [proses, setProses] = useState<string | null>(null);

  const ambilInfo = () => fetch("/api/ujian-ukk/sertifikat/background", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null));

  useEffect(() => {
    let batal = false;
    ambilInfo().then((d: InfoBackground | null) => { if (!batal && d) setInfo(d); }).catch(() => {});
    return () => { batal = true; };
  }, []);

  async function segarkan() {
    const d = await ambilInfo().catch(() => null);
    if (d) setInfo(d);
    setVersi(Date.now());
  }

  async function unggah(jenis: "sertifikat" | "nilai", file: File | undefined) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast.error("Format tidak didukung", "Gunakan JPG, PNG, atau WEBP"); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error("Gambar terlalu besar", "Maksimal 15 MB"); return; }
    setProses(jenis);
    try {
      const fd = new FormData();
      fd.append("gambar", file);
      const r = await fetch(`/api/ujian-ukk/sertifikat/background/${jenis}`, { method: "POST", body: fd });
      const d = await r.json().catch(() => null);
      if (!r.ok) { toast.error("Gagal mengganti background", typeof d?.message === "string" ? d.message : "Coba lagi"); return; }
      toast.success("Background diganti", jenis === "sertifikat" ? "Halaman sertifikat" : "Halaman nilai");
      await segarkan();
    } finally {
      setProses(null);
    }
  }

  async function reset(jenis: "sertifikat" | "nilai") {
    setProses(jenis);
    try {
      const r = await fetch(`/api/ujian-ukk/sertifikat/background/${jenis}`, { method: "DELETE" });
      if (!r.ok) { toast.error("Gagal mengembalikan background", "Coba lagi"); return; }
      toast.success("Background dikembalikan ke bawaan");
      await segarkan();
    } finally {
      setProses(null);
    }
  }

  return (
    <div className="grid shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
      {(["sertifikat", "nilai"] as const).map((jenis) => {
        const i = info?.[jenis];
        return (
          <div key={jenis} className="flex items-center gap-3 rounded-2xl bg-[#7C3AED]/6 p-2.5 dark:bg-[#7C3AED]/15">
            <div className="flex h-[74px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F0EDE2] shadow-sm">
              {i?.ada
                ? <img src={`/api/ujian-ukk/sertifikat/background/${jenis}?v=${versi}`} alt="" className="h-full w-full object-cover" />
                : <ImageIcon size={16} className="text-slate-400" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-extrabold text-[#2D0281] dark:text-[#DDD6FE]">Background {jenis === "sertifikat" ? "sertifikat" : "halaman nilai"}</p>
              <p className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">{!info ? "Memuat..." : i?.kustom ? "Gambar unggahan admin" : i?.ada ? "Gambar bawaan" : "Polos"}</p>
              <div className="mt-1.5 flex gap-1.5">
                <label data-keep-style className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${proses === jenis ? "pointer-events-none opacity-60" : ""}`} style={{ background: GRADIEN, color: "#FFFFFF" }}>
                  {proses === jenis ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} Ganti
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void unggah(jenis, f); }} />
                </label>
                {i?.kustom && (
                  <button type="button" disabled={proses === jenis} onClick={() => reset(jenis)}
                    className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#6D28D9] shadow-sm disabled:opacity-60 dark:bg-slate-800 dark:text-[#C4B5FD]">
                    <RotateCcw size={12} /> Bawaan
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SertifikatUkkModal({ bisaEdit, onClose }: { bisaEdit: boolean; onClose: () => void }) {
  const toast = useToast();
  const app = useIsAppMode();
  const [data, setData] = useState<BarisSertifikat[] | null>(null);
  const [galat, setGalat] = useState("");
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState<"semua" | "siap" | "tanpa-nomor" | "belum-dinilai">("semua");
  const [draf, setDraf] = useState<Record<string, string>>({});
  const [simpan, setSimpan] = useState<string | null>(null);
  const [format, setFormat] = useState(FORMAT_AWAL);
  const [mulai, setMulai] = useState("1");
  const [timpa, setTimpa] = useState(false);
  const [otomatis, setOtomatis] = useState(false);
  const [lihat, setLihat] = useState<BarisSertifikat | null>(null);
  const [unduh, setUnduh] = useState<string | null>(null);
  const [hal, setHal] = useState(0);
  const [ukuranHalaman, setUkuranHalaman] = useState<number>(25);

  const terapkan = useCallback((ok: boolean, d: unknown) => {
    if (!ok || !Array.isArray(d)) {
      const pesan = (d as { message?: unknown } | null)?.message;
      setGalat(typeof pesan === "string" ? pesan : "Gagal memuat data sertifikat");
      return;
    }
    const list = d as BarisSertifikat[];
    setData(list);
    setDraf(Object.fromEntries(list.map((b) => [b.siswaId, b.nomor ?? ""])));
  }, []);

  const ambil = () => fetch("/api/ujian-ukk/sertifikat", { cache: "no-store" }).then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => null) }));

  const muat = async () => {
    try { const { ok, d } = await ambil(); terapkan(ok, d); } catch { setGalat("Server tidak dapat dijangkau"); }
  };

  useEffect(() => {
    let batal = false;
    ambil().then(({ ok, d }) => { if (!batal) terapkan(ok, d); }).catch(() => { if (!batal) setGalat("Server tidak dapat dijangkau"); });
    return () => { batal = true; };
  }, [terapkan]);

  const ringkas = useMemo(() => {
    const list = data ?? [];
    return {
      total: list.length,
      siap: list.filter((b) => b.rataRata !== null && b.nomor).length,
      tanpaNomor: list.filter((b) => b.rataRata !== null && !b.nomor).length,
      belum: list.filter((b) => b.rataRata === null).length,
    };
  }, [data]);

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (data ?? []).filter((b) => {
      if (filter === "siap" && !(b.rataRata !== null && b.nomor)) return false;
      if (filter === "tanpa-nomor" && !(b.rataRata !== null && !b.nomor)) return false;
      if (filter === "belum-dinilai" && b.rataRata !== null) return false;
      return !q || b.nama.toLowerCase().includes(q) || b.nis.toLowerCase().includes(q) || b.kelas.toLowerCase().includes(q) || (b.nomor ?? "").toLowerCase().includes(q);
    });
  }, [data, cari, filter]);

  async function simpanNomor(b: BarisSertifikat) {
    const nomor = (draf[b.siswaId] ?? "").trim();
    if (nomor === (b.nomor ?? "")) return;
    setSimpan(b.siswaId);
    try {
      const r = await fetch(`/api/ujian-ukk/sertifikat/${encodeURIComponent(b.siswaId)}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nomor }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok) { toast.error("Gagal menyimpan nomor", typeof d?.message === "string" ? d.message : "Coba lagi"); return; }
      setData((lama) => lama?.map((x) => (x.siswaId === b.siswaId ? { ...x, nomor: d?.nomor ?? null } : x)) ?? lama);
      toast.success("Nomor sertifikat disimpan", namaOrang(b.nama));
    } finally {
      setSimpan(null);
    }
  }

  async function isiOtomatis() {
    setOtomatis(true);
    try {
      const r = await fetch("/api/ujian-ukk/sertifikat/nomor-otomatis", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ format, mulai: Number(mulai), timpa }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok) { toast.error("Gagal mengisi nomor", typeof d?.message === "string" ? d.message : "Coba lagi"); return; }
      toast.success("Nomor sertifikat diisi", `${d?.diisi ?? 0} siswa`);
      await muat();
    } finally {
      setOtomatis(false);
    }
  }

  const halAktif = Math.min(hal, Math.max(0, Math.ceil(tampil.length / (Number.isFinite(ukuranHalaman) ? ukuranHalaman : Math.max(1, tampil.length))) - 1));
  const halaman = paginate(tampil, halAktif, ukuranHalaman);

  const urlPdf = (b: BarisSertifikat) => `/api/ujian-ukk/sertifikat/${encodeURIComponent(b.siswaId)}/pdf`;

  function bukaLihat(b: BarisSertifikat) {
    if (app) window.open(urlPdf(b), "_blank", "noopener");
    else setLihat(b);
  }

  async function unduhSatu(b: BarisSertifikat) {
    setUnduh(b.siswaId);
    try { await unduhBerkas(`${urlPdf(b)}?unduh=1`, "Sertifikat_UKK.pdf"); }
    catch (e) { toast.error("Gagal mengunduh", e instanceof Error ? e.message : "Coba lagi"); }
    finally { setUnduh(null); }
  }

  const FILTER: { key: typeof filter; label: string; jumlah: number }[] = [
    { key: "semua", label: "Semua", jumlah: ringkas.total },
    { key: "siap", label: "Siap", jumlah: ringkas.siap },
    { key: "tanpa-nomor", label: "Belum bernomor", jumlah: ringkas.tanpaNomor },
    { key: "belum-dinilai", label: "Belum dinilai", jumlah: ringkas.belum },
  ];

  return (
    <div className="fixed inset-0 z-70 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl dark:bg-slate-900 sm:rounded-3xl">
        <div className="relative shrink-0 overflow-hidden px-5 py-4 sm:px-7" style={{ background: GRADIEN, color: "#FFFFFF" }}>
          <span className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
          <div className="relative flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: "rgba(255,255,255,0.16)" }}><Award size={20} /></span>
            <p className="min-w-0 flex-1 truncate text-lg font-extrabold" style={{ color: "#FFFFFF" }}>Sertifikat UKK</p>
            <button type="button" data-keep-style onClick={onClose} aria-label="Tutup"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}><X size={16} /></button>
          </div>
        </div>

        {galat ? (
          <p className="px-8 py-16 text-center text-sm font-semibold text-slate-500">{galat}</p>
        ) : !data ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-[#3E03B3] dark:text-[#C4B5FD]" /></div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-5 pt-4 sm:px-7">
            {bisaEdit && <PanelBackground />}
            {bisaEdit && (
              <div className="flex shrink-0 flex-col gap-2.5 rounded-2xl bg-[#7C3AED]/6 p-3 dark:bg-[#7C3AED]/15 lg:flex-row lg:items-center">
                <span className="flex items-center gap-2 text-[13px] font-extrabold text-[#2D0281] dark:text-[#DDD6FE]"><Sparkles size={15} /> Nomor otomatis</span>
                <input value={format} onChange={(e) => setFormat(e.target.value)} placeholder={FORMAT_AWAL}
                  className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2 font-mono text-xs text-slate-800 shadow-sm outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:bg-slate-800 dark:text-slate-100" />
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Mulai
                    <input type="number" min={0} value={mulai} onChange={(e) => setMulai(e.target.value)}
                      className="w-20 rounded-xl bg-white px-2.5 py-2 text-xs text-slate-800 shadow-sm outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:bg-slate-800 dark:text-slate-100" />
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <input type="checkbox" checked={timpa} onChange={(e) => setTimpa(e.target.checked)} className="h-3.5 w-3.5 accent-[#7C3AED]" />
                    Timpa yang sudah ada
                  </label>
                  <button type="button" data-keep-style disabled={otomatis || !format.includes("{no}")} onClick={isiOtomatis}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold disabled:opacity-50" style={{ background: GRADIEN, color: "#FFFFFF" }}>
                    {otomatis ? <Loader2 size={13} className="animate-spin" /> : <Hash size={13} />} Isi nomor
                  </button>
                </div>
              </div>
            )}

            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="flex gap-1.5 overflow-x-auto">
                {FILTER.map((f) => {
                  const on = filter === f.key;
                  return (
                    <button key={f.key} type="button" data-keep-style onClick={() => { setFilter(f.key); setHal(0); }}
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition-colors ${on ? "" : "bg-slate-100 text-slate-600 hover:text-[#6D28D9] dark:bg-slate-800 dark:text-slate-300"}`}
                      style={on ? { background: GRADIEN, color: "#FFFFFF" } : undefined}>
                      {f.label} <span className="opacity-75">{f.jumlah}</span>
                    </button>
                  );
                })}
              </div>
              <div className="relative sm:ml-auto sm:w-72">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={cari} onChange={(e) => { setCari(e.target.value); setHal(0); }} placeholder="Cari nama, NIS, kelas, nomor..."
                  className="w-full rounded-xl bg-slate-100 py-2 pl-9 pr-3 text-xs text-slate-700 outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:bg-slate-800 dark:text-slate-200" />
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] dark:bg-[#1E293B]">
              <div className="min-h-0 flex-1 overflow-auto">
                <table className="w-full border-collapse text-left">
                  <thead className="sticky top-0 z-10">
                    <tr style={{ backgroundColor: "#0F172A" }}>
                      {[
                        { l: "No", c: "w-12 text-center", t: true },
                        { l: "Nama", c: "" },
                        { l: "NIS", c: "w-28" },
                        { l: "Kelas", c: "w-28" },
                        { l: "Nilai", c: "w-24 text-center", t: true },
                        { l: "Nomor Sertifikat", c: "w-[30%]" },
                        { l: "Aksi", c: "w-48 text-right", k: true },
                      ].map((h) => (
                        <th key={h.l} className={`px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-white ${h.c}`}>
                          <JudulKolom tengah={h.t} kanan={h.k}>{h.l}</JudulKolom>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-700/30">
                    {tampil.length === 0 ? (
                      <tr><td colSpan={7} className="py-14 text-center text-sm font-medium text-slate-400 dark:text-slate-500">Tidak ada siswa</td></tr>
                    ) : halaman.pageItems.map((b, idx) => {
                      const dinilai = b.rataRata !== null;
                      const siap = dinilai && !!b.nomor;
                      const berubah = (draf[b.siswaId] ?? "") !== (b.nomor ?? "");
                      return (
                        <tr key={b.siswaId} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/40">
                          <td className="px-3 py-3 text-center text-[11px] font-bold text-slate-300 dark:text-slate-600">{halaman.start + idx}</td>
                          <td className="px-3 py-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <Avatar nama={b.nama} sizePx={34} fallbackBg="#3E03B3" textClassName="text-[10px] font-extrabold" />
                              <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{namaSiswa(b.nama)}</p>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-xs font-medium tabular-nums text-slate-400 dark:text-slate-500">{b.nis}</td>
                          <td className="px-3 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">{b.kelas}</td>
                          <td className="px-3 py-3 text-center">
                            {dinilai ? (
                              <span className="inline-block rounded-lg bg-[#7C3AED]/10 px-2.5 py-1 text-xs font-extrabold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]" title={b.tahapan ?? undefined}>{fmtNilai(b.rataRata!)}</span>
                            ) : (
                              <span className="inline-block rounded-lg bg-slate-100 px-2 py-1 text-[10.5px] font-bold text-slate-500 dark:bg-slate-700 dark:text-slate-300">Belum dinilai</span>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            {bisaEdit ? (
                              <div className="flex min-w-0 items-center gap-1.5">
                                <input value={draf[b.siswaId] ?? ""} placeholder="Nomor sertifikat"
                                  onChange={(e) => setDraf((d) => ({ ...d, [b.siswaId]: e.target.value }))}
                                  onKeyDown={(e) => { if (e.key === "Enter") void simpanNomor(b); }}
                                  className="min-w-0 flex-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[11.5px] text-slate-800 outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:bg-slate-800 dark:text-slate-100" />
                                <button type="button" data-keep-style disabled={!berubah || simpan === b.siswaId} onClick={() => simpanNomor(b)} aria-label="Simpan nomor" title="Simpan nomor"
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg disabled:opacity-30" style={{ background: "#3E03B3", color: "#FFFFFF" }}>
                                  {simpan === b.siswaId ? <Loader2 size={12} className="animate-spin" /> : <Check size={13} />}
                                </button>
                              </div>
                            ) : (
                              <span className="block truncate font-mono text-[11.5px] text-slate-600 dark:text-slate-300">{b.nomor ?? "—"}</span>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button type="button" disabled={!siap} onClick={() => bukaLihat(b)} title={siap ? "Lihat sertifikat" : dinilai ? "Isi nomor dulu" : "Belum ada nilai UKK eksternal"}
                                className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition-all hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600">
                                <Eye size={11} /> Lihat
                              </button>
                              <button type="button" data-keep-style disabled={!siap || unduh === b.siswaId} onClick={() => unduhSatu(b)}
                                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold shadow-sm transition-all hover:shadow-md disabled:cursor-not-allowed disabled:opacity-35" style={{ background: "#3E03B3", color: "#FFFFFF" }}>
                                {unduh === b.siswaId ? <Loader2 size={11} className="animate-spin" /> : <Download size={11} />} Unduh
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {tampil.length > 0 && (
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-700/40">
                  <span className="text-xs text-slate-400 dark:text-slate-500">{halaman.start}–{halaman.end} dari {tampil.length}</span>
                  <div className="flex items-center gap-2.5">
                    <PageSizeToggle value={ukuranHalaman} onChange={(v) => { setUkuranHalaman(v); setHal(0); }} />
                    {halaman.pageCount > 1 && (
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setHal((p) => Math.max(0, p - 1))} disabled={halAktif === 0} aria-label="Sebelumnya"
                          className="flex h-7 w-7 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-slate-700"><ChevronLeft size={14} /></button>
                        {Array.from({ length: halaman.pageCount }, (_, i) => i)
                          .filter((i) => i === 0 || i === halaman.pageCount - 1 || Math.abs(i - halAktif) <= 1)
                          .map((i, k, arr) => (
                            <span key={i} className="flex items-center">
                              {k > 0 && arr[k - 1] !== i - 1 && <span className="px-1 text-xs font-semibold text-slate-300 dark:text-slate-600">…</span>}
                              <button type="button" onClick={() => setHal(i)}
                                className={`flex h-7 w-7 items-center justify-center rounded-xl text-xs font-bold transition-colors ${i === halAktif ? "bg-[#3E03B3] text-white shadow-sm" : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"}`}>{i + 1}</button>
                            </span>
                          ))}
                        <button type="button" onClick={() => setHal((p) => Math.min(halaman.pageCount - 1, p + 1))} disabled={halAktif >= halaman.pageCount - 1} aria-label="Berikutnya"
                          className="flex h-7 w-7 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-slate-700"><ChevronRight size={14} /></button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {lihat && <PratinjauSertifikat url={urlPdf(lihat)} judul={`Sertifikat ${namaOrang(lihat.nama)}`} onClose={() => setLihat(null)} />}
    </div>
  );
}

type InfoSaya = { adaNilai: boolean; rataRata: number | null; nomor: string | null; siap: boolean };

export function KartuSertifikatSaya() {
  const toast = useToast();
  const app = useIsAppMode();
  const [info, setInfo] = useState<InfoSaya | null>(null);
  const [lihat, setLihat] = useState(false);
  const [unduh, setUnduh] = useState(false);

  useEffect(() => {
    let batal = false;
    fetch("/api/ujian-ukk/sertifikat/saya", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: InfoSaya | null) => { if (!batal && d) setInfo(d); })
      .catch(() => {});
    return () => { batal = true; };
  }, []);

  if (!info) return null;
  const url = "/api/ujian-ukk/sertifikat/saya/pdf";
  const ket = info.siap ? `No. ${info.nomor}` : info.adaNilai ? "Menunggu nomor dari admin" : "Tersedia setelah nilai UKK eksternal keluar";

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl p-5 shadow-[0_18px_40px_-22px_rgba(45,2,129,0.9)]" style={{ background: GRADIEN, color: "#FFFFFF" }}>
        <span className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: "rgba(255,255,255,0.16)" }}><Award size={22} /></span>
            <div className="min-w-0">
              <p className="text-base font-extrabold leading-tight" style={{ color: "#FFFFFF" }}>Sertifikat UKK</p>
              <p className="mt-0.5 truncate text-xs font-medium" style={{ color: "rgba(255,255,255,0.8)" }}>{ket}</p>
            </div>
            {info.rataRata !== null && (
              <span className="ml-auto shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold sm:ml-0" style={{ background: "rgba(255,255,255,0.96)", color: "#2D0281" }}>{fmtNilai(info.rataRata)}</span>
            )}
          </div>
          {info.siap && (
            <div className="flex shrink-0 gap-2">
              <button type="button" data-keep-style onClick={() => (app ? window.open(url, "_blank", "noopener") : setLihat(true))}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold sm:flex-none" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}>
                <Eye size={14} /> Lihat
              </button>
              <button type="button" data-keep-style disabled={unduh}
                onClick={async () => { setUnduh(true); try { await unduhBerkas(`${url}?unduh=1`, "Sertifikat_UKK.pdf"); } catch (e) { toast.error("Gagal mengunduh", e instanceof Error ? e.message : "Coba lagi"); } finally { setUnduh(false); } }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-60 sm:flex-none" style={{ background: "rgba(255,255,255,0.96)", color: "#2D0281" }}>
                {unduh ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} Unduh
              </button>
            </div>
          )}
        </div>
      </div>
      {lihat && <PratinjauSertifikat url={url} judul="Sertifikat UKK" onClose={() => setLihat(false)} />}
    </>
  );
}
