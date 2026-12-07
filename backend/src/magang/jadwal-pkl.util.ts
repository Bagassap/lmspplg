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
