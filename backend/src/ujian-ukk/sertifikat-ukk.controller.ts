import { Body, Controller, Get, Param, Post, Put, Query, Request, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../../generated/prisma/client';
import { SertifikatUkkService } from './sertifikat-ukk.service';
import { SertifikatUkkPdfService, type SertifikatPdfData } from './sertifikat-ukk-pdf.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ujian-ukk/sertifikat')
export class SertifikatUkkController {
  constructor(
    private readonly service: SertifikatUkkService,
    private readonly pdf: SertifikatUkkPdfService,
  ) {}

  private async kirim(res: Response, data: SertifikatPdfData, unduh?: string) {
    const buffer = await this.pdf.build(data);
    const nama = data.nama.replace(/[^a-zA-Z0-9]+/g, '_');
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${unduh === '1' ? 'attachment' : 'inline'}; filename="Sertifikat_UKK_${nama}.pdf"`,
      'Content-Length': buffer.length,
      'Cache-Control': 'no-store',
    });
    res.send(buffer);
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Get()
  daftar() {
    return this.service.daftar();
  }

  @Roles(Role.SISWA)
  @Get('saya')
  infoSaya(@Request() req: any) {
    return this.service.infoSaya(req.user.id);
  }

  @Roles(Role.SISWA)
  @Get('saya/pdf')
  async pdfSaya(@Request() req: any, @Query('unduh') unduh: string | undefined, @Res() res: Response) {
    await this.kirim(res, await this.service.dataPdfSaya(req.user.id), unduh);
  }

  @Roles(Role.ADMIN)
  @Post('nomor-otomatis')
  nomorOtomatis(@Body('format') format: string, @Body('mulai') mulai: unknown, @Body('timpa') timpa: boolean) {
    return this.service.nomorOtomatis(format, mulai, !!timpa);
  }

  @Roles(Role.ADMIN)
  @Put(':siswaId')
  simpanNomor(@Param('siswaId') siswaId: string, @Body('nomor') nomor: string) {
    return this.service.simpanNomor(siswaId, nomor);
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Get(':siswaId/pdf')
  async pdfSiswa(@Param('siswaId') siswaId: string, @Query('unduh') unduh: string | undefined, @Res() res: Response) {
    await this.kirim(res, await this.service.dataPdf(siswaId), unduh);
  }
}
