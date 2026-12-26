import { Body, type PipeTransform, Query } from '@nestjs/common';
import { ApiBody, ApiQuery } from '@nestjs/swagger';
import { z } from 'zod';
import { AppError } from './errors.js';

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value ?? {});
  if (result.success) return result.data;
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issue.path.join('.') || 'form';
    fieldErrors[path] ??= issue.message;
  }
  throw new AppError(400, 'VALIDATION', 'Check the highlighted fields and try again.', fieldErrors);
}

class ZodPipe implements PipeTransform {
  constructor(private readonly schema: z.ZodType) {}
  transform(value: unknown): unknown {
    return parse(this.schema, value);
  }
}

// The generated documentation uses the same schemas that validate requests.
const jsonSchema = (schema: z.ZodType) =>
  z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any', target: 'openapi-3.0' }) as Record<
    string,
    unknown
  >;

function documented(
  schema: z.ZodType,
  param: ParameterDecorator,
  document: (json: Record<string, unknown>) => MethodDecorator[],
): ParameterDecorator {
  return (target, key, index) => {
    param(target, key, index);
    if (key === undefined) return;
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    if (descriptor) for (const decorate of document(jsonSchema(schema))) decorate(target, key, descriptor);
  };
}

export const ZBody = (schema: z.ZodType): ParameterDecorator =>
  documented(schema, Body(new ZodPipe(schema)), (json) => [ApiBody({ schema: json })]);

export const ZQuery = (schema: z.ZodType): ParameterDecorator =>
  documented(schema, Query(new ZodPipe(schema)), (json) =>
    Object.entries((json.properties ?? {}) as Record<string, object>).map(([name, property]) =>
      ApiQuery({ name, required: false, schema: property }),
    ),
  );
