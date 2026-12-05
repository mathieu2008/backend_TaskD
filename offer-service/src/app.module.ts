import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { envSchema } from "./config/env.js";
import { DatabaseModule } from "./database/database.module.js";
import { HealthModule } from './health/health.module.js';
import { OffersModule } from './offers/offers.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: (c) => envSchema.parse(c) }),
    DatabaseModule,
    HealthModule,
    OffersModule,
    AuthModule,
  ],
})
export class AppModule {}