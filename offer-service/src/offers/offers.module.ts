import { Module } from "@nestjs/common";
import { OffersController } from "./offers.controller.js";
import { OffersService } from "./offers.service.js";
import { OffersRepository } from "./offers.repository.js";
import { TasksRepository } from "./tasks.repository.js";
import { TasksService } from "./tasks.service.js";
import { TasksController } from './tasks.controller.js';

@Module({
  controllers: [OffersController, TasksController],
  providers: [OffersService, OffersRepository, TasksService, TasksRepository],
})
export class OffersModule {}