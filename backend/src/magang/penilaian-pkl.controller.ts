import { Body, Controller, Get, Param, Put, Request, Res, UseGuards } from '@nestjs/common';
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
}
