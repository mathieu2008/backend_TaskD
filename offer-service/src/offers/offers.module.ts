import { Module } from "@nestjs/common";
import { OffersController } from "./offers.controller.js";
import { OffersService } from "./offers.service.js";
import { OffersRepository } from "./offers.repository.js";
import { TasksRepository } from "./tasks.repository.js";
import { TasksService } from "./tasks.service.js";
import { TasksController } from './tasks.controller.js';
import { ApplicationsController } from './applications.controller.js';
import { ApplicationsService } from './applications.service.js';
import { ApplicationsRepository } from './applications.repository.js';

@Module({
  controllers: [OffersController, TasksController, ApplicationsController],
  providers: [OffersService, OffersRepository, TasksService, TasksRepository, ApplicationsService, 
    ApplicationsRepository,

  ],
})
export class OffersModule {}
