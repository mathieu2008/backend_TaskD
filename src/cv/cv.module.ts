import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { AuthModule } from '../auth/auth.module';
import type { Env } from '../config/env';
import { CvController } from './cv.controller';
import { CvRepository } from './cv.repository';
import { CvService } from './cv.service';

@Module({
  imports: [AuthModule],
  controllers: [CvController],
  providers: [
    CvService,
    {
      provide: CvRepository,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const logger = new Logger('CvModule');
        const pool = new Pool({ connectionString: config.getOrThrow('DATABASE_URL') });
        pool.on('error', (error) => logger.error(`PostgreSQL pool error: ${error.message}`));
        return new CvRepository(pool);
      },
    },
  ],
})
export class CvModule {}