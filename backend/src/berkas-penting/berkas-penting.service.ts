import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { extname, join } from 'path';
import * as fs from 'fs';
import { PrismaService } from '../prisma/prisma.service';

export const DIR_BERKAS_PENTING = join(process.cwd(), 'storage', 'berkas-penting');

const pilihBerkas = {
  id: true,
  nama: true,
  fileName: true,
  mime: true,
  ukuran: true,
  unduhan: true,
  createdAt: true,
  folder: { select: { id: true, nama: true } },
  uploader: { select: { nama: true } },
} as const;

function bersihNama(v: unknown, label: string) {
  const nama = typeof v === 'string' ? v.trim().replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ') : '';
  if (!nama) throw new BadRequestException(`${label} wajib diisi`);
  if (nama.length > 150) throw new BadRequestException(`${label} maksimal 150 karakter`);
  return nama;
}

@Injectable()
export class BerkasPentingService {
  constructor(private readonly prisma: PrismaService) {}

  private async pastikanFolder(id?: string | null) {
    if (!id) return null;
    const f = await this.prisma.folderBerkas.findUnique({ where: { id }, select: { id: true, nama: true, parentId: true } });
    if (!f) throw new NotFoundException('Folder tidak ditemukan');
    return f;
  }

  private async jejak(id: string) {
    const hasil: { id: string; nama: string }[] = [];
    let cur: string | null = id;
    let batas = 0;
    while (cur && batas++ < 30) {
      const f: { id: string; nama: string; parentId: string | null } | null = await this.prisma.folderBerkas.findUnique({ where: { id: cur }, select: { id: true, nama: true, parentId: true } });
      if (!f) break;
      hasil.unshift({ id: f.id, nama: f.nama });
      cur = f.parentId;
    }
    return hasil;
  }

  private async keturunan(id: string) {
    const semua = [id];
    let lapis = [id];
    while (lapis.length) {
      const anak = await this.prisma.folderBerkas.findMany({ where: { parentId: { in: lapis } }, select: { id: true } });
      lapis = anak.map((a) => a.id);
      semua.push(...lapis);
    }
    return semua;
  }

  private bentuk<T extends { nama: string; fileName: string }>(b: T) {
    return { ...b, ext: extname(b.fileName).replace('.', '').toLowerCase() };
  }

  async daftar(folderId?: string, q?: string) {
    const cari = q?.trim();
    if (cari) {
      const [folders, berkas] = await Promise.all([
        this.prisma.folderBerkas.findMany({
          where: { nama: { contains: cari, mode: 'insensitive' } },
          orderBy: { nama: 'asc' },
          include: { _count: { select: { berkas: true, anak: true } } },
        }),
        this.prisma.berkasPenting.findMany({
          where: { nama: { contains: cari, mode: 'insensitive' } },
          orderBy: { createdAt: 'desc' },
          select: pilihBerkas,
          take: 200,
        }),
      ]);
      return {
        folder: null,
        jejak: [],
        folders: folders.map((f) => ({ id: f.id, nama: f.nama, jumlahBerkas: f._count.berkas, jumlahFolder: f._count.anak, updatedAt: f.updatedAt })),
        berkas: berkas.map((b) => this.bentuk(b)),
      };
    }
    const folder = await this.pastikanFolder(folderId);
    const [folders, berkas, jejak] = await Promise.all([
      this.prisma.folderBerkas.findMany({
        where: { parentId: folder?.id ?? null },
        orderBy: { nama: 'asc' },
        include: { _count: { select: { berkas: true, anak: true } } },
      }),
      this.prisma.berkasPenting.findMany({
        where: { folderId: folder?.id ?? null },
        orderBy: { createdAt: 'desc' },
        select: pilihBerkas,
      }),
      folder ? this.jejak(folder.id) : Promise.resolve([]),
    ]);
    return {
      folder: folder ? { id: folder.id, nama: folder.nama, parentId: folder.parentId } : null,
      jejak,
      folders: folders.map((f) => ({ id: f.id, nama: f.nama, jumlahBerkas: f._count.berkas, jumlahFolder: f._count.anak, updatedAt: f.updatedAt })),
      berkas: berkas.map((b) => this.bentuk(b)),
    };
  }

