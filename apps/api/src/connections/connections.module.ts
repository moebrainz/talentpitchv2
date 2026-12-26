import { Controller, Get, Module, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { connectionActionSchema, connectionQuery, createConnectionSchema } from '@unboxtalent/shared';
import type { z } from 'zod';
import { AthletesModule } from '../athletes/athletes.module.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { Limit } from '../common/limits.js';
import { ZBody, ZQuery } from '../common/zod.js';
import type { SessionUser } from '../platform/access.service.js';
import { ConnectionsService } from './connections.service.js';

@ApiTags('Connections')
@Controller('connections')
export class ConnectionsController {
  constructor(private readonly connections: ConnectionsService) {}

  @Post()
  @Roles('SCOUT')
  @Limit(20, 24 * 60)
  async create(
    @CurrentUser() user: SessionUser,
    @ZBody(createConnectionSchema) body: z.infer<typeof createConnectionSchema>,
  ) {
    await this.connections.create(user, body);
    return { ok: true };
  }

  @Get()
  list(
    @CurrentUser() user: SessionUser,
    @ZQuery(connectionQuery) { page, direction }: z.infer<typeof connectionQuery>,
  ) {
    return this.connections.list(user, page, direction);
  }

  @Patch(':id')
  async act(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @ZBody(connectionActionSchema) body: z.infer<typeof connectionActionSchema>,
  ) {
    await this.connections.act(user, id, body);
    return { ok: true };
  }
}

@Module({ imports: [AthletesModule], controllers: [ConnectionsController], providers: [ConnectionsService] })
export class ConnectionsModule {}
