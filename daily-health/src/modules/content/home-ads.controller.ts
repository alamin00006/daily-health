import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Post, Put, UploadedFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, PublicRoute } from '../../common/auth/auth-route.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user.js';
import { AdminOnly } from '../../common/auth/staff-role.guard.js';
import { UuidParam } from '../../common/pipes/uuid-param.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { ApiZodBody } from '../../common/swagger/api-zod-body.decorator.js';
import {
  requireUploadedFile,
  SingleFileUpload,
  type UploadedMultipartFile,
} from '../../core/uploads/single-file-upload.decorator.js';
import {
  createHomeAdRequestSchema,
  updateHomeAdRequestSchema,
  type CreateHomeAdRequest,
  type HomeAdResponse,
  type StaffHomeAdResponse,
  type UpdateHomeAdRequest,
} from '../../shared-contracts/content.contract.js';
import { HomeAdsService } from './home-ads.service.js';

@ApiTags('content: home ads')
@PublicRoute()
@Controller('home-ads')
export class HomeAdsController {
  constructor(private readonly ads: HomeAdsService) {}

  @Get()
  @ApiOperation({ summary: "The ads on the app's home right now (guests too), at most 4" })
  list(): Promise<HomeAdResponse[]> {
    return this.ads.listLive();
  }
}

@ApiTags('staff: home ads')
@ApiBearerAuth()
@AdminOnly()
@Controller('staff/home-ads')
export class StaffHomeAdsController {
  constructor(private readonly ads: HomeAdsService) {}

  @Get()
  @ApiOperation({ summary: 'Every ad, in home order' })
  list(): Promise<StaffHomeAdResponse[]> {
    return this.ads.staffList();
  }

  @Post()
  @ApiZodBody(createHomeAdRequestSchema)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createHomeAdRequestSchema)) body: CreateHomeAdRequest,
  ): Promise<StaffHomeAdResponse> {
    return this.ads.create(user.userId, body);
  }

  @Patch(':adId')
  @ApiZodBody(updateHomeAdRequestSchema)
  update(
    @UuidParam('adId') adId: string,
    @Body(new ZodValidationPipe(updateHomeAdRequestSchema)) body: UpdateHomeAdRequest,
  ): Promise<StaffHomeAdResponse> {
    return this.ads.update(adId, body);
  }

  @Put(':adId/image')
  @SingleFileUpload()
  @ApiOperation({ summary: 'Picture (JPEG/PNG/WebP, public); a wide 3:2 picture fits best' })
  setImage(
    @UuidParam('adId') adId: string,
    @UploadedFile() file: UploadedMultipartFile | undefined,
  ): Promise<StaffHomeAdResponse> {
    return this.ads.setImage(adId, requireUploadedFile(file).buffer);
  }

  @Delete(':adId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@UuidParam('adId') adId: string): Promise<void> {
    return this.ads.remove(adId);
  }
}
