"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Loader2, Upload, File as FileIcon, CalendarClock, Code2, ListChecks, PenLine, Download, Link2, Timer, PlayCircle, Shuffle, Lock } from "lucide-react";
import { CodePracticeCanvas } from "@/components/materi/CodePracticeCanvas";
import type { TugasItem, TugasSoalItem } from "./types";
import { formatTgl, formatTglJam } from "./types";
import { useIsAppMode } from "@/lib/pwaInstall";

function LampiranGuru({ tugas }: { tugas: TugasItem }) {
  if (!tugas.fileUrl) return null;
  return (
    <a href={tugas.fileUrl} target="_blank" rel="noopener noreferrer"
      className="mb-4 flex shrink-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:border-[#8F6DD3] hover:bg-[#F1EDFA] dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-700">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1EDFA] text-[#00AAFA] dark:bg-slate-700 dark:text-[#8F6DD3]">
        <Download size={14} />
      </span>
      <span className="min-w-0 flex-1 truncate">
        {tugas.fileName ?? "Lampiran dari guru"}
      </span>
    </a>
  );
}

function SubmitPraktikModal({
  tugas, onClose, onSubmit,
}: {
  tugas: TugasItem;
  onClose: () => void;
  onSubmit: (fd: FormData) => Promise<void>;
}) {
  const app = useIsAppMode();
  const mySubmisi = tugas.submisi?.[0];
  const [code, setCode] = useState({
    html: mySubmisi?.submittedHtml ?? tugas.starterHtml ?? "",
    css: mySubmisi?.submittedCss ?? tugas.starterCss ?? "",
    js: mySubmisi?.submittedJs ?? tugas.starterJs ?? "",
  });
  const [catatan, setCatatan] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("tugasId", tugas.id);
      fd.append("submittedHtml", code.html);
      fd.append("submittedCss", code.css);
      fd.append("submittedJs", code.js);
      if (catatan.trim()) fd.append("catatan", catatan.trim());
      await onSubmit(fd);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <motion.div initial={{ opacity: 0, y: "100%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="relative flex h-[95dvh] w-full max-w-[1400px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-800 sm:rounded-3xl">
        <div className="relative flex shrink-0 items-center gap-3 overflow-hidden px-6 py-4"
          style={{ background: app ? "#F1EDFA" : "#F26A3D" }}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-200">
            <Code2 size={18} className="text-black" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-extrabold text-black">{tugas.judul}</h2>
          </div>
          <button onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-black transition-colors hover:bg-slate-200">
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-1 flex-col overflow-y-auto p-5">
          <LampiranGuru tugas={tugas} />
          {tugas.deskripsi && (
            <p className="mb-4 shrink-0 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              {tugas.deskripsi}
            </p>
          )}
          <div>
            <CodePracticeCanvas
              key={tugas.id}
              initialHtml={code.html}
              initialCss={code.css}
              initialJs={code.js}
              onChange={setCode}
              minHeight={560}
            />
          </div>
          <div className="mt-4 flex shrink-0 flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Catatan (opsional)</label>
              <input value={catatan} onChange={(e) => setCatatan(e.target.value)}
                placeholder="Tambahkan keterangan jika diperlukan..."
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none ${app ? "focus:border-[#3E03B3]" : "focus:border-[#F26A3D]"} dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200`} />
            </div>
            <button onClick={submit} disabled={saving}
              className={`flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold shadow-sm disabled:opacity-60 ${app ? "rounded-xl text-white" : "rounded-xl text-white"}`}
              style={{ background: app ? "#3E03B3" : "#F26A3D" }}>
              {saving ? <><Loader2 size={14} className="animate-spin" /> Mengirim...</> : <><Send size={14} /> Kirim Tugas</>}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function SubmitFileModal({
  tugas, onClose, onSubmit,
}: {
  tugas: TugasItem;
  onClose: () => void;
  onSubmit: (fd: FormData) => Promise<void>;
}) {
  const app = useIsAppMode();
  const [catatan, setCatatan] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"file" | "drive">("file");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const linkValid = /^https:\/\/(drive|docs)\.google\.com\/\S+$/i.test(link.trim());
  const siap = mode === "file" ? !!file : linkValid;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!siap) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("tugasId", tugas.id);
      if (catatan.trim()) fd.append("catatan", catatan.trim());
      if (mode === "file" && file) fd.append("file", file);
      else fd.append("driveUrl", link.trim());
      await onSubmit(fd);
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.div initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-800 sm:rounded-2xl"
        style={{ maxHeight: "92vh" }}
        onClick={(e) => e.stopPropagation()}>
        <div className="relative px-6 py-5 overflow-hidden" style={{ background: app ? "#F1EDFA" : "#F26A3D" }}>
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center shrink-0">
                <Send size={18} className="text-black" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-black/60 uppercase tracking-widest">Kumpulkan Tugas</p>
                <p className="text-base font-extrabold text-black leading-tight line-clamp-1">{tugas.judul}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 shrink-0 rounded-xl bg-slate-200 flex items-center justify-center text-black hover:bg-slate-200">
              <X size={15} />
            </button>
          </div>
          <p className={`relative mt-2 flex items-center gap-1.5 text-[11px] ${app ? "text-slate-500" : "text-white/80"}`}>
            <CalendarClock size={11} /> Deadline {formatTgl(tugas.deadline)}
          </p>
        </div>
        <form onSubmit={submit} className="space-y-4 overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]" style={{ maxHeight: "calc(92vh - 84px)" }}>
          <LampiranGuru tugas={tugas} />
          {tugas.deskripsi && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-700 px-3.5 py-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {tugas.deskripsi}
            </div>
          )}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-700">
            {([["file", "Unggah File", Upload], ["drive", "Link Google Drive", Link2]] as const).map(([k, label, Ikon]) => (
              <button key={k} type="button" onClick={() => setMode(k)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${mode === k ? "bg-[#3E03B3] text-white shadow-sm" : "text-slate-500 dark:text-slate-300"}`}>
                <Ikon size={13} /> {label}
              </button>
            ))}
          </div>
          {mode === "drive" ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Link Google Drive</label>
              <input type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)}
                placeholder="https://drive.google.com/..."
                className={`w-full rounded-xl border bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:bg-slate-700 dark:text-slate-200 ${link.trim() && !linkValid ? "border-[#E8562B]" : "border-slate-200 dark:border-slate-600"} ${app ? "focus:border-[#3E03B3]" : "focus:border-[#3E03B3]"}`} />
              <p className={`mt-1.5 text-[11px] ${link.trim() && !linkValid ? "font-semibold text-[#E8562B]" : "text-slate-500 dark:text-slate-400"}`}>
                {link.trim() && !linkValid ? "Link harus dari drive.google.com atau docs.google.com" : "Pastikan akses link diatur \"Siapa saja yang memiliki link\" agar guru bisa membuka."}
              </p>
            </div>
          ) : (
          <div onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed border-slate-200 dark:border-slate-600 rounded-xl p-6 text-center cursor-pointer ${app ? "hover:border-[#3E03B3]" : "hover:border-[#F26A3D]"} transition-colors`}>
            <input ref={fileRef} type="file" accept=".pdf,.ppt,.pptx,.zip,.rar,.7z,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/zip,application/x-zip-compressed" className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            {file ? (
              <div className="flex items-center justify-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <FileIcon size={16} className="text-[#5D900F] dark:text-[#C4B5FD]" /><span className="font-medium">{file.name}</span>
              </div>
            ) : (
              <div><Upload size={26} className="mx-auto text-slate-300 mb-2" /><p className="text-sm text-slate-500">Klik untuk upload PDF/PPT/ZIP/RAR jawaban</p></div>
            )}
          </div>
          )}
          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1 block">Catatan (opsional)</label>
            <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={2}
              placeholder="Tambahkan keterangan jika diperlukan..."
              className={`w-full text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-700 dark:text-slate-200 outline-none resize-none placeholder:text-slate-400 ${app ? "focus:border-[#3E03B3]" : "focus:border-[#F26A3D]"}`} />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className={`flex-1 py-2.5 border border-slate-200 dark:border-slate-600 text-sm font-semibold text-slate-600 dark:text-slate-300 ${app ? "rounded-xl" : "rounded-xl"}`}>
              Batal
            </button>
            <button type="submit" disabled={saving || !siap}
              className={`flex-1 py-2.5 text-sm font-bold disabled:opacity-60 flex items-center justify-center gap-2 ${app ? "rounded-xl text-white" : "rounded-xl text-white"}`}
              style={{ background: app ? "#3E03B3" : "#F26A3D" }}>
              {saving ? <><Loader2 size={14} className="animate-spin" /> Mengirim...</> : <><Send size={14} /> Kumpulkan</>}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

function sisaWaktu(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const j = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const d = t % 60;
  return `${j ? `${j}:` : ""}${String(m).padStart(j ? 2 : 1, "0")}:${String(d).padStart(2, "0")}`;
}

function SubmitSoalModal({
  tugas, onClose, onSubmit,
}: {
  tugas: TugasItem;
  onClose: () => void;
  onSubmit: (fd: FormData) => Promise<void>;
}) {
  const app = useIsAppMode();
  const isPg = tugas.tipe === "PILIHAN_GANDA";
  const kunciDraf = `lms_kuis_${tugas.id}`;
  const sudahKirim = !!tugas.submisi?.length;
  const perluMulai = (!!tugas.durasiMenit || !!tugas.mulaiAt || !!tugas.acakSoal) && !tugas.sesi && !sudahKirim;
  const [soalList, setSoalList] = useState<TugasSoalItem[]>(tugas.soal ?? []);
  const [batasAt, setBatasAt] = useState<string | null>(tugas.durasiMenit && tugas.sesi ? tugas.sesi.batasAt : null);
  const [mulai, setMulai] = useState(!perluMulai);
  const [memulai, setMemulai] = useState(false);
  const [galatMulai, setGalatMulai] = useState("");
  const [sekarang, setSekarang] = useState(() => Date.now());
  const prevJawaban = tugas.submisi?.[0]?.jawaban ?? [];
  const [jawaban, setJawaban] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const j of prevJawaban) init[j.soalId] = (isPg ? j.jawabanPilihan : j.jawabanEssay) ?? "";
    if (!prevJawaban.length && typeof window !== "undefined") {
      try { Object.assign(init, JSON.parse(localStorage.getItem(kunciDraf) ?? "{}")); } catch {}
    }
    return init;
  });
  const [catatan, setCatatan] = useState("");
  const [saving, setSaving] = useState(false);
  const terkirim = useRef(false);
  const warna = app ? "#3E03B3" : isPg ? "#F26A3D" : "#0EA5E9";
  const headTone = app ? "#1E293B" : isPg ? "#0F172A" : "#FFFFFF";
  const belumDibuka = !!tugas.mulaiAt && new Date(tugas.mulaiAt).getTime() > sekarang;
  const sisa = batasAt ? new Date(batasAt).getTime() - sekarang : null;
  const terjawab = soalList.filter((s) => (jawaban[s.id] ?? "").trim()).length;

  useEffect(() => {
    if (!batasAt && !belumDibuka) return;
    const t = setInterval(() => setSekarang(Date.now()), 1000);
    return () => clearInterval(t);
  }, [batasAt, belumDibuka]);

  useEffect(() => {
    if (!mulai || sudahKirim) return;
    try { localStorage.setItem(kunciDraf, JSON.stringify(jawaban)); } catch {}
  }, [jawaban, mulai, sudahKirim, kunciDraf]);

  const submit = useCallback(async () => {
    if (terkirim.current) return;
    terkirim.current = true;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("tugasId", tugas.id);
      const payload = soalList.map((s) => ({
        soalId: s.id,
        ...(isPg ? { jawabanPilihan: jawaban[s.id] ?? "" } : { jawabanEssay: jawaban[s.id] ?? "" }),
      }));
      fd.append("jawaban", JSON.stringify(payload));
      if (catatan.trim()) fd.append("catatan", catatan.trim());
      await onSubmit(fd);
      try { localStorage.removeItem(kunciDraf); } catch {}
    } finally {
      terkirim.current = false;
      setSaving(false);
    }
  }, [tugas.id, soalList, isPg, jawaban, catatan, onSubmit, kunciDraf]);

  useEffect(() => {
    if (sisa !== null && sisa <= 0 && mulai && !sudahKirim && soalList.length) void submit();
  }, [sisa, mulai, sudahKirim, soalList.length, submit]);

  async function mulaiKuis() {
    setMemulai(true);
    setGalatMulai("");
    try {
      const r = await fetch(`/api/tugas/${encodeURIComponent(tugas.id)}/mulai`, { method: "POST" });
      const d = await r.json().catch(() => null);
      if (!r.ok) { setGalatMulai(typeof d?.message === "string" ? d.message : "Kuis tidak dapat dimulai"); return; }
      setSoalList(d.soal ?? []);
      setBatasAt(tugas.durasiMenit ? d.batasAt : null);
      setSekarang(Date.now());
      setMulai(true);
    } catch {
      setGalatMulai("Server tidak dapat dijangkau");
    } finally {
      setMemulai(false);
    }
  }

  const kritis = sisa !== null && sisa < 60000;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <motion.div initial={{ opacity: 0, y: "100%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="relative flex h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-800 sm:rounded-3xl">
        <div className="relative flex shrink-0 items-center gap-3 overflow-hidden px-6 py-4" style={{ background: app ? "#F1EDFA" : warna, color: headTone }}>
          <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full" style={{ backgroundColor: isPg ? "#0F172A1A" : "#FFFFFF1A" }} />
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: isPg ? "#0F172A26" : "#FFFFFF26" }}>
            {isPg ? <ListChecks size={18} /> : <PenLine size={18} />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-extrabold">{tugas.judul}</h2>
          </div>
          {mulai && sisa !== null && !sudahKirim && (
            <span className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-extrabold tabular-nums ${kritis ? "animate-pulse" : ""}`}
              style={{ background: kritis ? "#DC2626" : "#3E03B3", color: "#FFFFFF" }}>
              <Timer size={14} /> {sisaWaktu(sisa)}
            </span>
          )}
          <button onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors hover:opacity-80"
            style={{ backgroundColor: isPg ? "#0F172A26" : "#FFFFFF26" }}>
            <X size={16} />
          </button>
        </div>

        {!mulai ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-6 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl text-white" style={{ background: "linear-gradient(135deg, #3E03B3, #7C3AED)" }}>
              {belumDibuka ? <Lock size={28} /> : <PlayCircle size={30} />}
            </span>
            <div>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">{tugas.judul}</p>
              <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">{tugas.mapel} · deadline {formatTglJam(tugas.deadline)}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {tugas.durasiMenit ? <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED]/10 px-3 py-1.5 text-xs font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"><Timer size={13} /> {tugas.durasiMenit} menit</span> : null}
              {tugas.acakSoal && <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED]/10 px-3 py-1.5 text-xs font-bold text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]"><Shuffle size={13} /> Soal diacak</span>}
            </div>
            {tugas.deskripsi && <p className="max-w-md rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-700 dark:text-slate-300">{tugas.deskripsi}</p>}
            {tugas.durasiMenit ? (
              <p className="max-w-sm text-xs font-semibold text-slate-500 dark:text-slate-400">Waktu berjalan sejak tombol Mulai ditekan dan tidak berhenti walau halaman ditutup. Jawaban dikirim otomatis saat waktu habis.</p>
            ) : null}
            {galatMulai && <p className="rounded-xl bg-[#F26A3D]/10 px-4 py-2 text-xs font-bold text-[#C2410C] dark:text-[#FDBA74]">{galatMulai}</p>}
            <button type="button" onClick={mulaiKuis} disabled={memulai || belumDibuka}
              className="flex items-center gap-2 rounded-2xl px-7 py-3 text-sm font-bold text-white shadow-lg disabled:opacity-50" style={{ background: "#3E03B3" }}>
              {memulai ? <Loader2 size={16} className="animate-spin" /> : <PlayCircle size={16} />}
              {belumDibuka ? `Dibuka ${formatTglJam(tugas.mulaiAt!)}` : "Mulai Kerjakan"}
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-5">
              <LampiranGuru tugas={tugas} />
              {tugas.deskripsi && (
                <p className="mb-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                  {tugas.deskripsi}
                </p>
              )}
              {soalList.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">Belum ada soal pada tugas ini.</p>
              ) : (
                <div className="space-y-4">
                  {soalList.map((s, idx) => (
                    <div key={s.id} className="rounded-xl border border-slate-100 p-4 dark:border-slate-700">
                      <p className="mb-3 whitespace-pre-line text-sm font-bold text-slate-800 dark:text-white">{idx + 1}. {s.pertanyaan}</p>
                      {isPg ? (
                        <div className="space-y-1.5">
                          {(["A", "B", "C", "D"] as const).map((huruf) => {
                            const teks = s[`pilihan${huruf}` as "pilihanA" | "pilihanB" | "pilihanC" | "pilihanD"];
                            if (!teks) return null;
                            const active = jawaban[s.id] === huruf;
                            return (
                              <button key={huruf} type="button"
                                style={app && active ? { borderColor: "#3E03B3", background: "#F1EDFA" } : undefined}
                                onClick={() => setJawaban((prev) => ({ ...prev, [s.id]: huruf }))}
                                className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition-all ${
                                  active ? "border-[#F26A3D] bg-[#FFFFFF] dark:bg-slate-700" : "border-slate-200 hover:border-[#FFFFFF] dark:border-slate-600"
                                }`}>
                                <span style={app && active ? { background: "#3E03B3", color: "#fff" } : undefined} className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                                  active ? "bg-[#3E03B3] text-[#000000] dark:text-[#C4B5FD]" : "bg-slate-100 text-slate-500 dark:bg-slate-700"
                                }`}>{huruf}</span>
                                <span className="text-slate-700 dark:text-slate-200">{teks}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <textarea rows={3} value={jawaban[s.id] ?? ""}
                          onChange={(e) => setJawaban((prev) => ({ ...prev, [s.id]: e.target.value }))}
                          placeholder="Tulis jawabanmu..."
                          className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-[#8F6DD3] dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col gap-3 border-t border-slate-100 p-5 dark:border-slate-700 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Catatan (opsional)
                  <span className="font-bold text-[#6D28D9] dark:text-[#C4B5FD]">{terjawab}/{soalList.length} terjawab</span>
                </label>
                <input value={catatan} onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Tambahkan keterangan jika diperlukan..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-[#8F6DD3] dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200" />
              </div>
              <button onClick={() => void submit()} disabled={saving || soalList.length === 0}
                className="flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-60"
                style={{ background: warna }}>
                {saving ? <><Loader2 size={14} className="animate-spin" /> Mengirim...</> : <><Send size={14} /> Kirim Jawaban</>}
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}

export function SubmitTugasModal({
  tugas, onClose, onSubmit,
}: {
  tugas: TugasItem | null;
  onClose: () => void;
  onSubmit: (fd: FormData) => Promise<void>;
}) {
  return (
    <AnimatePresence>
      {tugas && (
        tugas.tipe === "PRAKTIK" ? <SubmitPraktikModal tugas={tugas} onClose={onClose} onSubmit={onSubmit} />
        : tugas.tipe === "PILIHAN_GANDA" || tugas.tipe === "ESSAY" ? <SubmitSoalModal tugas={tugas} onClose={onClose} onSubmit={onSubmit} />
        : <SubmitFileModal tugas={tugas} onClose={onClose} onSubmit={onSubmit} />
      )}
    </AnimatePresence>
  );
}
