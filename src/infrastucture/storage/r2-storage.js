
const path = require('path');
const crypto = require('crypto');

const {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');

const {
  r2Client,
  bucketName,
} = require('../../config/r2');

class R2Storage {
  getProductImageKey(skuId, imageName) {
    return `products/${skuId}/${imageName}`;
  }

  detectImageType(buffer) {
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return {
        mimeType: 'image/jpeg',
        extension: '.jpg',
      };
    }

    if (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([
          0x89, 0x50, 0x4e, 0x47,
          0x0d, 0x0a, 0x1a, 0x0a,
        ]),
      )
    ) {
      return {
        mimeType: 'image/png',
        extension: '.png',
      };
    }

    if (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return {
        mimeType: 'image/webp',
        extension: '.webp',
      };
    }

    const error = new Error(
      'Format gambar tidak valid. Gunakan JPEG, PNG, atau WebP.',
    );

    error.statusCode = 400;
    throw error;
  }

  createImageName(extension) {
    return `${crypto.randomUUID()}${extension}`;
  }

  async uploadProductImage(skuId, file) {
    const imageType = this.detectImageType(file.buffer);

    const imageName = this.createImageName(
      imageType.extension,
    );

    const key = this.getProductImageKey(
      skuId,
      imageName,
    );

    await r2Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: file.buffer,
        ContentType: imageType.mimeType,
        CacheControl: 'private, no-store',
      }),
    );

    return {
      imageName,
      key,
      mimeType: imageType.mimeType,
    };
  }

  async getProductImage(skuId, imageName) {
    const key = this.getProductImageKey(
      skuId,
      imageName,
    );

    return r2Client.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
  }

  async deleteProductImage(skuId, imageName) {
    if (!imageName) {
      return;
    }

    const key = this.getProductImageKey(
      skuId,
      imageName,
    );

    await r2Client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
  }
}

module.exports = R2Storage;
