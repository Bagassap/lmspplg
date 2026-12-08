import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TipeUKK } from '../../generated/prisma/client';
import type { SertifikatPdfData } from './sertifikat-ukk-pdf.service';

type NilaiEksternal = { skor: Record<string, number>; rataRata: number; tahapan: string };

@Injectable()
export class SertifikatUkkService {
  constructor(private readonly prisma: PrismaService) {}

  private async nilaiEksternal(siswaIds: string[]) {
    const rows = await this.prisma.submisiProjectUKK.findMany({
      where: {
        siswaId: { in: siswaIds },
        status: { not: 'REVISI' },
        tahapan: { tipe: TipeUKK.EKSTERNAL },
        penilaian: { isNot: null },
      },
      orderBy: { submittedAt: 'desc' },
      include: { tahapan: { select: { judul: true } }, penilaian: true },
    });
    const hasil = new Map<string, NilaiEksternal>();
    for (const r of rows) {
      const p = r.penilaian;
      if (!p || p.rataRata === null || (p.pesanRevisi && !p.revisiSelesai)) continue;
      if (hasil.has(r.siswaId)) continue;
      hasil.set(r.siswaId, { skor: p.skor as Record<string, number>, rataRata: p.rataRata, tahapan: r.tahapan?.judul ?? 'UKK Eksternal' });
    }
    return hasil;
  }

  private async siswaXII() {
    return this.prisma.siswa.findMany({
      where: { kelas: { nama: { startsWith: 'XII', mode: 'insensitive' } } },
      include: { kelas: { select: { nama: true } }, user: { select: { nama: true } }, sertifikatUkk: true },
    });
  }

  private urut<T extends { kelas: string; nama: string }>(list: T[]) {
    return list.sort((a, b) =>
      a.kelas.localeCompare(b.kelas, 'id', { numeric: true, sensitivity: 'base' }) ||
      a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }));
  }

  async daftar() {
    const siswa = await this.siswaXII();
    const nilai = await this.nilaiEksternal(siswa.map((s) => s.id));
    return this.urut(siswa.map((s) => {
      const n = nilai.get(s.id);
      return {
        siswaId: s.id,
        nama: s.user?.nama ?? s.nama ?? '-',
        nis: s.nis,
        kelas: s.kelas?.nama ?? '-',
        nomor: s.sertifikatUkk?.nomor ?? null,
        rataRata: n?.rataRata ?? null,
        tahapan: n?.tahapan ?? null,
      };
    }));
  }

  async simpanNomor(siswaId: string, nomorMasuk: string | undefined) {
    const siswa = await this.prisma.siswa.findUnique({ where: { id: siswaId }, select: { id: true } });
    if (!siswa) throw new NotFoundException('Siswa tidak ditemukan');
    const nomor = (nomorMasuk ?? '').trim();
    if (nomor.length > 120) throw new BadRequestException('Nomor sertifikat terlalu panjang');
    if (!nomor) {
      await this.prisma.sertifikatUKK.deleteMany({ where: { siswaId } });
      return { siswaId, nomor: null };
    }
    const hasil = await this.prisma.sertifikatUKK.upsert({
      where: { siswaId },
      create: { siswaId, nomor },
      update: { nomor },
    });
    return { siswaId, nomor: hasil.nomor };
  }

  async nomorOtomatis(formatMasuk: string | undefined, mulaiMasuk: unknown, timpa: boolean) {
    const format = (formatMasuk ?? '').trim();
    if (!format.includes('{no}')) throw new BadRequestException('Format nomor harus memuat {no}');
    const mulai = Number(mulaiMasuk);
    if (!Number.isInteger(mulai) || mulai < 0) throw new BadRequestException('Nomor awal harus bilangan bulat');
    const daftar = (await this.daftar()).filter((d) => d.rataRata !== null && (timpa || !d.nomor));
    let no = mulai;
    await this.prisma.$transaction(daftar.map((d) => {
      const nomor = format.replace(/\{no\}/g, String(no++));
      return this.prisma.sertifikatUKK.upsert({ where: { siswaId: d.siswaId }, create: { siswaId: d.siswaId, nomor }, update: { nomor } });
    }));
    return { diisi: daftar.length };
  }

  async dataPdf(siswaId: string): Promise<SertifikatPdfData> {
    const s = await this.prisma.siswa.findUnique({
      where: { id: siswaId },
      include: { kelas: { select: { nama: true } }, user: { select: { nama: true } }, sertifikatUkk: true },
    });
    if (!s) throw new NotFoundException('Siswa tidak ditemukan');
    const n = (await this.nilaiEksternal([s.id])).get(s.id);
    if (!n) throw new BadRequestException('Siswa belum memiliki nilai UKK eksternal');
    if (!s.sertifikatUkk?.nomor) throw new BadRequestException('Nomor sertifikat belum diisi admin');
    return { nama: s.user?.nama ?? s.nama ?? 'Siswa', kelas: s.kelas?.nama ?? '-', nomor: s.sertifikatUkk.nomor, skor: n.skor, rataRata: n.rataRata };
  }

  private async siswaDariUser(userId: string) {
    const s = await this.prisma.siswa.findUnique({ where: { userId }, select: { id: true } });
    if (!s) throw new ForbiddenException('Profil siswa tidak ditemukan');
    return s.id;
  }

  async infoSaya(userId: string) {
    const siswaId = await this.siswaDariUser(userId);
    const [n, sert] = await Promise.all([
      this.nilaiEksternal([siswaId]).then((m) => m.get(siswaId)),
      this.prisma.sertifikatUKK.findUnique({ where: { siswaId } }),
    ]);
    return { adaNilai: !!n, rataRata: n?.rataRata ?? null, nomor: sert?.nomor ?? null, siap: !!n && !!sert?.nomor };
  }

  async dataPdfSaya(userId: string) {
    return this.dataPdf(await this.siswaDariUser(userId));
  }
}
