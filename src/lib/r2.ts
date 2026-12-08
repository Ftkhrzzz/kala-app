import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const R2_PATH_PREFIX = "r2:";

let r2Client: S3Client | null = null;

export function isR2Path(filePath: string): boolean {
  return filePath.startsWith(R2_PATH_PREFIX);
}

export function toR2Path(key: string): string {
  return `${R2_PATH_PREFIX}${key}`;
}

export function stripR2Prefix(filePath: string): string {
  return isR2Path(filePath) ? filePath.slice(R2_PATH_PREFIX.length) : filePath;
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim()
  );
}

export function getR2BucketName(): string {
  return process.env.R2_BUCKET_NAME?.trim() || "kala-hidden-vault";
}

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  m4v: "video/x-m4v",
  webm: "video/webm",
  "3gp": "video/3gpp",
  mkv: "video/x-matroska",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

function guessContentTypeFromKey(key: string): string | undefined {
  const ext = key.split(".").pop()?.toLowerCase();
  return ext ? CONTENT_TYPE_BY_EXT[ext] : undefined;
}

export function getR2Client(): S3Client {
  if (!r2Client) {
    const accountId = process.env.R2_ACCOUNT_ID?.trim();
    const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();

    if (!accountId || !accessKeyId || !secretAccessKey) {
      throw new Error("Cloudflare R2 credentials are not configured.");
    }

    r2Client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }
  return r2Client;
}

export async function createR2PresignedPutUrl(
  key: string,
  contentType: string,
  expiresInSeconds = 300
): Promise<string> {
  const client = getR2Client();
  const command = new PutObjectCommand({
    Bucket: getR2BucketName(),
    Key: key,
    ContentType: contentType || "application/octet-stream",
  });
  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

export async function createR2PresignedGetUrl(
  key: string,
  expiresInSeconds = 3600
): Promise<string> {
  const client = getR2Client();
  const responseContentType = guessContentTypeFromKey(key);
  const command = new GetObjectCommand({
    Bucket: getR2BucketName(),
    Key: key,
    ...(responseContentType ? { ResponseContentType: responseContentType } : {}),
    ResponseContentDisposition: "inline",
  });
  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

export async function uploadBufferToR2(
  key: string,
  body: Uint8Array | Buffer,
  contentType: string
): Promise<void> {
  const client = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: getR2BucketName(),
      Key: key,
      Body: body,
      ContentType: contentType || "application/octet-stream",
    })
  );
}

export async function deleteObjectsFromR2(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const client = getR2Client();
  const bucket = getR2BucketName();

  // S3 DeleteObjects supports up to 1000 keys per call
  for (let i = 0; i < keys.length; i += 1000) {
    const batch = keys.slice(i, i + 1000);
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: batch.map((Key) => ({ Key })),
          Quiet: true,
        },
      })
    );
  }
}
