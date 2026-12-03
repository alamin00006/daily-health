import { Module } from '@nestjs/common';
import { StaffModule } from '../admin/staff.module.js';
import { DoctorsModule } from '../doctors/doctors.module.js';
import { HealthTipsController, StaffHealthTipsController } from './health-tips.controller.js';
import { HealthTipsService } from './health-tips.service.js';
import { HomeAdsController, StaffHomeAdsController } from './home-ads.controller.js';
import { HomeAdsService } from './home-ads.service.js';

/** Health tips and home ads (schema `content`). */
@Module({
  imports: [DoctorsModule, StaffModule],
  controllers: [HealthTipsController, StaffHealthTipsController, HomeAdsController, StaffHomeAdsController],
  providers: [HealthTipsService, HomeAdsService],
  exports: [HealthTipsService],
})
export class ContentModule {}
