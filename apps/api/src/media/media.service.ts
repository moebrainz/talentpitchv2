import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  CONSENT_VERSION,
  DOCUMENT_MIME_TYPES,
  IMAGE_MIME_TYPES,
  type ManagedMediaDto,
  parseVideoUrl,
  type photoSchema,
  type videoSchema,
} from '@unboxtalent/shared';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import type { z } from 'zod';
import { AppError, conflict, invalid, notFound } from '../common/errors.js';
import { parseDay } from '../common/util.js';
import type { MediaAsset } from '../generated/prisma/client.js';
import { AccessService, type SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { StorageService } from '../platform/storage.service.js';
import { PrismaService } from '../prisma.js';

const MAX_PIXELS = 50_000_000;
const MAX_ITEMS = 40;
const badFile = (message: string) => new AppError(400, 'BAD_FILE', message, { file: message });

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly audit: AuditService,
    private readonly storage: StorageService,
  ) {}

  async addVideo(user: SessionUser, ref: string, body: z.infer<typeof videoSchema>): Promise<void> {
    const athlete = await this.access.managed(user, ref);
    if (!athlete.sports.some((entry) => entry.sportId === body.sport))
      throw invalid('sport', 'Add this sport to your profile first.');
    await this.assertRoom(athlete.id);
    const video = parseVideoUrl(body.url)!;
    const duplicate = await this.prisma.mediaAsset.count({
      where: { athleteId: athlete.id, provider: video.provider, providerVideoId: video.id },
    });
    if (duplicate) throw invalid('url', 'You have already added this video.');
    const asset = await this.prisma.mediaAsset.create({
      data: {
        ownerId: user.id,
        athleteId: athlete.id,
        sportId: body.sport,
        type: 'VIDEO',
        purpose: 'HIGHLIGHT',
        provider: video.provider,
        providerVideoId: video.id,
        title: body.title,
        description: body.description,
        eventDate: body.eventDate ? parseDay(body.eventDate) : null,
        competitionName: body.competitionName,
        rightsConfirmed: new Date(),
        rightsVersion: CONSENT_VERSION,
      },
    });
    await this.audit.log({
      actorId: user.id,
      action: 'media.create',
      entityType: 'MediaAsset',
      entityId: asset.id,
      metadata: { type: 'VIDEO' },
    });
  }

  async addPhoto(
    user: SessionUser,
    ref: string,
    body: z.infer<typeof photoSchema>,
    file: Buffer,
  ): Promise<void> {
    const athlete = await this.access.managed(user, ref);
    await this.assertRoom(athlete.id);
    const { full, thumb } = await this.processImage(file);
    const base = `photos/${randomUUID()}`;
    const [storageKey, thumbKey] = [`${base}.webp`, `${base}-thumb.webp`];
    await this.storage.put(storageKey, full, 'image/webp');
    await this.storage.put(thumbKey, thumb, 'image/webp');
    const replaced =
      body.purpose === 'PROFILE_PHOTO'
        ? // The approved photo stays up until its replacement has been reviewed.
          await this.prisma.mediaAsset.findMany({
            where: { athleteId: athlete.id, purpose: 'PROFILE_PHOTO', moderation: { not: 'APPROVED' } },
          })
        : [];
    const asset = await this.prisma.mediaAsset.create({
      data: {
        ownerId: user.id,
        athleteId: athlete.id,
        type: 'PHOTO',
        purpose: body.purpose,
        storageKey,
        thumbKey,
        mimeType: 'image/webp',
        sizeBytes: full.length,
        title: body.title,
        rightsConfirmed: new Date(),
        rightsVersion: CONSENT_VERSION,
      },
    });
    for (const old of replaced) await this.erase(old);
    await this.audit.log({
      actorId: user.id,
      action: 'media.create',
      entityType: 'MediaAsset',
      entityId: asset.id,
      metadata: { type: 'PHOTO' },
    });
  }

  /** Private documents for reviewers. They are never attached to a profile. */
  async addEvidence(
    user: SessionUser,
    file: Buffer,
    originalName: string,
  ): Promise<{ id: string; name: string }> {
    const pending = await this.prisma.mediaAsset.count({ where: { ownerId: user.id, purpose: 'EVIDENCE' } });
    if (pending >= 100) throw conflict('You have reached the limit for documents. Contact support.');
    const type = await fileTypeFromBuffer(file);
    if (!type || !(DOCUMENT_MIME_TYPES as readonly string[]).includes(type.mime))
      throw badFile('Upload a PDF, JPEG, PNG or WebP file.');
    const image = type.mime !== 'application/pdf';
    const body = image ? (await this.processImage(file, 2400)).full : file;
    const mimeType = image ? 'image/webp' : type.mime;
    const storageKey = `evidence/${randomUUID()}.${image ? 'webp' : 'pdf'}`;
    await this.storage.put(storageKey, body, mimeType);
    const fileName = originalName.replace(/[^\p{L}\p{N}._ -]/gu, '').slice(0, 100) || 'document';
    const asset = await this.prisma.mediaAsset.create({
      data: {
        ownerId: user.id,
        type: 'DOCUMENT',
        purpose: 'EVIDENCE',
        storageKey,
        mimeType,
        sizeBytes: body.length,
        fileName,
      },
    });
    return { id: asset.id, name: fileName };
  }

  async remove(user: SessionUser, id: string): Promise<void> {
    const asset = await this.prisma.mediaAsset.findUnique({
      where: { id },
      include: {
        athlete: { select: { publicId: true, userId: true } },
        evidenceFor: { select: { caseId: true }, take: 1 },
      },
    });
    if (!asset) throw notFound('That item');
    if (asset.athlete)
      await this.access.managed(user, asset.athlete.userId === user.id ? 'me' : asset.athlete.publicId);
    else if (asset.ownerId !== user.id) throw notFound('That item');
    if (asset.evidenceFor.length)
      throw conflict('This document is part of a verification request, so it cannot be deleted here.');
    await this.erase(asset);
    await this.audit.log({
      actorId: user.id,
      action: 'media.delete',
      entityType: 'MediaAsset',
      entityId: id,
    });
  }

  async erase(asset: Pick<MediaAsset, 'id' | 'storageKey' | 'thumbKey'>): Promise<void> {
    await this.prisma.mediaAsset.delete({ where: { id: asset.id } });
    await this.storage.remove([asset.storageKey, asset.thumbKey]);
  }

  async toManaged(asset: MediaAsset): Promise<ManagedMediaDto> {
    return {
      id: asset.id,
      type: asset.type === 'VIDEO' ? 'VIDEO' : 'PHOTO',
      purpose: asset.purpose,
      title: asset.title,
      url: asset.storageKey ? await this.storage.url(asset.storageKey) : null,
      thumbUrl: asset.thumbKey ? await this.storage.url(asset.thumbKey) : null,
      video:
        asset.provider && asset.providerVideoId
          ? { provider: asset.provider, id: asset.providerVideoId }
          : null,
      moderation: asset.moderation,
      moderationReason: asset.moderationReason,
      createdAt: asset.createdAt.toISOString(),
    };
  }

  private async assertRoom(athleteId: string): Promise<void> {
    const count = await this.prisma.mediaAsset.count({ where: { athleteId } });
    if (count >= MAX_ITEMS)
      throw conflict(`You can keep up to ${MAX_ITEMS} photos and videos. Delete some first.`);
  }

  /** Re-encodes the picture, which removes location and camera details and anything hidden in the file. */
  private async processImage(file: Buffer, size = 1280): Promise<{ full: Buffer; thumb: Buffer }> {
    const type = await fileTypeFromBuffer(file);
    if (!type || !(IMAGE_MIME_TYPES as readonly string[]).includes(type.mime))
      throw badFile('Upload a JPEG, PNG or WebP picture.');
    try {
      const image = sharp(file, { limitInputPixels: MAX_PIXELS, failOn: 'error' }).rotate();
      const [full, thumb] = await Promise.all([
        image
          .clone()
          .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer(),
        image
          .clone()
          .resize({ width: 480, height: 480, fit: 'cover', position: 'attention' })
          .webp({ quality: 72 })
          .toBuffer(),
      ]);
      return { full, thumb };
    } catch {
      throw badFile('This picture could not be read. Try saving it again or choose another one.');
    }
  }
}
