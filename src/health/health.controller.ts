import { Controller, Get, Inject } from '@nestjs/common';
import {Pool} from "pg";
import {PG_POOL} from '../database/database.module';

@Controller('health')
export class HealthController {
  constructor(@Inject(PG_POOL) private readonly pgPool: Pool) {}

  @Get()
  async check() {
    await this.pgPool.query('SELECT 1');
    return { status: 'ok' };
  }
}