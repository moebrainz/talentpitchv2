import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import * as Sentry from '@sentry/node';
import type { ApiErrorBody } from '@unboxtalent/shared';
import type { Request, Response } from 'express';
import { ThrottlerException } from '@nestjs/throttler';
import { Prisma } from '../generated/prisma/client.js';

export class AppError extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: string,
    message: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message, status);
  }
}

export const notFound = (what = 'That item') => new AppError(404, 'NOT_FOUND', `${what} could not be found.`);
export const forbidden = (message = 'You do not have permission to do that.', code = 'FORBIDDEN') =>
  new AppError(403, code, message);
export const conflict = (message: string, code = 'CONFLICT') => new AppError(409, code, message);
export const invalid = (field: string, message: string) =>
  new AppError(400, 'VALIDATION', message, { [field]: message });

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request & { id?: string }>();
    const response = http.getResponse<Response>();
    if (response.headersSent) return;

    const body = this.toBody(error);
    if (body.statusCode >= 500) {
      this.logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
      Sentry.captureException(error);
    }
    response.status(body.statusCode).json({ ...body, requestId: request.id });
  }

  private toBody(error: unknown): ApiErrorBody {
    if (error instanceof AppError) {
      return {
        statusCode: error.getStatus(),
        code: error.code,
        message: error.message,
        fieldErrors: error.fieldErrors,
      };
    }
    if (error instanceof ThrottlerException) {
      return {
        statusCode: 429,
        code: 'RATE_LIMITED',
        message: 'Too many attempts. Wait a few minutes and try again.',
      };
    }
    if (error instanceof HttpException) {
      const statusCode = error.getStatus();
      const code = HttpStatus[statusCode] ?? 'ERROR';
      return {
        statusCode,
        code,
        message: statusCode === 404 ? 'That page or item could not be found.' : error.message,
      };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002')
        return { statusCode: 409, code: 'CONFLICT', message: 'That already exists.' };
      if (error.code === 'P2025')
        return { statusCode: 404, code: 'NOT_FOUND', message: 'That item could not be found.' };
      if (error.code === 'P2003')
        return {
          statusCode: 409,
          code: 'IN_USE',
          message: 'That refers to something that does not exist or is in use.',
        };
    }
    return {
      statusCode: 500,
      code: 'INTERNAL',
      message: 'Something went wrong on our side. Try again in a moment.',
    };
  }
}