  async ringkasan() {
    const [agg, folders, terbaru] = await Promise.all([
      this.prisma.berkasPenting.aggregate({ _count: { _all: true }, _sum: { ukuran: true } }),
      this.prisma.folderBerkas.findMany({
        where: { parentId: null },
        orderBy: { nama: 'asc' },
        take: 6,
        include: { _count: { select: { berkas: true, anak: true } } },
      }),
      this.prisma.berkasPenting.findMany({ orderBy: { createdAt: 'desc' }, take: 5, select: pilihBerkas }),
    ]);
    return {
      totalBerkas: agg._count._all,
      totalUkuran: agg._sum.ukuran ?? 0,
      folders: folders.map((f) => ({ id: f.id, nama: f.nama, jumlahBerkas: f._count.berkas, jumlahFolder: f._count.anak, updatedAt: f.updatedAt })),
      terbaru: terbaru.map((b) => this.bentuk(b)),
    };
  }

  async buatFolder(nama: unknown, parentId?: string | null) {
    const parent = await this.pastikanFolder(parentId || null);
    return this.prisma.folderBerkas.create({ data: { nama: bersihNama(nama, 'Nama folder'), parentId: parent?.id ?? null } });
  }

  async ubahFolder(id: string, nama: unknown) {
    await this.pastikanFolder(id);
    return this.prisma.folderBerkas.update({ where: { id }, data: { nama: bersihNama(nama, 'Nama folder') } });
  }

  async hapusFolder(id: string) {
    await this.pastikanFolder(id);
    const ids = await this.keturunan(id);
    const berkas = await this.prisma.berkasPenting.findMany({ where: { folderId: { in: ids } }, select: { path: true } });
    await this.prisma.folderBerkas.delete({ where: { id } });
    await Promise.all(berkas.map((b) => fs.promises.unlink(join(DIR_BERKAS_PENTING, b.path)).catch(() => undefined)));
    return { ok: true, terhapus: berkas.length };
  }

  async unggah(files: Express.Multer.File[], folderId: string | undefined, uploaderId: string) {
    try {
      if (!files?.length) throw new BadRequestException('Pilih minimal satu berkas');
      const folder = await this.pastikanFolder(folderId || null);
      const dibuat = await this.prisma.$transaction(files.map((f) => {
        const asli = Buffer.from(f.originalname, 'latin1').toString('utf8');
        return this.prisma.berkasPenting.create({
          data: {
            nama: asli.slice(0, 150),
            fileName: asli,
            path: f.filename,
            mime: f.mimetype || 'application/octet-stream',
            ukuran: f.size,
            folderId: folder?.id ?? null,
            uploaderId,
          },
          select: pilihBerkas,
        });
      }));
      return dibuat.map((b) => this.bentuk(b));
    } catch (e) {
      await Promise.all((files ?? []).map((f) => fs.promises.unlink(f.path).catch(() => undefined)));
      throw e;
    }
  }

  async ubahBerkas(id: string, nama: unknown) {
    const b = await this.prisma.berkasPenting.findUnique({ where: { id }, select: { id: true } });
    if (!b) throw new NotFoundException('Berkas tidak ditemukan');
    const hasil = await this.prisma.berkasPenting.update({ where: { id }, data: { nama: bersihNama(nama, 'Nama berkas') }, select: pilihBerkas });
    return this.bentuk(hasil);
  }

  async hapusBerkas(id: string) {
    const b = await this.prisma.berkasPenting.findUnique({ where: { id }, select: { path: true } });
    if (!b) throw new NotFoundException('Berkas tidak ditemukan');
    await this.prisma.berkasPenting.delete({ where: { id } });
    await fs.promises.unlink(join(DIR_BERKAS_PENTING, b.path)).catch(() => undefined);
    return { ok: true };
  }

  async ambilUntukUnduh(id: string) {
    const b = await this.prisma.berkasPenting.findUnique({ where: { id }, select: { nama: true, fileName: true, path: true, mime: true, ukuran: true } });
    if (!b) throw new NotFoundException('Berkas tidak ditemukan');
    const lokasi = join(DIR_BERKAS_PENTING, b.path);
    if (!fs.existsSync(lokasi)) throw new NotFoundException('Berkas tidak ditemukan di server');
    await this.prisma.berkasPenting.update({ where: { id }, data: { unduhan: { increment: 1 } } });
    const ext = extname(b.fileName);
    const nama = ext && !b.nama.toLowerCase().endsWith(ext.toLowerCase()) ? `${b.nama}${ext}` : b.nama;
    return { lokasi, nama, mime: b.mime, ukuran: b.ukuran };
  }
}
