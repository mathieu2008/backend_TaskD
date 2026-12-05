import { Body, Controller, Param, ParseUUIDPipe, Post, UseGuards, Patch } from "@nestjs/common";
import { ApiBearerAuth, ApiCreatedResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/current-user.decorator.js';
import { CreateApplicationDto } from './dto/create-application.dto.js';
import { ApplicationsService } from './applications.service.js';
import { DecideApplicationDto } from './dto/decide-application.dto.js';
import { ApiOkResponse } from "@nestjs/swagger";

@ApiTags("applications")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("tasks/:taskId/applications")
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  @ApiCreatedResponse({ description: "Candidature envoyée" })
  apply(
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Body() dto: CreateApplicationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.applicationsService.apply(taskId, user.sub, dto.motivationMessage);
  }
  @Patch(":collaboratorId")
  @ApiOkResponse({ description: "Décision enregistrée" })
  decide(
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Param("collaboratorId", ParseUUIDPipe) collaboratorId: string,
    @Body() dto: DecideApplicationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.applicationsService.decide(taskId, collaboratorId, user.sub, dto);
  }
}