import { Controller, Get, Query, Request, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../../generated/prisma/client';
import { NilaiService } from './nilai.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('nilai')
export class NilaiController {
  constructor(private readonly service: NilaiService) {}

  @Roles(Role.ADMIN, Role.GURU)
  @Get('opsi')
  opsi(@Request() req: any) {
    return this.service.opsi(req.user);
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Get('buku')
  buku(@Request() req: any, @Query('kelasId') kelasId?: string, @Query('mapel') mapel?: string, @Query('dari') dari?: string, @Query('sampai') sampai?: string) {
    return this.service.buku(req.user, kelasId, mapel, dari || undefined, sampai || undefined);
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Get('buku/excel')
  async excel(@Request() req: any, @Res() res: Response, @Query('kelasId') kelasId?: string, @Query('mapel') mapel?: string,
    @Query('dari') dari?: string, @Query('sampai') sampai?: string, @Query('kosongNol') kosongNol?: string) {
    const buf = await this.service.excel(req.user, kelasId, mapel, dari || undefined, sampai || undefined, kosongNol === '1');
    const nama = `Buku_Nilai_${mapel ?? ''}`.replace(/[^a-zA-Z0-9]+/g, '_');
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${nama}.xlsx"`,
      'Content-Length': buf.length,
      'Cache-Control': 'no-store',
    });
    res.send(buf);
  }

  @Roles(Role.SISWA)
  @Get('saya')
  saya(@Request() req: any) {
    return this.service.saya(req.user.id);
  }
}
