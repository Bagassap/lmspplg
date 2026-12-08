"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ClipboardList, ListChecks, Loader2, Plus, Save, Search, Trash2, Trophy, X } from "lucide-react";
import { useToast } from "@/components/shared/ToastSystem";
import { namaOrang, namaSiswa } from "@/lib/nama";
import { GRADIEN_PKL, SeksiPkl } from "@/components/magang/SeksiPkl";

export type AspekUji = { id: string; label: string; maks: number };
export type KomponenUji = { id: string; nama: string; judul: string; aspek: AspekUji[] };

type SiswaUji = {
  penempatanId: string; nama: string; nis: string; kelas: string; pembimbing: string | null; instansi: string;
  skor: Record<string, number>; tanggalUji: string | null; catatan: string | null; total: number | null; nilai: number | null;
};
type DataUji = { tp: string; komponen: KomponenUji; siswa: SiswaUji[] };
type Draf = Record<string, { skor: Record<string, string>; tanggalUji: string; catatan: string }>;

type SiswaRekap = {
  penempatanId: string; nama: string; nis: string; kelas: string; pembimbing: string | null; instansi: string;
  nilai: Record<string, number | null>; nilaiInstansi: number | null; rataRata: number | null; terisi: number; jumlah: number;
};
type DataRekap = { tp: string; komponen: { id: string; nama: string }[]; siswa: SiswaRekap[] };

const kelasInput = "w-full rounded-xl bg-slate-100 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:bg-white focus:ring-2 focus:ring-[#7C3AED]/40 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900";
const kelasFilter = "rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:bg-slate-800 dark:text-slate-200";

export function fmt(n: number | null | undefined) {
  if (n === null || n === undefined) return "–";
  return Number.isInteger(n) ? String(n) : n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

export async function json<T>(r: Response): Promise<T> {
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(typeof d?.message === "string" ? d.message : "Permintaan gagal");
  return d as T;
}

function hariIni() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function hitung(k: KomponenUji, skor: Record<string, string>) {
  const isi = k.aspek.map((a) => skor[a.id]).filter((v) => v !== undefined && v.trim() !== "").map((v) => Number(v.replace(",", "."))).filter(Number.isFinite);
  const total = isi.reduce((a, b) => a + b, 0);
  const maks = k.aspek.reduce((a, b) => a + b.maks, 0);
  return {
    total: isi.length ? Math.round(total * 100) / 100 : null,
    nilai: isi.length === k.aspek.length && maks > 0 ? Math.round((total / maks) * 10000) / 100 : null,
    maks,
  };
}

function drafDari(d: DataUji): Draf {
  return Object.fromEntries(d.siswa.map((s) => [s.penempatanId, {
    skor: Object.fromEntries(d.komponen.aspek.map((a) => [a.id, s.skor[a.id] === undefined || s.skor[a.id] === null ? "" : String(s.skor[a.id])])),
    tanggalUji: s.tanggalUji ?? "",
    catatan: s.catatan ?? "",
  }]));
}

function useFilter<T extends { nama: string; kelas: string; instansi: string; pembimbing: string | null }>(data: T[]) {
  const [cari, setCari] = useState("");
  const [instansi, setInstansi] = useState("");
  const [kelas, setKelas] = useState("");
  const opsiInstansi = useMemo(() => [...new Set(data.map((s) => s.instansi))].sort((a, b) => a.localeCompare(b, "id")), [data]);
  const opsiKelas = useMemo(() => [...new Set(data.map((s) => s.kelas))].sort((a, b) => a.localeCompare(b, "id", { numeric: true })), [data]);
  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return data.filter((s) =>
      (!instansi || s.instansi === instansi) &&
      (!kelas || s.kelas === kelas) &&
      (!q || s.nama.toLowerCase().includes(q) || s.instansi.toLowerCase().includes(q) || (s.pembimbing ?? "").toLowerCase().includes(q)));
  }, [data, cari, instansi, kelas]);
  const bar = (
    <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_200px_140px]">
      <div className="relative">
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari siswa, instansi, pembimbing..."
          className="w-full rounded-xl bg-slate-100 py-2.5 pl-9 pr-3 text-xs text-slate-700 outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:bg-slate-800 dark:text-slate-200" />
      </div>
      <select value={instansi} onChange={(e) => setInstansi(e.target.value)} className={kelasFilter}>
        <option value="">Semua instansi</option>
        {opsiInstansi.map((i) => <option key={i} value={i}>{i}</option>)}
      </select>
      <select value={kelas} onChange={(e) => setKelas(e.target.value)} className={kelasFilter}>
        <option value="">Semua kelas</option>
        {opsiKelas.map((k) => <option key={k} value={k}>{k}</option>)}
      </select>
    </div>
  );
  return { tampil, bar };
}

