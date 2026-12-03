import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, RegisteredUsersOnly } from '../../common/auth/auth-route.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user.js';
import { AdminOnly } from '../../common/auth/staff-role.guard.js';
import { UuidParam } from '../../common/pipes/uuid-param.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { ApiZodBody } from '../../common/swagger/api-zod-body.decorator.js';
import {
  createPackageRequestSchema,
  packageCheckoutPreviewQuerySchema,
  updatePackageRequestSchema,
  type AdminPackageResponse,
  type CreatePackageRequest,
  type MySubscriptionResponse,
  type PackageCheckoutPreviewQuery,
  type PackageCheckoutPreviewResponse,
  type PackageResponse,
  type StartPackagePurchaseResponse,
  type UpdatePackageRequest,
} from '../../shared-contracts/payments.contract.js';
import { SubscriptionsService } from './subscriptions.service.js';

@ApiTags('packages')
@ApiBearerAuth()
@RegisteredUsersOnly()
@Controller('packages')
export class PackagesController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get()
  @ApiOperation({ summary: 'Subscription packages on sale' })
  onSale(): Promise<PackageResponse[]> {
    return this.subscriptions.onSale();
  }

  @Get('mine')
  @ApiOperation({ summary: 'My running package (covers my whole family) and past purchases' })
  mine(@CurrentUser() user: AuthenticatedUser): Promise<MySubscriptionResponse> {
    return this.subscriptions.mine(user.userId);
  }

  @Get('checkout-preview')
  @ApiOperation({ summary: 'What my package takes off one checkout (booking discount or a free quick consult)' })
  checkoutPreview(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(packageCheckoutPreviewQuerySchema)) query: PackageCheckoutPreviewQuery,
  ): Promise<PackageCheckoutPreviewResponse> {
    return this.subscriptions.checkoutPreview(user.userId, query);
  }

  @Post(':packageId/purchase')
  @Throttle({ default: { limit: 20, ttl: 10 * 60_000 } })
  @ApiOperation({
    summary: 'Start buying a package; pay with POST /payments { purpose: SUBSCRIPTION, referenceId: purchase.id }',
  })
  purchase(
    @CurrentUser() user: AuthenticatedUser,
    @UuidParam('packageId') packageId: string,
  ): Promise<StartPackagePurchaseResponse> {
    return this.subscriptions.startPurchase(user.userId, packageId);
  }
}

@ApiTags('admin: packages')
@ApiBearerAuth()
@RegisteredUsersOnly()
@AdminOnly()
@Controller('admin/packages')
export class AdminPackagesController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get()
  @ApiOperation({ summary: 'All packages with sales and running subscribers' })
  list(): Promise<AdminPackageResponse[]> {
    return this.subscriptions.adminList();
  }

  @Post()
  @ApiOperation({ summary: 'Create a package' })
  @ApiZodBody(createPackageRequestSchema)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createPackageRequestSchema)) body: CreatePackageRequest,
  ): Promise<AdminPackageResponse> {
    return this.subscriptions.create(user.userId, body);
  }

  @Patch(':packageId')
  @ApiOperation({ summary: 'Change a package (people who bought it keep their terms); isActive=false takes it off sale' })
  @ApiZodBody(updatePackageRequestSchema)
  update(
    @UuidParam('packageId') packageId: string,
    @Body(new ZodValidationPipe(updatePackageRequestSchema)) body: UpdatePackageRequest,
  ): Promise<AdminPackageResponse> {
    return this.subscriptions.update(packageId, body);
  }
}
