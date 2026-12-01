import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiCreatedResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import {  CurrentUser , type AuthenticatedUser} from "../auth/current-user.decorator.js";
import { CreateOfferDto } from "./dto/create-offer.dto.js";
import { OffersService } from "./offers.service.js";

@ApiTags("offers")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("offers")
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Post()
  @ApiCreatedResponse({ description: "Offre créée" })
  create(@Body() dto: CreateOfferDto, @CurrentUser() user: AuthenticatedUser) {
    return this.offersService.create(user.sub, dto);
  }
}