import { Global, Module } from '@nestjs/common';
import { CONFIG, type Config } from '../config.js';
import { EmailService } from '../platform/email.service.js';
import { PrismaService } from '../prisma.js';
import { AuthController, UsersController } from './auth.controller.js';
import { AUTH, createAuth } from './better-auth.js';
import { UsersService } from './users.service.js';

@Global()
@Module({
  controllers: [AuthController, UsersController],
  providers: [
    UsersService,
    {
      provide: AUTH,
      inject: [PrismaService, EmailService, CONFIG],
      useFactory: (prisma: PrismaService, email: EmailService, config: Config) =>
        createAuth(prisma, email, config),
    },
  ],
  exports: [AUTH],
})
export class AuthModule {}
