import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../../generated/prisma/client';

type Actor = { id: string; role: string };
type StatusNilai = 'BELUM' | 'TERKIRIM' | 'DITERIMA' | 'REVISI';

const POLA_TGL = /^\d{4}-\d{2}-\d{2}$/;
const urut = (a: string, b: string) => a.localeCompare(b, 'id', { sensitivity: 'base', numeric: true });

function rentang(dari?: string, sampai?: string): Prisma.DateTimeFilter | undefined {
  if (!dari && !sampai) return undefined;
  if ((dari && !POLA_TGL.test(dari)) || (sampai && !POLA_TGL.test(sampai))) throw new BadRequestException('Format tanggal tidak valid');
  return {
    ...(dari ? { gte: new Date(`${dari}T00:00:00+07:00`) } : {}),
    ...(sampai ? { lt: new Date(new Date(`${sampai}T00:00:00+07:00`).getTime() + 86400000) } : {}),
  };
}

export function rataRata(nilai: (number | null)[], kosongNol: boolean) {
  const isi = kosongNol ? nilai.map((n) => n ?? 0) : nilai.filter((n): n is number => n !== null);
  return isi.length ? Math.round((isi.reduce((a, b) => a + b, 0) / isi.length) * 100) / 100 : null;
}

@Injectable()
export class NilaiService {
  constructor(private readonly prisma: PrismaService) {}

  private async mapelGuru(userId: string) {
    const guru = await this.prisma.guru.findUnique({ where: { userId }, select: { mapelDiampu: { select: { nama: true } } } });
    return (guru?.mapelDiampu ?? []).map((m) => m.nama);
  }

  async opsi(actor: Actor) {
    const kelas = await this.prisma.kelas.findMany({ select: { id: true, nama: true } });
    let mapel: string[];
    if (actor.role === 'GURU') {
      const [ampu, buatan] = await Promise.all([
        this.mapelGuru(actor.id),
        this.prisma.tugas.findMany({ where: { createdById: actor.id }, select: { mapel: true }, distinct: ['mapel'] }),
      ]);
      mapel = [...new Set([...ampu, ...buatan.map((t) => t.mapel)])];
    } else {
      const [dariTugas, dariGuru] = await Promise.all([
        this.prisma.tugas.findMany({ select: { mapel: true }, distinct: ['mapel'] }),
        this.prisma.guruMapel.findMany({ select: { nama: true }, distinct: ['nama'] }),
      ]);
      mapel = [...new Set([...dariTugas.map((t) => t.mapel), ...dariGuru.map((g) => g.nama)])];
    }
    return { kelas: kelas.sort((a, b) => urut(a.nama, b.nama)), mapel: mapel.sort(urut) };
  }

  private async cekMapel(actor: Actor, mapel: string) {
    if (actor.role !== 'GURU') return;
    const ampu = await this.mapelGuru(actor.id);
    if (ampu.includes(mapel)) return;
    const buatan = await this.prisma.tugas.count({ where: { createdById: actor.id, mapel } });
    if (!buatan) throw new ForbiddenException('Anda tidak mengampu mata pelajaran ini');
  }

  async buku(actor: Actor, kelasId?: string, mapel?: string, dari?: string, sampai?: string) {
    if (!kelasId || !mapel) throw new BadRequestException('Pilih kelas dan mata pelajaran');
    await this.cekMapel(actor, mapel);
    const kelas = await this.prisma.kelas.findUnique({ where: { id: kelasId }, select: { id: true, nama: true } });
    if (!kelas) throw new BadRequestException('Kelas tidak ditemukan');
    const deadline = rentang(dari, sampai);
    const [tugas, siswa] = await Promise.all([
      this.prisma.tugas.findMany({
        where: { mapel, OR: [{ kelasList: { some: { id: kelasId } } }, { kelasList: { none: {} } }], ...(deadline ? { deadline } : {}) },
        select: { id: true, judul: true, tipe: true, deadline: true },
        orderBy: { deadline: 'asc' },
      }),
      this.prisma.siswa.findMany({
        where: { kelasId, status: 'AKTIF' },
        select: { id: true, nis: true, nama: true, user: { select: { nama: true, fotoProfil: true } } },
      }),
    ]);
    const submisi = tugas.length && siswa.length
      ? await this.prisma.tugasSubmisi.findMany({
          where: { tugasId: { in: tugas.map((t) => t.id) }, siswaId: { in: siswa.map((s) => s.id) } },
          select: { tugasId: true, siswaId: true, nilai: true, status: true },
        })
      : [];
    const peta = new Map(submisi.map((s) => [`${s.siswaId}|${s.tugasId}`, s]));
    return {
      kelas,
      mapel,
      tugas,
      siswa: siswa
        .map((s) => {
          const nilai: Record<string, number | null> = {};
          const status: Record<string, StatusNilai> = {};
          for (const t of tugas) {
            const x = peta.get(`${s.id}|${t.id}`);
            nilai[t.id] = x?.nilai ?? null;
            status[t.id] = x ? x.status : 'BELUM';
          }
          return { siswaId: s.id, nis: s.nis, nama: s.user?.nama ?? s.nama ?? '-', fotoProfil: s.user?.fotoProfil ?? null, nilai, status };
        })
        .sort((a, b) => urut(a.nama, b.nama)),
    };
  }

