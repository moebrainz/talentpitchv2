import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Inject, Injectable } from '@nestjs/common';
import { notFound } from '../common/errors.js';
import { hmac, sameText } from '../common/util.js';
import { CONFIG, type Config } from '../config.js';
import { PrismaService } from '../prisma.js';

const HOUR = 3600;

/** Private object storage. Files are only ever reachable through signed links that expire. */
@Injectable()
export class StorageService {
  private readonly s3?: S3Client;
  private readonly root: string;

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    private readonly prisma: PrismaService,
  ) {
    this.root = resolve(config.LOCAL_STORAGE_DIR);
    if (config.STORAGE_DRIVER === 's3') {
      this.s3 = new S3Client({
        region: config.S3_REGION,
        endpoint: config.S3_ENDPOINT,
        forcePathStyle: Boolean(config.S3_ENDPOINT),
        credentials:
          config.S3_ACCESS_KEY_ID && config.S3_SECRET_ACCESS_KEY
            ? { accessKeyId: config.S3_ACCESS_KEY_ID, secretAccessKey: config.S3_SECRET_ACCESS_KEY }
            : undefined,
      });
    }
  }

  async put(key: string, body: Buffer, mimeType: string): Promise<void> {
    if (this.s3) {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.config.S3_BUCKET,
          Key: key,
          Body: body,
          ContentType: mimeType,
          CacheControl: 'private, max-age=3600',
        }),
      );
      return;
    }
    if (this.config.STORAGE_DRIVER === 'database') {
      const data = { body: new Uint8Array(body), mimeType };
      await this.prisma.storedFile.upsert({ where: { key }, create: { key, ...data }, update: data });
      return;
    }
    const path = this.localPath(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
  }

  async remove(keys: (string | null)[]): Promise<void> {
    for (const key of keys) {
      if (!key) continue;
      if (this.s3) await this.s3.send(new DeleteObjectCommand({ Bucket: this.config.S3_BUCKET, Key: key }));
      else if (this.config.STORAGE_DRIVER === 'database')
        await this.prisma.storedFile.deleteMany({ where: { key } });
      else await rm(this.localPath(key), { force: true });
    }
  }

  /** Links last one to two hours and stay identical within the hour, so browsers can cache images. */
  async url(key: string): Promise<string> {
    const hour = Math.floor(Date.now() / 1000 / HOUR) * HOUR;
    if (this.s3) {
      return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.config.S3_BUCKET, Key: key }), {
        expiresIn: 2 * HOUR,
        signingDate: new Date(hour * 1000),
      });
    }
    const expires = hour + 2 * HOUR;
    return `/api/v1/files/${key}?e=${expires}&s=${this.sign(key, expires)}`;
  }

  async readSigned(key: string, expires: number, signature: string): Promise<Buffer> {
    const valid = sameText(this.sign(key, expires), signature);
    if (this.s3 || !valid || expires * 1000 < Date.now()) throw notFound('That file');
    if (this.config.STORAGE_DRIVER === 'database') {
      const file = await this.prisma.storedFile.findUnique({ where: { key } });
      if (!file) throw notFound('That file');
      return Buffer.from(file.body);
    }
    return readFile(this.localPath(key)).catch(() => {
      throw notFound('That file');
    });
  }

  private sign(key: string, expires: number): string {
    return hmac(this.config.SIGNING_SECRET, `file:${key}:${expires}`);
  }

  private localPath(key: string): string {
    const path = resolve(this.root, key);
    if (!path.startsWith(this.root + sep)) throw notFound('That file');
    return path;
  }
}
