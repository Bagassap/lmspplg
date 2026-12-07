import { jakartaParts } from '../common/utils/jakarta-date.util';

export type ModeJadwalPkl = 'NORMAL' | 'KHUSUS' | 'BEBAS';

export const JADWAL_PKL_NORMAL = { hadirMulai: 7 * 60, hadirSelesai: 10 * 60, pulangMulai: 15 * 60, pulangSelesai: 17 * 60 };

type SumberJadwal = {
  jadwalMode?: string | null;
  hadirMulai?: number | null;
  hadirSelesai?: number | null;
  pulangMulai?: number | null;
  pulangSelesai?: number | null;
  catatanJadwal?: string | null;
};

export type JadwalPkl = {
  mode: ModeJadwalPkl;
  hadirMulai: number;
  hadirSelesai: number;
  pulangMulai: number;
  pulangSelesai: number;
  lintasHari: boolean;
  catatan: string | null;
};

export function jadwalPenempatan(p: SumberJadwal): JadwalPkl {
  const mode: ModeJadwalPkl = p.jadwalMode === 'KHUSUS' || p.jadwalMode === 'BEBAS' ? p.jadwalMode : 'NORMAL';
  const khusus = mode === 'KHUSUS'
    && p.hadirMulai != null && p.hadirSelesai != null && p.pulangMulai != null && p.pulangSelesai != null;
  const j = khusus
    ? { hadirMulai: p.hadirMulai!, hadirSelesai: p.hadirSelesai!, pulangMulai: p.pulangMulai!, pulangSelesai: p.pulangSelesai! }
    : JADWAL_PKL_NORMAL;
  return {
    mode: mode === 'KHUSUS' && !khusus ? 'NORMAL' : mode,
    ...j,
    lintasHari: khusus && j.pulangMulai < j.hadirMulai,
    catatan: p.catatanJadwal ?? null,
  };
}

export function labelMenit(menit: number): string {
  return `${String(Math.floor(menit / 60)).padStart(2, '0')}.${String(menit % 60).padStart(2, '0')}`;
}

function kemarin(tanggal: string): string {
  const [y, m, d] = tanggal.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d - 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

export function statusJendelaPkl(j: JadwalPkl, at: Date = new Date()) {
  const { hour, minute, date } = jakartaParts(at);
  const sekarang = hour * 60 + minute;
  const bebas = j.mode === 'BEBAS';
  const hadirBuka = bebas || (sekarang >= j.hadirMulai && sekarang < j.hadirSelesai);
  const pulangBuka = bebas || (sekarang >= j.pulangMulai && sekarang < j.pulangSelesai);
  const tanggalAktif = j.lintasHari && sekarang < j.pulangSelesai ? kemarin(date) : date;
  return { hadirBuka, pulangBuka, tanggalAktif, sekarang };
}

export function ringkasJadwal(j: JadwalPkl) {
  return {
    mode: j.mode,
    hadirMulai: j.hadirMulai,
    hadirSelesai: j.hadirSelesai,
    pulangMulai: j.pulangMulai,
    pulangSelesai: j.pulangSelesai,
    lintasHari: j.lintasHari,
    catatan: j.catatan,
    labelHadir: j.mode === 'BEBAS' ? 'Bebas' : `${labelMenit(j.hadirMulai)}–${labelMenit(j.hadirSelesai)} WIB`,
    labelPulang: j.mode === 'BEBAS' ? 'Bebas' : `${labelMenit(j.pulangMulai)}–${labelMenit(j.pulangSelesai)} WIB${j.lintasHari ? ' (hari berikutnya)' : ''}`,
  };
}

export function jendelaDokumentasi(j: JadwalPkl) {
  if (j.mode === 'BEBAS') return { bebas: true, mulai: 0, selesai: 1440 };
  if (j.mode === 'KHUSUS') {
    const durasi = (j.pulangMulai - j.hadirMulai + 1440) % 1440;
    const tengah = (j.hadirMulai + Math.round(durasi / 2)) % 1440;
    return { bebas: false, mulai: (tengah - 60 + 1440) % 1440, selesai: (tengah + 60) % 1440 };
  }
  return { bebas: false, mulai: 11 * 60, selesai: 13 * 60 };
}

export function statusDokumentasi(j: JadwalPkl, at: Date = new Date()) {
  const { hour, minute, date } = jakartaParts(at);
  const sekarang = hour * 60 + minute;
  const w = jendelaDokumentasi(j);
  const buka = w.bebas || (w.mulai < w.selesai ? sekarang >= w.mulai && sekarang < w.selesai : sekarang >= w.mulai || sekarang < w.selesai);
  const tanggal = j.lintasHari && sekarang < j.hadirMulai ? kemarin(date) : date;
  return {
    buka,
    tanggal,
    label: w.bebas ? 'Bebas' : `${labelMenit(w.mulai)}–${labelMenit(w.selesai)} WIB`,
    mulai: w.mulai,
    selesai: w.selesai,
    bebas: w.bebas,
  };
}
