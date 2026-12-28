import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { MAX_DOCUMENT_BYTES, MAX_IMAGE_BYTES, photoSchema, videoSchema } from '@unboxtalent/shared';
import type { Request, Response } from 'express';
import { memoryStorage } from 'multer';
import type { z } from 'zod';
import { CurrentUser, Public } from '../auth/decorators.js';
import { AppError } from '../common/errors.js';
import { Limit } from '../common/limits.js';
import { ZBody } from '../common/zod.js';
import type { SessionUser } from '../platform/access.service.js';
import { StorageService } from '../platform/storage.service.js';
import { MediaService } from './media.service.js';

const OK = { ok: true } as const;
const upload = (fileSize: number) =>
  FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize, files: 1, fields: 10 } });
const required = (file: Express.Multer.File | undefined): Express.Multer.File => {
  if (!file)
    throw new AppError(400, 'BAD_FILE', 'Choose a file to upload.', { file: 'Choose a file to upload.' });
  return file;
};

@ApiTags('Media')
@Controller()
export class MediaController {
  constructor(
    private readonly media: MediaService,
    private readonly storage: StorageService,
  ) {}

  @Post('athletes/:ref/videos')
  @Limit(30, 60)
  async video(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(videoSchema) body: z.infer<typeof videoSchema>,
  ) {
    await this.media.addVideo(user, ref, body);
    return OK;
  }

  @Post('athletes/:ref/photos')
  @ApiConsumes('multipart/form-data')
  @Limit(30, 60)
  @UseInterceptors(upload(MAX_IMAGE_BYTES))
  async photo(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(photoSchema) body: z.infer<typeof photoSchema>,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    await this.media.addPhoto(user, ref, body, required(file).buffer);
    return OK;
  }

  @Post('media/evidence')
  @ApiConsumes('multipart/form-data')
  @Limit(30, 60)
  @UseInterceptors(upload(MAX_DOCUMENT_BYTES))
  evidence(@CurrentUser() user: SessionUser, @UploadedFile() file?: Express.Multer.File) {
    const { buffer, originalname } = required(file);
    return this.media.addEvidence(user, buffer, originalname);
  }

  @Delete('media/:id')
  async remove(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.media.remove(user, id);
    return OK;
  }

  /** For files kept on disk or in the database. With s3, signed links point straight at object storage. */
  @Get('files/*path')
  @Public()
  @ApiExcludeEndpoint()
  async file(
    @Req() request: Request,
    @Query('e') expires: string,
    @Query('s') signature: string,
    @Res() response: Response,
  ) {
    const key = decodeURIComponent(request.path.split('/files/')[1] ?? '');
    const body = await this.storage.readSigned(key, Number(expires), String(signature ?? ''));
    const pdf = key.endsWith('.pdf');
    response
      .set({
        'content-type': pdf ? 'application/pdf' : 'image/webp',
        'content-disposition': pdf ? 'attachment' : 'inline',
        'cache-control': 'private, max-age=3600',
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'none'; sandbox",
      })
      .send(body);
  }
}
