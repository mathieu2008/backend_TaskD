import { Body, Controller, Get, HttpCode, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CvService } from './cv.service';
import { UpsertCvDto } from './dto/upsert-cv.dto';

@ApiTags('cv')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users/me/cv')
export class CvController {
  constructor(private readonly cvService: CvService) {}

  @Put()
  @HttpCode(200)
  replace(@Body() dto: UpsertCvDto, @Req() req: { user: { sub: string } }) {
    return this.cvService.replace(req.user.sub, dto);
  }

  @Get()
  get(@Req() req: { user: { sub: string } }) {
    return this.cvService.get(req.user.sub);
  }
}