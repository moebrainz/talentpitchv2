import { Global, Module } from '@nestjs/common';
import { CONFIG, loadConfig } from '../config.js';
import { PrismaService } from '../prisma.js';
import { AccessService } from './access.service.js';
import { AuditService } from './audit.service.js';
import { EmailService } from './email.service.js';
import { NotificationsService } from './notifications.service.js';
import { SettingsService } from './settings.service.js';
import { StorageService } from './storage.service.js';

const providers = [
  PrismaService,
  SettingsService,
  AuditService,
  EmailService,
  NotificationsService,
  StorageService,
  AccessService,
];

@Global()
@Module({
  providers: [{ provide: CONFIG, useFactory: () => loadConfig() }, ...providers],
  exports: [CONFIG, ...providers],
})
export class PlatformModule {}