export function UjiPkl({ komponenId, tp, onBerubah }: { komponenId: string; tp: string; onBerubah: (b: boolean) => void }) {
  const toast = useToast();
  const [data, setData] = useState<DataUji | null>(null);
  const [gagal, setGagal] = useState(false);
  const [draf, setDraf] = useState<Draf>({});
  const [kotor, setKotor] = useState<Set<string>>(new Set());
  const [simpan, setSimpan] = useState(false);

  function terapkan(d: DataUji) {
    setData(d);
    setDraf(drafDari(d));
    setKotor(new Set());
    onBerubah(false);
  }

  useEffect(() => {
    let batal = false;
    fetch(`/api/magang/penilaian/uji/${encodeURIComponent(komponenId)}?tp=${encodeURIComponent(tp)}`, { cache: "no-store" })
      .then((r) => json<DataUji>(r))
      .then((d) => { if (!batal) { setData(d); setDraf(drafDari(d)); setKotor(new Set()); } })
      .catch(() => { if (!batal) setGagal(true); });
    return () => { batal = true; };
  }, [komponenId, tp]);

  const siswa = useMemo(() => data?.siswa ?? [], [data]);
  const { tampil, bar } = useFilter(siswa);

  function tandai(pid: string) {
    setKotor((s) => new Set(s).add(pid));
    onBerubah(true);
  }

  function ubahSkor(pid: string, a: AspekUji, v: string) {
    if (v !== "" && !/^\d{0,3}([.,]\d{0,2})?$/.test(v)) return;
    if (v !== "" && Number(v.replace(",", ".")) > a.maks) return;
    setDraf((d) => ({ ...d, [pid]: { ...d[pid], skor: { ...d[pid].skor, [a.id]: v }, tanggalUji: d[pid].tanggalUji || (v ? hariIni() : "") } }));
    tandai(pid);
  }

  function ubahTanggal(pid: string, v: string) {
    setDraf((d) => ({ ...d, [pid]: { ...d[pid], tanggalUji: v } }));
    tandai(pid);
  }

  async function kirim() {
    if (!data) return;
    setSimpan(true);
    try {
      const nilai = [...kotor].map((pid) => ({
        penempatanId: pid,
        skor: Object.fromEntries(Object.entries(draf[pid]?.skor ?? {}).filter(([, v]) => v !== "").map(([k, v]) => [k, Number(v.replace(",", "."))])),
        tanggalUji: draf[pid]?.tanggalUji || null,
        catatan: draf[pid]?.catatan ?? "",
      }));
      const hasil = await json<DataUji>(await fetch(`/api/magang/penilaian/uji/${encodeURIComponent(data.komponen.id)}?tp=${encodeURIComponent(tp)}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nilai }),
      }));
      terapkan(hasil);
      toast.success("Nilai disimpan", data.komponen.nama);
    } catch (e) {
      toast.error("Gagal menyimpan nilai", e instanceof Error ? e.message : "Coba lagi");
    } finally {
      setSimpan(false);
    }
  }

  if (gagal) return <p className="rounded-3xl bg-white py-16 text-center text-xs font-semibold text-slate-500 dark:bg-[#1E293B]">Gagal memuat data penilaian</p>;
  if (!data) return <div className="flex justify-center rounded-3xl bg-white py-24 shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] dark:bg-[#1E293B]"><Loader2 className="animate-spin text-[#7C3AED]" /></div>;

  const k = data.komponen;
  const totalMaks = k.aspek.reduce((a, b) => a + b.maks, 0);
  const sudah = siswa.filter((s) => s.nilai !== null).length;

  return (
    <div className="space-y-4">
      <SeksiPkl ikon={ClipboardList} judul={k.nama}
        aksi={<span className="shrink-0 rounded-full bg-[#7C3AED]/10 px-3 py-1.5 text-[11px] font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">{sudah}/{siswa.length} dinilai</span>}>
        {bar}
        {tampil.length === 0 ? (
          <p className="py-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">{siswa.length ? "Siswa tidak ditemukan" : "Belum ada siswa PKL pada tahun pelajaran ini"}</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto rounded-2xl lg:block">
              <table className="w-full border-collapse text-left" style={{ minWidth: 520 + k.aspek.length * 58 }}>
                <thead>
                  <tr style={{ backgroundColor: "#0F172A" }}>
                    <th className="w-10 px-2 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white">No</th>
                    <th className="min-w-[210px] px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-white">Siswa</th>
                    {k.aspek.map((a, i) => (
                      <th key={a.id} title={a.label} className="w-14 px-1 py-2 text-center text-white">
                        <span className="block text-[10px] font-extrabold">A{i + 1}</span>
                        <span className="block text-[9px] font-semibold text-white/60">/{a.maks}</span>
                      </th>
                    ))}
                    <th className="w-16 px-2 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white">Total</th>
                    <th className="w-36 px-2 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white">Tanggal Uji</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/40">
                  {tampil.map((s, idx) => {
                    const d = draf[s.penempatanId];
                    const h = hitung(k, d?.skor ?? {});
                    return (
                      <tr key={s.penempatanId} className={`align-middle transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${kotor.has(s.penempatanId) ? "bg-[#7C3AED]/5" : ""}`}>
                        <td className="px-2 py-3 text-center text-[11px] font-bold text-slate-400">{idx + 1}</td>
                        <td className="px-3 py-2.5">
                          <p className="truncate text-[13px] font-bold text-slate-800 dark:text-slate-100">{namaSiswa(s.nama)}</p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{s.kelas} · {s.instansi}</p>
                        </td>
                        {k.aspek.map((a) => (
                          <td key={a.id} className="px-1 py-2.5">
                            <input inputMode="decimal" value={d?.skor[a.id] ?? ""} onChange={(e) => ubahSkor(s.penempatanId, a, e.target.value)} title={`${a.label} (maks ${a.maks})`}
                              className="w-full rounded-lg bg-slate-100 px-1 py-2 text-center text-[13px] font-bold tabular-nums text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-[#7C3AED]/50 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900" />
                          </td>
                        ))}
                        <td className="px-2 py-3 text-center">
                          <span className={`inline-block min-w-11 rounded-lg px-2 py-1 text-[12px] font-extrabold tabular-nums ${h.nilai !== null ? "bg-[#7C3AED] text-white" : "text-slate-500 dark:text-slate-300"}`}>
                            {totalMaks === 100 || h.nilai === null ? fmt(h.total) : fmt(h.nilai)}
                          </span>
                        </td>
                        <td className="px-2 py-2.5">
                          <input type="date" value={d?.tanggalUji ?? ""} onChange={(e) => ubahTanggal(s.penempatanId, e.target.value)}
                            className="w-full rounded-lg bg-slate-100 px-2 py-2 text-[12px] font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-[#7C3AED]/50 dark:bg-slate-800 dark:text-slate-200" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 lg:hidden">
              {tampil.map((s) => {
                const d = draf[s.penempatanId];
                const h = hitung(k, d?.skor ?? {});
                return (
                  <div key={s.penempatanId} className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
                    <div className="mb-3 flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-bold text-slate-900 dark:text-white">{namaSiswa(s.nama)}</p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{s.kelas} · {s.instansi}</p>
                      </div>
                      <span className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold ${h.nilai !== null ? "bg-[#7C3AED] text-white" : "bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300"}`}>
                        {totalMaks === 100 || h.nilai === null ? fmt(h.total) : fmt(h.nilai)}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {k.aspek.map((a, i) => (
                        <label key={a.id} className="block">
                          <span className="mb-0.5 block text-center text-[10px] font-extrabold text-[#6D28D9] dark:text-[#C4B5FD]">A{i + 1}<span className="font-semibold text-slate-400">/{a.maks}</span></span>
                          <input inputMode="decimal" value={d?.skor[a.id] ?? ""} onChange={(e) => ubahSkor(s.penempatanId, a, e.target.value)}
                            className="w-full rounded-lg bg-white px-1 py-2 text-center text-[13px] font-bold text-slate-800 outline-none focus:ring-2 focus:ring-[#7C3AED]/50 dark:bg-slate-900 dark:text-slate-100" />
                        </label>
                      ))}
                    </div>
                    <label className="mt-2.5 flex items-center gap-2">
                      <span className="shrink-0 text-[11px] font-bold text-slate-500 dark:text-slate-400">Tanggal uji</span>
                      <input type="date" value={d?.tanggalUji ?? ""} onChange={(e) => ubahTanggal(s.penempatanId, e.target.value)}
                        className="min-w-0 flex-1 rounded-lg bg-white px-2.5 py-2 text-[12px] font-semibold text-slate-700 outline-none dark:bg-slate-900 dark:text-slate-200" />
                    </label>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </SeksiPkl>

      <SeksiPkl ikon={ListChecks} judul="Aspek Penilaian"
        aksi={<span className="shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">Maks {totalMaks}</span>}>
        <ol className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {k.aspek.map((a, i) => (
            <li key={a.id} className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/50">
              <span className="flex h-6 w-8 shrink-0 items-center justify-center rounded-md bg-[#7C3AED]/10 text-[10.5px] font-extrabold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">A{i + 1}</span>
              <span className="min-w-0 flex-1 text-[12px] leading-snug text-slate-700 dark:text-slate-200">{a.label}</span>
              <span className="shrink-0 text-[11px] font-bold text-slate-400">1–{a.maks}</span>
            </li>
          ))}
        </ol>
      </SeksiPkl>

      {kotor.size > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white py-2.5 pl-4 pr-2.5 shadow-[0_18px_40px_-12px_rgba(45,2,129,0.55)] dark:bg-[#1E293B]">
            <span className="text-[12.5px] font-bold text-slate-600 dark:text-slate-300">{kotor.size} siswa belum disimpan</span>
            <button type="button" data-keep-style disabled={simpan} onClick={kirim}
              className="flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-bold disabled:opacity-60" style={{ background: GRADIEN_PKL, color: "#FFFFFF" }}>
              {simpan ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Simpan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function RekapPkl({ tp }: { tp: string }) {
  const [data, setData] = useState<DataRekap | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let batal = false;
    fetch(`/api/magang/penilaian/rekap?tp=${encodeURIComponent(tp)}`, { cache: "no-store" })
      .then((r) => json<DataRekap>(r))
      .then((d) => { if (!batal) setData(d); })
      .catch(() => { if (!batal) setGagal(true); });
    return () => { batal = true; };
  }, [tp]);

  const siswa = useMemo(() => data?.siswa ?? [], [data]);
  const { tampil, bar } = useFilter(siswa);

  if (gagal) return <p className="rounded-3xl bg-white py-16 text-center text-xs font-semibold text-slate-500 dark:bg-[#1E293B]">Gagal memuat rekap</p>;
  if (!data) return <div className="flex justify-center rounded-3xl bg-white py-24 shadow-[0_8px_24px_-16px_rgba(45,2,129,0.35)] dark:bg-[#1E293B]"><Loader2 className="animate-spin text-[#7C3AED]" /></div>;

  const lengkap = siswa.filter((s) => s.rataRata !== null).length;
  const sel = (v: number | null) => (
    <span className={`inline-block min-w-10 rounded-lg px-1.5 py-1 text-[12px] font-bold tabular-nums ${v !== null ? "bg-[#7C3AED]/10 text-[#5B21B6] dark:bg-[#7C3AED]/25 dark:text-[#DDD6FE]" : "text-slate-400"}`}>{fmt(v)}</span>
  );

  return (
    <SeksiPkl ikon={Trophy} judul="Rekap Nilai PKL"
      aksi={<span className="shrink-0 rounded-full bg-[#7C3AED]/10 px-3 py-1.5 text-[11px] font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">{lengkap}/{siswa.length} lengkap</span>}>
      {bar}
      {tampil.length === 0 ? (
        <p className="py-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">{siswa.length ? "Siswa tidak ditemukan" : "Belum ada siswa PKL pada tahun pelajaran ini"}</p>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl lg:block">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr style={{ backgroundColor: "#0F172A" }}>
                  <th className="w-10 px-2 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white">No</th>
                  <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-white">Siswa</th>
                  <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-white">Pembimbing</th>
                  {data.komponen.map((k) => <th key={k.id} className="px-2 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white">{k.nama}</th>)}
                  <th className="px-2 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white">Instansi</th>
                  <th className="px-2 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white">Rata-rata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/40">
                {tampil.map((s, i) => (
                  <tr key={s.penempatanId} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-2 py-3 text-center text-[11px] font-bold text-slate-400">{i + 1}</td>
                    <td className="px-3 py-2.5">
                      <p className="truncate text-[13px] font-bold text-slate-800 dark:text-slate-100">{namaSiswa(s.nama)}</p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{s.kelas} · {s.instansi}</p>
                    </td>
                    <td className="px-3 py-2.5 text-[12px] text-slate-600 dark:text-slate-300">{s.pembimbing ? namaOrang(s.pembimbing) : "–"}</td>
                    {data.komponen.map((k) => <td key={k.id} className="px-2 py-2.5 text-center">{sel(s.nilai[k.id] ?? null)}</td>)}
                    <td className="px-2 py-2.5 text-center">{sel(s.nilaiInstansi)}</td>
                    <td className="px-2 py-2.5 text-center">
                      {s.rataRata !== null
                        ? <span className="inline-block min-w-12 rounded-lg bg-[#7C3AED] px-2 py-1 text-[12px] font-extrabold tabular-nums text-white">{fmt(s.rataRata)}</span>
                        : <span className="text-[11px] font-bold text-slate-400">{s.terisi}/{s.jumlah}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-2.5 lg:hidden">
            {tampil.map((s) => (
              <div key={s.penempatanId} className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
                <div className="mb-2.5 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-slate-900 dark:text-white">{namaSiswa(s.nama)}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{s.kelas} · {s.instansi}</p>
                  </div>
                  <span className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold ${s.rataRata !== null ? "bg-[#7C3AED] text-white" : "bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300"}`}>
                    {s.rataRata !== null ? fmt(s.rataRata) : `${s.terisi}/${s.jumlah}`}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[...data.komponen.map((k) => ({ id: k.id, nama: k.nama, v: s.nilai[k.id] ?? null })), { id: "instansi", nama: "Instansi", v: s.nilaiInstansi }].map((x) => (
                    <div key={x.id} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-slate-900">
                      <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">{x.nama}</span>
                      <span className="text-[12px] font-bold tabular-nums text-slate-800 dark:text-slate-100">{fmt(x.v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </SeksiPkl>
  );
}

export function AturKomponenModal({ komponen, onClose, onSimpan }: { komponen: KomponenUji[]; onClose: () => void; onSimpan: (k: KomponenUji[]) => void }) {
  const toast = useToast();
  const [isi, setIsi] = useState<KomponenUji[]>(() => komponen.map((k) => ({ ...k, aspek: k.aspek.map((a) => ({ ...a })) })));
  const [aktif, setAktif] = useState(0);
  const [simpan, setSimpan] = useState(false);
  const k = isi[aktif];

  function ubahK(patch: Partial<KomponenUji>) {
    setIsi((l) => l.map((x, i) => (i === aktif ? { ...x, ...patch } : x)));
  }
  function ubahA(j: number, patch: Partial<AspekUji>) {
    ubahK({ aspek: k.aspek.map((a, i) => (i === j ? { ...a, ...patch } : a)) });
  }
  function geserA(j: number, arah: -1 | 1) {
    const t = j + arah;
    if (t < 0 || t >= k.aspek.length) return;
    const b = [...k.aspek];
    [b[j], b[t]] = [b[t], b[j]];
    ubahK({ aspek: b });
  }
  function tambahK() {
    setIsi((l) => [...l, { id: "", nama: `Komponen ${l.length + 1}`, judul: "", aspek: [{ id: "", label: "", maks: 10 }] }]);
    setAktif(isi.length);
  }
  function hapusK() {
    if (isi.length <= 1) return;
    if (!window.confirm(`Hapus komponen "${k.nama}"? Nilai yang sudah diisi tidak tampil lagi di rekap.`)) return;
    setIsi((l) => l.filter((_, i) => i !== aktif));
    setAktif(0);
  }

  async function kirim() {
    setSimpan(true);
    try {
      const hasil = await json<KomponenUji[]>(await fetch("/api/magang/penilaian/komponen", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ komponen: isi }),
      }));
      onSimpan(hasil);
      toast.success("Komponen penilaian disimpan");
      onClose();
    } catch (e) {
      toast.error("Gagal menyimpan", e instanceof Error ? e.message : "Coba lagi");
    } finally {
      setSimpan(false);
    }
  }

  const maks = k ? k.aspek.reduce((a, b) => a + (Number(b.maks) || 0), 0) : 0;

  return (
    <div className="fixed inset-0 z-70 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl dark:bg-slate-900 sm:rounded-3xl">
        <div className="app-sheet-header flex shrink-0 items-center gap-3 px-5 py-4" style={{ background: GRADIEN_PKL, color: "#FFFFFF" }}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)" }}><ListChecks size={17} /></span>
          <p className="min-w-0 flex-1 truncate text-[15px] font-extrabold" style={{ color: "#FFFFFF" }}>Komponen Uji Laporan</p>
          <button type="button" data-keep-style onClick={onClose} aria-label="Tutup" className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}><X size={16} /></button>
        </div>
        <div className="flex shrink-0 gap-1.5 overflow-x-auto bg-slate-50 px-5 py-3 dark:bg-slate-800/60">
          {isi.map((x, i) => (
            <button key={i} type="button" data-keep-style onClick={() => setAktif(i)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-[12.5px] font-bold ${i === aktif ? "" : "bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"}`}
              style={i === aktif ? { background: GRADIEN_PKL, color: "#FFFFFF" } : undefined}>{x.nama || "Tanpa nama"}</button>
          ))}
          {isi.length < 8 && (
            <button type="button" onClick={tambahK} className="flex shrink-0 items-center gap-1 rounded-xl bg-[#7C3AED]/10 px-3 py-2 text-[12.5px] font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
              <Plus size={14} /> Tambah
            </button>
          )}
        </div>
        {k && (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[200px_minmax(0,1fr)]">
              <label className="block">
                <span className="mb-1.5 block text-[11.5px] font-bold text-slate-500 dark:text-slate-400">Nama komponen</span>
                <input value={k.nama} onChange={(e) => ubahK({ nama: e.target.value })} className={kelasInput} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[11.5px] font-bold text-slate-500 dark:text-slate-400">Judul di Excel</span>
                <input value={k.judul} onChange={(e) => ubahK({ judul: e.target.value })} placeholder="PENILAIAN LAPOR DIRI PRAKTIK KERJA LAPANGAN" className={kelasInput} />
              </label>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] font-extrabold text-slate-700 dark:text-slate-200">Aspek</span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${maks === 100 ? "bg-[#7C3AED]/10 text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]" : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"}`}>Total skala {maks}</span>
              </div>
              <div className="space-y-2">
                {k.aspek.map((a, j) => (
                  <div key={j} className="flex items-start gap-2 rounded-2xl bg-slate-50 p-2.5 dark:bg-slate-800/50">
                    <span className="mt-2 flex h-6 w-8 shrink-0 items-center justify-center rounded-md bg-[#7C3AED]/10 text-[10.5px] font-extrabold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">A{j + 1}</span>
                    <textarea rows={2} value={a.label} onChange={(e) => ubahA(j, { label: e.target.value })} placeholder="Teks aspek" className={`${kelasInput} min-w-0 flex-1 resize-none`} />
                    <label className="w-16 shrink-0">
                      <span className="block text-center text-[9.5px] font-bold text-slate-400">Maks</span>
                      <input inputMode="numeric" value={a.maks || ""} onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 3); ubahA(j, { maks: Number(v) || 0 }); }}
                        className="w-full rounded-lg bg-white px-1 py-1.5 text-center text-[13px] font-bold text-slate-800 outline-none focus:ring-2 focus:ring-[#7C3AED]/50 dark:bg-slate-900 dark:text-slate-100" />
                    </label>
                    <div className="flex shrink-0 flex-col gap-1">
                      <button type="button" onClick={() => geserA(j, -1)} disabled={j === 0} aria-label="Naik" className="rounded-md p-1 text-slate-400 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700"><ArrowUp size={13} /></button>
                      <button type="button" onClick={() => geserA(j, 1)} disabled={j === k.aspek.length - 1} aria-label="Turun" className="rounded-md p-1 text-slate-400 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700"><ArrowDown size={13} /></button>
                    </div>
                    <button type="button" onClick={() => ubahK({ aspek: k.aspek.filter((_, i) => i !== j) })} disabled={k.aspek.length <= 1} aria-label="Hapus aspek"
                      className="mt-1.5 rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-30 dark:hover:bg-rose-500/15"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
              {k.aspek.length < 20 && (
                <button type="button" onClick={() => ubahK({ aspek: [...k.aspek, { id: "", label: "", maks: 10 }] })}
                  className="mt-2 flex items-center gap-1.5 rounded-xl bg-[#7C3AED]/10 px-3.5 py-2 text-[12px] font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
                  <Plus size={14} /> Tambah aspek
                </button>
              )}
            </div>
          </div>
        )}
        <div className="flex shrink-0 items-center gap-2 bg-slate-50 px-5 py-3.5 dark:bg-slate-800/60">
          <button type="button" onClick={hapusK} disabled={isi.length <= 1}
            className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-[12.5px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:text-rose-300 dark:hover:bg-rose-500/15">
            <Trash2 size={14} /> Hapus komponen
          </button>
          <span className="flex-1" />
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">Batal</button>
          <button type="button" data-keep-style disabled={simpan || isi.some((x) => !x.nama.trim() || x.aspek.some((a) => !a.label.trim() || !a.maks))} onClick={kirim}
            className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-50" style={{ background: GRADIEN_PKL, color: "#FFFFFF" }}>
            {simpan ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Simpan
          </button>
        </div>
      </div>
    </div>
  );
}
