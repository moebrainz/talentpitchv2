import { Injectable } from '@nestjs/common';
import { DEFAULT_SETTINGS, type PlatformSettings, settingsSchema } from '@unboxtalent/shared';
import { PrismaService } from '../prisma.js';

const KEY = 'platform';
const TTL_MS = 15_000;

@Injectable()
export class SettingsService {
  private cached?: { value: PlatformSettings; until: number };

  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<PlatformSettings> {
    if (this.cached && this.cached.until > Date.now()) return this.cached.value;
    const row = await this.prisma.siteSetting.findUnique({ where: { key: KEY } });
    const value = settingsSchema.parse({
      ...DEFAULT_SETTINGS,
      ...((row?.value as object | undefined) ?? {}),
    });
    this.cached = { value, until: Date.now() + TTL_MS };
    return value;
  }

  async set(value: PlatformSettings): Promise<void> {
    await this.prisma.siteSetting.upsert({
      where: { key: KEY },
      create: { key: KEY, value },
      update: { value },
    });
    this.cached = undefined;
  }
}
