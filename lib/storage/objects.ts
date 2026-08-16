import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3ServiceException,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

import { r2, r2Bucket } from "@/lib/storage/r2"
import {
  PRESIGNED_GET_EXPIRES_IN,
  PRESIGNED_PUT_EXPIRES_IN,
  contentDispositionValue,
} from "@/lib/storage/upload-policy"

function isMissingObject(error: unknown) {
  if (!(error instanceof S3ServiceException)) {
    return false
  }

  return (
    error.name === "NoSuchKey" ||
    error.name === "NotFound" ||
    error.$metadata.httpStatusCode === 404
  )
}

export async function createPresignedPutUrl(input: {
  key: string
  contentType: string
  contentLength: number
}) {
  return getSignedUrl(
    r2,
    new PutObjectCommand({
      Bucket: r2Bucket(),
      Key: input.key,
      ContentType: input.contentType,
      ContentLength: input.contentLength,
    }),
    { expiresIn: PRESIGNED_PUT_EXPIRES_IN }
  )
}

export async function createPresignedGetUrl(input: {
  key: string
  disposition: "inline" | "attachment"
  filename: string
  contentType: string
  expiresIn?: number
}) {
  return getSignedUrl(
    r2,
    new GetObjectCommand({
      Bucket: r2Bucket(),
      Key: input.key,
      ResponseContentDisposition: contentDispositionValue(
        input.disposition,
        input.filename
      ),
      ResponseContentType: input.contentType,
    }),
    { expiresIn: input.expiresIn ?? PRESIGNED_GET_EXPIRES_IN }
  )
}

export async function headObject(key: string) {
  try {
    const result = await r2.send(
      new HeadObjectCommand({
        Bucket: r2Bucket(),
        Key: key,
      })
    )

    return {
      contentLength: result.ContentLength ?? 0,
      contentType: result.ContentType ?? null,
    }
  } catch (error) {
    if (isMissingObject(error)) {
      return null
    }

    throw error
  }
}

export async function copyObject(sourceKey: string, destinationKey: string) {
  await r2.send(
    new CopyObjectCommand({
      Bucket: r2Bucket(),
      CopySource: `${r2Bucket()}/${sourceKey}`,
      Key: destinationKey,
    })
  )
}

export async function deleteObject(key: string) {
  try {
    await r2.send(
      new DeleteObjectCommand({
        Bucket: r2Bucket(),
        Key: key,
      })
    )
  } catch (error) {
    if (isMissingObject(error)) {
      return
    }

    throw error
  }
}
