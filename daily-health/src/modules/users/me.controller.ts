import { Body, Controller, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth/auth-route.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { ApiZodBody } from '../../common/swagger/api-zod-body.decorator.js';
import { PrismaService } from '../../core/prisma/prisma.service.js';
import {
  updateLanguageRequestSchema,
  type MeResponse,
  type UpdateLanguageRequest,
} from '../../shared-contracts/profiles.contract.js';
import { UserAccountsService } from '../auth/user-accounts.service.js';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(
    private readonly accounts: UserAccountsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'The logged-in account (guests too)' })
  async me(@CurrentUser() user: AuthenticatedUser): Promise<MeResponse> {
    const [account, language, ownProfile] = await Promise.all([
      this.accounts.findById(user.userId),
      this.accounts.languageOf(user.userId),
      this.prisma.patientProfile.findFirst({
        where: { linkedUserId: user.userId, deletedAt: null },
        select: { id: true },
      }),
    ]);
    return {
      id: user.userId,
      email: account?.email ?? null,
      role: user.role,
      isGuest: user.isGuest,
      ownProfileId: ownProfile?.id ?? null,
      language,
    };
  }

  @Patch('language')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'The app language of this account (push, SMS and email follow it)' })
  @ApiZodBody(updateLanguageRequestSchema)
  async setLanguage(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateLanguageRequestSchema)) body: UpdateLanguageRequest,
  ): Promise<void> {
    await this.accounts.setLanguage(user.userId, body.language);
  }
}