  async excel(actor: Actor, kelasId?: string, mapel?: string, dari?: string, sampai?: string, kosongNol = false) {
    const d = await this.buku(actor, kelasId, mapel, dari, sampai);
    const sekarang = Date.now();
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Buku Nilai', { views: [{ state: 'frozen', xSplit: 3, ySplit: 4 }] });
    const kolomAkhir = 3 + d.tugas.length + 1;
    ws.mergeCells(1, 1, 1, kolomAkhir);
    ws.getCell(1, 1).value = `BUKU NILAI ${d.mapel.toUpperCase()}`;
    ws.getCell(1, 1).font = { bold: true, size: 14 };
    ws.mergeCells(2, 1, 2, kolomAkhir);
    ws.getCell(2, 1).value = `Kelas ${d.kelas.nama}${dari || sampai ? ` · ${dari ?? '...'} s/d ${sampai ?? '...'}` : ''}${kosongNol ? ' · tugas lewat tenggat yang tidak dikumpulkan dihitung 0' : ''}`;
    ws.getCell(2, 1).font = { color: { argb: 'FF64748B' } };
    const header = ws.getRow(4);
    header.values = ['No', 'NIS', 'Nama', ...d.tugas.map((t) => t.judul), 'Rata-rata'];
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    header.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    header.height = 42;
    for (let c = 1; c <= kolomAkhir; c++) header.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3E03B3' } };
    ws.getColumn(1).width = 5;
    ws.getColumn(2).width = 14;
    ws.getColumn(3).width = 32;
    d.tugas.forEach((_, i) => { ws.getColumn(4 + i).width = 14; });
    ws.getColumn(kolomAkhir).width = 12;
    d.siswa.forEach((s, i) => {
      const nilai = d.tugas.map((t) => s.nilai[t.id] ?? (kosongNol && t.deadline.getTime() < sekarang ? 0 : null));
      const row = ws.addRow([i + 1, s.nis, s.nama, ...nilai.map((n) => n ?? '-'), rataRata(nilai, false) ?? '-']);
      row.alignment = { vertical: 'middle' };
      for (let c = 4; c <= kolomAkhir; c++) row.getCell(c).alignment = { horizontal: 'center' };
      row.getCell(kolomAkhir).font = { bold: true };
      if (i % 2) for (let c = 1; c <= kolomAkhir; c++) row.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F3FF' } };
    });
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  async saya(userId: string) {
    const s = await this.prisma.siswa.findUnique({ where: { userId }, select: { id: true, kelasId: true } });
    if (!s) throw new ForbiddenException('Profil siswa tidak ditemukan');
    const tugas = await this.prisma.tugas.findMany({
      where: { OR: [{ kelasList: { some: { id: s.kelasId } } }, { kelasList: { none: {} } }] },
      select: { id: true, judul: true, tipe: true, mapel: true, deadline: true, submisi: { where: { siswaId: s.id }, select: { nilai: true, status: true } } },
      orderBy: { deadline: 'asc' },
    });
    const peta = new Map<string, { id: string; judul: string; tipe: string; deadline: Date; nilai: number | null; status: StatusNilai }[]>();
    for (const t of tugas) {
      const x = t.submisi[0];
      const daftar = peta.get(t.mapel) ?? [];
      daftar.push({ id: t.id, judul: t.judul, tipe: t.tipe, deadline: t.deadline, nilai: x?.nilai ?? null, status: x ? x.status : 'BELUM' });
      peta.set(t.mapel, daftar);
    }
    return [...peta.entries()]
      .map(([mapel, daftar]) => ({ mapel, rataRata: rataRata(daftar.map((d) => d.nilai), false), dinilai: daftar.filter((d) => d.nilai !== null).length, tugas: daftar }))
      .sort((a, b) => urut(a.mapel, b.mapel));
  }
}
