import fs from 'fs/promises';
import path from 'path';
import mongoose from 'mongoose';

/** Error raised when disk persistence fails on read-only storage and exceeds Data URL limits. */
export class UploadStorageError extends Error {
  status: number;
  constructor(message: string, status: number = 422) {
    super(message);
    this.name = 'UploadStorageError';
    this.status = status;
  }
}

/** Validates whether a route param is a valid MongoDB ObjectId string. */
export function isValidObjectId(id: string | null | undefined): boolean {
  return Boolean(id && mongoose.isValidObjectId(id));
}

function guessMimeFromExt(ext: string, fallbackType?: string): string {
  if (fallbackType && fallbackType.trim()) return fallbackType;
  const lower = ext.toLowerCase();
  if (lower === '.pdf') return 'application/pdf';
  if (lower === '.png') return 'image/png';
  if (lower === '.webp') return 'image/webp';
  return 'image/jpeg';
}

/**
 * Attempts to write an uploaded Buffer to `public/uploads/<subDir>/<filename>`.
 * On read-only / ephemeral filesystems (EROFS, EACCES, EPERM), falls back to a
 * Data URL when within `maxDataUrlBytes`, or throws `UploadStorageError`.
 */
export async function saveUploadedFileWithFallback(opts: {
  subDir: string;
  filename: string;
  buffer: Buffer;
  contentType?: string;
  maxDataUrlBytes?: number;
}): Promise<{ url: string; filePath: string | null }> {
  const { subDir, filename, buffer, contentType, maxDataUrlBytes = 2_500_000 } = opts;
  const uploadDir = path.join(/*turbopackIgnore: true*/ process.cwd(), 'public', 'uploads', subDir);
  const filePath = path.join(uploadDir, filename);

  try {
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(filePath, buffer);
    return { url: `/uploads/${subDir}/${filename}`, filePath };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (['EROFS', 'EACCES', 'EPERM', 'ENOENT'].includes(code) || process.env.NODE_ENV === 'production') {
      if (buffer.length <= maxDataUrlBytes) {
        const ext = path.extname(filename);
        const mime = guessMimeFromExt(ext, contentType);
        return {
          url: `data:${mime};base64,${buffer.toString('base64')}`,
          filePath: null,
        };
      }
      throw new UploadStorageError(
        'Server storage is read-only for files larger than 2.5MB. Provide an external HTTPS file URL instead.',
        422
      );
    }
    throw err;
  }
}
