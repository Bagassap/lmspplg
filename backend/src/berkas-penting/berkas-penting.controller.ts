import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Request, Res, UseGuards, UseInterceptors, UploadedFiles, BadRequestException } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';
import type { Response } from 'express';
import { BerkasPentingService, DIR_BERKAS_PENTING } from './berkas-penting.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../../generated/prisma/client';

const EKSTENSI = [
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.ppt', '.pptx', '.txt', '.odt', '.ods', '.odp', '.rtf',
  '.zip', '.rar', '.7z',
  '.jpg', '.jpeg', '.png', '.webp', '.gif',
  '.psd', '.ai', '.cdr', '.fig', '.xd', '.sketch', '.eps',
  '.mp4', '.mp3', '.wav',
];

const storage = diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(DIR_BERKAS_PENTING, { recursive: true });
    cb(null, DIR_BERKAS_PENTING);
  },
  filename: (_req, file, cb) => {
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(file.originalname).toLowerCase()}`);
  },
});

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('berkas-penting')
export class BerkasPentingController {
  constructor(private readonly service: BerkasPentingService) {}

  @Roles(Role.ADMIN, Role.GURU, Role.SISWA)
  @Get()
  daftar(@Query('folderId') folderId?: string, @Query('q') q?: string) {
    return this.service.daftar(folderId || undefined, q);
  }

  @Roles(Role.ADMIN, Role.GURU, Role.SISWA)
  @Get('ringkasan')
  ringkasan() {
    return this.service.ringkasan();
  }

  @Roles(Role.ADMIN)
  @Post('folder')
  buatFolder(@Body('nama') nama: string, @Body('parentId') parentId?: string) {
    return this.service.buatFolder(nama, parentId);
  }

  @Roles(Role.ADMIN)
  @Patch('folder/:id')
  ubahFolder(@Param('id') id: string, @Body('nama') nama: string) {
    return this.service.ubahFolder(id, nama);
  }

  @Roles(Role.ADMIN)
  @Delete('folder/:id')
  hapusFolder(@Param('id') id: string) {
    return this.service.hapusFolder(id);
  }

  @Roles(Role.ADMIN)
  @Post()
  @UseInterceptors(FilesInterceptor('berkas', 20, {
    storage,
    limits: { fileSize: 100 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase();
      if (!EKSTENSI.includes(ext)) cb(new BadRequestException(`Tipe berkas tidak didukung: ${ext || file.mimetype}`), false);
      else cb(null, true);
    },
  }))
  unggah(@UploadedFiles() files: Express.Multer.File[], @Body('folderId') folderId: string, @Request() req: any) {
    return this.service.unggah(files, folderId, req.user.id);
  }

  @Roles(Role.ADMIN, Role.GURU, Role.SISWA)
  @Get(':id/unduh')
  async unduh(@Param('id') id: string, @Res() res: Response) {
    const b = await this.service.ambilUntukUnduh(id);
    const ascii = b.nama.replace(/[^\x20-\x7E]+/g, '_').replace(/"/g, '');
    res.set({
      'Content-Type': b.mime || 'application/octet-stream',
      'Content-Length': String(fs.statSync(b.lokasi).size),
      'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(b.nama)}`,
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(b.lokasi).pipe(res);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  ubah(@Param('id') id: string, @Body('nama') nama: string) {
    return this.service.ubahBerkas(id, nama);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  hapus(@Param('id') id: string) {
    return this.service.hapusBerkas(id);
  }
}
