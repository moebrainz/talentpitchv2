import type { ApiErrorBody } from '@unboxtalent/shared';

export type Method = 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'GET';

export class RequestError extends Error {
  constructor(readonly body: ApiErrorBody) {
    super(body.message);
  }
}
const offline: ApiErrorBody = {
  statusCode: 0,
  code: 'OFFLINE',
  message:
    'We could not reach unboxtalent. Check your connection and try again. Nothing you typed has been lost.',
};

export async function send<T = unknown>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new RequestError(offline);
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new RequestError(
      (data as ApiErrorBody | null) ?? {
        ...offline,
        statusCode: response.status,
        code: 'UNAVAILABLE',
        message: 'Something went wrong. Try again in a moment.',
      },
    );
  }
  return data as T;
}

/** Uploads with progress, which fetch cannot report. */
export function upload<T>(path: string, form: FormData, onProgress: (percent: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `/api/v1${path}`);
    request.responseType = 'json';
    request.upload.onprogress = (event) =>
      event.lengthComputable && onProgress(Math.round((event.loaded / event.total) * 100));
    request.onerror = () => reject(new RequestError(offline));
    request.onload = () => {
      if (request.status < 300) resolve(request.response as T);
      else {
        const tooBig = { ...offline, statusCode: 413, code: 'TOO_LARGE', message: 'That file is too large.' };
        const body = request.response as ApiErrorBody | null;
        reject(new RequestError(request.status === 413 || !body ? tooBig : body));
      }
    };
    request.send(form);
  });
}

/** Shrinks a photo in the browser first, so people on slow or costly connections send far less data. */
export async function shrinkImage(file: File, size = 1600): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file; // The server gives the clearer message about unreadable files.
  }
}
