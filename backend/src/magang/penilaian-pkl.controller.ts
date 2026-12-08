import { Body, Controller, Delete, Get, Param, Post, Put, Request, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../../generated/prisma/client';
import { todayJakarta } from '../common/utils/jakarta-date.util';
import { PenilaianPklService } from './penilaian-pkl.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('magang/penilaian')
export class PenilaianPklController {
  constructor(private readonly service: PenilaianPklService) {}

  @Roles(Role.ADMIN, Role.GURU)
  @Get('aspek')
  aspek() {
    return this.service.aspek();
  }

  @Roles(Role.ADMIN)
  @Put('aspek')
  simpanAspek(@Body('aspek') aspek: unknown) {
    return this.service.simpanAspek(aspek);
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Get('export-excel')
  async exportExcel(@Request() req: any, @Res() res: Response) {
    const buffer = await this.service.excel({ id: req.user.id, role: req.user.role });
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="Penilaian_PKL_${todayJakarta()}.xlsx"`,
      'Content-Length': buffer.length,
    });
    res.send(buffer);
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Get('instansi')
  daftarInstansi(@Request() req: any) {
    return this.service.daftarInstansi({ id: req.user.id, role: req.user.role });
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Get('instansi/:id')
  detail(@Request() req: any, @Param('id') id: string) {
    return this.service.detailInstansi({ id: req.user.id, role: req.user.role }, id);
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Put('instansi/:id')
  simpan(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    return this.service.simpan({ id: req.user.id, role: req.user.role }, id, body);
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Post('instansi/:id/link')
  buatLink(@Request() req: any, @Param('id') id: string, @Body('baru') baru: boolean) {
    return this.service.buatLink({ id: req.user.id, role: req.user.role }, id, !!baru);
  }

  @Roles(Role.ADMIN, Role.GURU)
  @Delete('instansi/:id/link')
  hapusLink(@Request() req: any, @Param('id') id: string) {
    return this.service.hapusLink({ id: req.user.id, role: req.user.role }, id);
  }
}

@Controller('publik/penilaian-pkl')
export class PenilaianPklPublikController {
  constructor(private readonly service: PenilaianPklService) {}

  @Get(':token')
  lihat(@Param('token') token: string) {
    return this.service.publik(token);
  }

  @Put(':token')
  simpan(@Param('token') token: string, @Body() body: any) {
    return this.service.simpanPublik(token, body);
  }
}
