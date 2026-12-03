"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, Plus, FileText, Download, Pencil, Trash2, Eye,
  AlertCircle, GraduationCap, CalendarDays, ChevronRight,
  Clock, BarChart3,
} from "lucide-react";
import { useToast } from "@/components/shared/ToastSystem";
import { MobileDetailModal } from "@/components/shared/MobileDetailModal";
import { MateriFormModal, type MateriItem } from "./MateriFormModal";
import { AppDetailSheet } from "@/components/app/AppUI";
import { useIsAppMode } from "@/lib/pwaInstall";
import { namaOrang } from "@/lib/nama";
import { AppFeaturedRow, AppListItem } from "./AppMateriTugasUI";
import { KartuSamping, PanelDesktopShell, Petak, PilihanSelect } from "@/components/shared/PanelDesktop";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}

function chunkOf4<T>(items: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += 4) out.push(items.slice(i, i + 4));
  return out;
}

export function MateriListPage({
  embedded = false, currentUserId, currentUserRole, mapelOptions, canCreate = true,
  mobileNative = false, search: controlledSearch, onSearchChange: controlledOnSearchChange, desktopKategori,
}: {
  desktopKategori?: ReactNode;
  embedded?: boolean;
  currentUserId?: string;
  currentUserRole?: string;
  mapelOptions?: string[];
  canCreate?: boolean;
  mobileNative?: boolean;
  search?: string;
  onSearchChange?: (v: string) => void;
} = {}) {
  const toast = useToast();
  const appMode = useIsAppMode();
  const router = useRouter();
  const pathname = usePathname();
  const rolePrefix = pathname?.startsWith("/admin") ? "/admin" : "/guru";
  const canEdit = (m: MateriItem) => !currentUserRole || currentUserRole === "ADMIN" || m.createdBy.id === currentUserId;
  const [list, setList] = useState<MateriItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [internalSearch, setInternalSearch] = useState("");
  const search = controlledSearch ?? internalSearch;
  const setSearch = controlledOnSearchChange ?? setInternalSearch;
  const [mapelFilter, setMapelFilter] = useState<string | null>(null);
  const [kelasFilter, setKelasFilter] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MateriItem | null>(null);
  const [detailItem, setDetailItem] = useState<MateriItem | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/materi");
      const data = await res.json();
      setList(Array.isArray(data) ? data : []);
    } catch {
      setError("Gagal memuat materi. Pastikan server berjalan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchList(); }, [fetchList]);

  async function handleDelete(m: MateriItem) {
    if (!await toast.confirm("Hapus materi?", `"${m.judul}" akan dihapus permanen.`)) return;
    const res = await fetch(`/api/materi/${m.id}`, { method: "DELETE" });
    if (res.ok) {
      setList((prev) => prev.filter((x) => x.id !== m.id));
      toast.success("Materi dihapus", m.judul);
    } else {
      toast.error("Gagal menghapus materi");
    }
  }

  const uniqueMapel = useMemo(() => Array.from(new Set(list.map((m) => m.mapel))).sort(), [list]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((m) => {
      if (mapelFilter && m.mapel !== mapelFilter) return false;
      if (kelasFilter && m.kelasList.length > 0 && !m.kelasList.some((k) => k.id === kelasFilter)) return false;
      if (!q) return true;
      return m.judul.toLowerCase().includes(q) ||
        m.mapel.toLowerCase().includes(q) ||
        m.kelasList.some((k) => k.nama.toLowerCase().includes(q));
    });
  }, [list, search, mapelFilter, kelasFilter]);

  const uniqueKelas = useMemo(() => {
    const peta = new Map<string, string>();
    list.forEach((m) => m.kelasList.forEach((k) => peta.set(k.id, k.nama)));
    return Array.from(peta, ([id, nama]) => ({ id, nama })).sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }, [list]);

  const statistik = useMemo(() => {
    const bulan = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" });
    const kini = bulan.format(new Date());
    const hitung = new Map<string, number>();
    list.forEach((m) => hitung.set(m.mapel, (hitung.get(m.mapel) ?? 0) + 1));
    return {
      total: list.length,
      bulanIni: list.filter((m) => bulan.format(new Date(m.createdAt)) === kini).length,
      berkas: list.filter((m) => m.fileUrl).length,
      perMapel: Array.from(hitung).sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }, [list]);

  const chunked = useMemo(() => chunkOf4(filtered), [filtered]);
  const terbaru = useMemo(() => [...filtered].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)), [filtered]);

  return (
    <div className="min-w-0 space-y-5">
      <PanelDesktopShell
        judul="Materi & Tugas"
        aksi={canCreate ? (
          <button type="button" onClick={() => { setEditItem(null); setModalOpen(true); }}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white hover:brightness-110">
            <Plus size={14} /> Tambah Materi
          </button>
        ) : undefined}
        filter={<>
          {desktopKategori}
          <PilihanSelect label="Mata Pelajaran" value={mapelFilter ?? ""} onChange={(v) => setMapelFilter(v || null)}
            options={[{ value: "", label: `Semua (${list.length})` }, ...uniqueMapel.map((mp) => ({ value: mp, label: mp }))]} />
          <PilihanSelect label="Kelas" value={kelasFilter ?? ""} onChange={(v) => setKelasFilter(v || null)}
            options={[{ value: "", label: "Semua kelas" }, ...uniqueKelas.map((k) => ({ value: k.id, label: k.nama }))]} />
        </>}
        judulData="Daftar Materi"
        jumlah={filtered.length}
        cari={search}
        onCari={setSearch}
        placeholderCari="Cari judul, mapel, atau kelas..."
        pemberitahuan={(!canCreate || error) && (
          <div className="space-y-2 px-5 pb-4">
            {!canCreate && (
              <p className="flex items-center gap-2 rounded-xl bg-[#F1EDFA] px-4 py-3 text-xs font-semibold text-[#3E03B3] dark:bg-slate-700 dark:text-[#C4B5FD]">
                <AlertCircle size={14} className="shrink-0" />
                Anda belum terdaftar sebagai pengampu mata pelajaran apa pun, jadi belum bisa menambahkan materi. Hubungi admin bila ini keliru.
              </p>
            )}
            {error && (
              <p className="flex items-center gap-2 rounded-xl bg-[#FEE2E2] px-4 py-3 text-xs font-semibold text-[#DC2626]">
                <AlertCircle size={14} className="shrink-0" />{error}
              </p>
            )}
          </div>
        )}
        tabel={
          <div className="overflow-x-auto">
            {loading && <div className="px-5 py-10 text-center text-sm text-slate-400">Memuat data...</div>}
            {!loading && filtered.length === 0 && (
              <div className="px-5 py-14 text-center">
                <BookOpen size={32} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                <p className="mb-4 text-sm text-slate-400">{search.trim() ? `Tidak ada materi dengan kata kunci "${search.trim()}"` : mapelFilter || kelasFilter ? "Tidak ada materi pada filter ini" : "Belum ada materi"}</p>
                {!search.trim() && !mapelFilter && !kelasFilter && canCreate && (
                  <button type="button" onClick={() => { setEditItem(null); setModalOpen(true); }}
                    className="mx-auto flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
                    <Plus size={14} /> Tambah Materi Pertama
                  </button>
                )}
              </div>
            )}
            {!loading && filtered.length > 0 && (
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead style={{ backgroundColor: "#0F172A" }}>
                  <tr>
                    {["Materi", "Mata Pelajaran", "Kelas", "Dibuat Oleh", "Tanggal"].map((h) => (
                      <th key={h} className="whitespace-nowrap px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-white first:pl-5">{h}</th>
                    ))}
                    <th className="whitespace-nowrap px-5 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-white">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/40">
                  {filtered.map((m) => (
                    <tr key={m.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50">
                      <td className="py-3 pl-5 pr-4">
                        <button type="button" onClick={() => router.push(`${rolePrefix}/materi/${m.id}`)} className="flex items-center gap-2.5 text-left">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F1EDFA] text-[#3E03B3] dark:bg-slate-700 dark:text-[#C4B5FD]">
                            <FileText size={14} />
                          </span>
                          <span className="max-w-[240px] truncate text-sm font-bold text-slate-800 hover:text-primary dark:text-slate-100">{m.judul}</span>
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          <GraduationCap size={10} /> {m.mapel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {m.kelasList.length ? (
                          <div className="flex flex-wrap gap-1">
                            {m.kelasList.map((k) => (
                              <span key={k.id} className="inline-flex items-center rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">{k.nama}</span>
                            ))}
                          </div>
                        ) : "Semua Kelas"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{namaOrang(m.createdBy.nama)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1"><CalendarDays size={11} />{formatDate(m.createdAt)}</span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => router.push(`${rolePrefix}/materi/${m.id}`)} title="Lihat materi" data-row-act
                            className="flex h-8 w-8 items-center justify-center rounded-lg">
                            <Eye size={14} />
                          </button>
                          {m.fileUrl && (
                            <a href={m.fileUrl} target="_blank" rel="noopener noreferrer" title="Unduh file" data-row-act
                              className="flex h-8 w-8 items-center justify-center rounded-lg">
                              <Download size={14} />
                            </a>
                          )}
                          {canEdit(m) && (
                            <>
                              <button onClick={() => { setEditItem(m); setModalOpen(true); }} title="Edit" data-row-act
                                className="flex h-8 w-8 items-center justify-center rounded-lg">
                                <Pencil size={14} />
                              </button>
                              <button onClick={() => handleDelete(m)} title="Hapus" data-row-act
                                className="flex h-8 w-8 items-center justify-center rounded-lg">
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        }
        samping={<>
          <KartuSamping judul="Statistik Materi" ikon={<BarChart3 size={18} />}>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Petak label="Total" nilai={statistik.total} warna="#3E03B3" satuan="materi" />
              <Petak label="Bulan ini" nilai={statistik.bulanIni} warna="#22A06B" satuan="materi" />
              <Petak label="Ada file" nilai={statistik.berkas} warna="#3B82F6" satuan="materi" />
              <Petak label="Mapel" nilai={uniqueMapel.length} warna="#F26A3D" />
            </div>
            {statistik.perMapel.length > 0 && (
              <div className="mt-4 space-y-2.5 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900/60">
                {statistik.perMapel.map(([mp, n]) => (
                  <button key={mp} type="button" onClick={() => setMapelFilter(mapelFilter === mp ? null : mp)} className="block w-full text-left">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`truncate font-bold ${mapelFilter === mp ? "text-primary" : "text-slate-700 dark:text-slate-200"}`}>{mp}</span>
                      <span className="shrink-0 font-semibold tabular-nums text-slate-500 dark:text-slate-400">{n}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div className="h-full rounded-full" style={{ width: `${Math.round((n / statistik.total) * 100)}%`, background: "#3E03B3" }} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </KartuSamping>
          <KartuSamping judul="Materi Terbaru" ikon={<Clock size={18} />} warnaIkon="#FFE9E2">
            <div className="mt-3 space-y-1">
              {terbaru.length === 0 ? (
                <p className="py-6 text-center text-xs font-semibold text-slate-400">Belum ada materi</p>
              ) : terbaru.slice(0, 5).map((m) => (
                <button key={m.id} type="button" onClick={() => router.push(`${rolePrefix}/materi/${m.id}`)}
                  className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F1EDFA] text-[#3E03B3] dark:bg-slate-700 dark:text-[#C4B5FD]"><FileText size={15} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">{m.judul}</span>
                    <span className="block truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{m.mapel} · {formatDate(m.createdAt)}</span>
                  </span>
                  <ChevronRight size={14} className="shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          </KartuSamping>
        </>}
      />

      {mobileNative && appMode && (
        <div className="space-y-5 lg:hidden">
          {uniqueMapel.length > 1 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[null, ...uniqueMapel].map((mp) => (
                <button key={mp ?? "all"} type="button" onClick={() => setMapelFilter(mp)}
                  className="shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-colors"
                  style={mapelFilter === mp ? { background: "#3E03B3", color: "#fff" } : { background: "#F1F5F9", color: "#475569" }}>
                  {mp ?? "Semua"}
                </button>
              ))}
            </div>
          )}

          {!canCreate && (
            <p className="rounded-2xl px-4 py-3 text-sm font-semibold" style={{ background: "#F1EDFA", color: "#3E03B3" }}>
              Anda belum terdaftar sebagai pengampu mata pelajaran apa pun, jadi belum bisa menambahkan materi.
            </p>
          )}
          {error && <p className="rounded-2xl px-4 py-3 text-sm font-semibold" style={{ background: "#F1EDFA", color: "#3E03B3" }}>{error}</p>}

          {loading ? (
            <div className="space-y-4">{[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />)}</div>
          ) : (
            <>
              <AppFeaturedRow judul="Materi Terbaru" items={terbaru.slice(0, 5)} icon={BookOpen}
                meta={(m) => ({ icon: Clock, text: formatDate(m.createdAt) })} onOpen={setDetailItem} />
              <section>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Semua Materi</h2>
                  {canCreate && (
                    <button type="button" onClick={() => { setEditItem(null); setModalOpen(true); }}
                      className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white active:scale-95"
                      style={{ background: "#3E03B3" }}>
                      <Plus size={14} /> Tambah
                    </button>
                  )}
                </div>
                {terbaru.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    {search.trim() || mapelFilter ? "Tidak ada hasil" : "Belum ada materi"}
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {terbaru.map((m, i) => (
                      <li key={m.id}>
                        <AppListItem i={i} icon={BookOpen} judul={m.judul} mapel={m.mapel} tanggal={formatDate(m.createdAt)}
                          meta={{ icon: Clock, text: formatDate(m.createdAt) }} onOpen={() => setDetailItem(m)} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {mobileNative && !appMode && (
        <div className="relative isolate -mx-4 space-y-3 px-4 lg:hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500">{filtered.length} materi</span>
            {canCreate && (
              <button type="button" onClick={() => { setEditItem(null); setModalOpen(true); }}
                className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-sm"
                style={{ background: "#3E03B3" }}>
                <Plus size={13} /> Tambah
              </button>
            )}
          </div>

          {uniqueMapel.length > 1 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button type="button" onClick={() => setMapelFilter(null)}
                className="shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold shadow-[0_2px_6px_rgba(0,0,0,0.05)] transition-colors"
                style={mapelFilter === null ? { background: "#3E03B3", color: "#fff" } : { background: "#fff", color: "#64748b" }}>
                Semua
              </button>
              {uniqueMapel.map((mp) => (
                <button key={mp} type="button" onClick={() => setMapelFilter(mp)}
                  className="shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold shadow-[0_2px_6px_rgba(0,0,0,0.05)] transition-colors"
                  style={mapelFilter === mp ? { background: "#3E03B3", color: "#fff" } : { background: "#fff", color: "#64748b" }}>
                  {mp}
                </button>
              ))}
            </div>
          )}

          <AnimatePresence>
            {!canCreate && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex items-center gap-2 rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] px-4 py-3 text-sm text-[#000000] dark:border-[#000000]/40 dark:bg-slate-700 dark:text-[#C4B5FD]">
                <AlertCircle size={14} className="shrink-0" />
                Anda belum terdaftar sebagai pengampu mata pelajaran apa pun, jadi belum bisa menambahkan materi.
              </motion.div>
            )}
            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex items-center gap-2 rounded-2xl border border-[#F6FEE8] bg-[#F6FEE8] px-4 py-3 text-sm text-[#5D900F] dark:border-[#48700B]/40 dark:bg-slate-700 dark:text-[#C4B5FD]">
                <AlertCircle size={14} className="shrink-0" />{error}
              </motion.div>
            )}
          </AnimatePresence>

          {loading && (
            <div className="rounded-3xl bg-white py-14 text-center shadow-[0_2px_8px_rgba(0,0,0,0.05)] dark:bg-[#1E293B]">
              <p className="text-sm text-slate-400">Memuat data...</p>
            </div>
          )}
          {!loading && filtered.length === 0 && (
            <div className="flex flex-col items-center rounded-3xl bg-white px-6 py-14 text-center shadow-[0_2px_8px_rgba(0,0,0,0.05)] dark:bg-[#1E293B]">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl" style={{ backgroundColor: "#F1F5F9" }}>
                <BookOpen size={24} style={{ color: "#3E03B3" }} />
              </div>
              <p className="mt-4 text-sm text-slate-400">{search.trim() ? `Tidak ada materi dengan kata kunci "${search.trim()}"` : "Belum ada materi"}</p>
              {!search.trim() && canCreate && (
                <motion.button onClick={() => { setEditItem(null); setModalOpen(true); }}
                  whileTap={{ scale: 0.97 }}
                  className="mt-4 flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold text-white"
                  style={{ background: "#3E03B3" }}>
                  <Plus size={14} /> Tambah Materi Pertama
                </motion.button>
              )}
            </div>
          )}
          {!loading && filtered.length > 0 && (
            <div className="space-y-2.5">
              {chunked.map((group, gi) => (
                <motion.div key={gi}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: gi * 0.05 }}
                  className="divide-y divide-slate-100 overflow-hidden rounded-[22px] bg-white shadow-[0_4px_14px_-4px_rgba(0,0,0,0.10)] dark:divide-slate-700/50 dark:bg-[#1E293B]">
                  {group.map((m) => (
                    <button key={m.id} type="button" onClick={() => setDetailItem(m)}
                      className="flex w-full items-center gap-3 p-4 text-left">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: "#F1F5F9" }}>
                        <FileText size={18} style={{ color: "#3E03B3" }} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-800 dark:text-white">{m.judul}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                            <GraduationCap size={9} /> {m.mapel}
                          </span>
                          <span className="flex items-center gap-1 text-[9.5px] font-medium text-slate-500 dark:text-slate-400">
                            <CalendarDays size={9} />{formatDate(m.createdAt)}
                          </span>
                        </div>
                      </div>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: "#F1F5F9", color: "#3E03B3" }}>
                        <ChevronRight size={15} />
                      </span>
                    </button>
                  ))}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {detailItem && !appMode && (
          <MobileDetailModal onClose={() => setDetailItem(null)} accent="#3E03B3">
            <div className="relative px-6 pb-6 pt-10 text-center">
              <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
              <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-white/8" />
              <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-white/25 shadow-lg">
                <FileText size={24} className="text-white" />
              </div>
              <h2 className="relative mt-3 text-lg font-extrabold text-white">{detailItem.judul}</h2>
            </div>

            <div className="relative mx-auto max-w-md space-y-2 px-6 text-left">
              <div className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
                <span className="text-xs font-semibold text-white/70">Tanggal Dibuat</span>
                <span className="text-xs font-bold text-white">{formatDate(detailItem.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
                <span className="text-xs font-semibold text-white/70">Dibuat Oleh</span>
                <span className="text-xs font-bold text-white">{namaOrang(detailItem.createdBy.nama)}</span>
              </div>
              {detailItem.kelasList.length > 0 && (
                <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <span className="mb-1.5 block text-xs font-semibold text-white/70">Kelas Target</span>
                  <div className="flex flex-wrap gap-1">
                    {detailItem.kelasList.map((k) => (
                      <span key={k.id} className="rounded-lg bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white">{k.nama}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative flex flex-col gap-2 px-6 pb-6 pt-4">
              <button type="button" onClick={() => { setDetailItem(null); router.push(`${rolePrefix}/materi/${detailItem.id}`); }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3.5 text-sm font-extrabold text-[#3E03B3] shadow-lg">
                <Eye size={16} /> Lihat Materi
              </button>
              {detailItem.fileUrl && (
                <a href={detailItem.fileUrl} target="_blank" rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/15 py-3 text-sm font-bold text-white">
                  <Download size={15} /> Unduh File
                </a>
              )}
              {canEdit(detailItem) && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setEditItem(detailItem); setModalOpen(true); setDetailItem(null); }}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 py-3 text-sm font-bold text-white">
                    <Pencil size={14} /> Edit
                  </button>
                  <button type="button" onClick={() => { handleDelete(detailItem); setDetailItem(null); }}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/15 py-3 text-sm font-bold text-white">
                    <Trash2 size={14} /> Hapus
                  </button>
                </div>
              )}
            </div>
          </MobileDetailModal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {detailItem && appMode && (
          <AppDetailSheet
            onClose={() => setDetailItem(null)}
            icon={FileText}
            title={detailItem.judul}
            rows={[
              { label: "Mapel", value: detailItem.mapel },
              { label: "Tanggal Dibuat", value: formatDate(detailItem.createdAt) },
              { label: "Dibuat Oleh", value: namaOrang(detailItem.createdBy.nama) },
            ]}
            chips={{ label: "Kelas Target", values: detailItem.kelasList.map((k) => k.nama) }}
            primary={{ label: "Lihat Materi", icon: Eye, onClick: () => { const id = detailItem.id; setDetailItem(null); router.push(`${rolePrefix}/materi/${id}`); } }}
            secondary={[
              ...(detailItem.fileUrl ? [{ label: "Unduh", icon: Download, href: detailItem.fileUrl }] : []),
              ...(canEdit(detailItem) ? [
                { label: "Edit", icon: Pencil, onClick: () => { setEditItem(detailItem); setModalOpen(true); setDetailItem(null); } },
                { label: "Hapus", icon: Trash2, danger: true, onClick: () => { handleDelete(detailItem); setDetailItem(null); } },
              ] : []),
            ]}
          />
        )}
      </AnimatePresence>

      <MateriFormModal
        open={modalOpen}
        materi={editItem}
        mapelOptions={mapelOptions}
        onClose={() => setModalOpen(false)}
        onSaved={(saved) => {
          setList((prev) => {
            const exists = prev.some((x) => x.id === saved.id);
            return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
          });
        }}
      />
    </div>
  );
}
