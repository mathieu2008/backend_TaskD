import { Module } from "@nestjs/common";
import { OffersController } from "./offers.controller.js";
import { OffersService } from "./offers.service.js";
import { OffersRepository } from "./offers.repository.js";

@Module({
  controllers: [OffersController],
  providers: [OffersService, OffersRepository],
})
export class OffersModule {}