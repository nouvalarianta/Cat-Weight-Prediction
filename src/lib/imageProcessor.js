// =============================================
// Image Processor — Resize images using Sharp
// =============================================

import sharp from "sharp";

const MAX_DIMENSION = 640;

/**
 * Resize an image buffer to fit within MAX_DIMENSION x MAX_DIMENSION
 * while maintaining aspect ratio.
 * 
 * @param {Buffer} imageBuffer - Raw image buffer
 * @returns {Promise<{buffer: Buffer, width: number, height: number, format: string}>}
 */
export async function resizeImage(imageBuffer) {
  const metadata = await sharp(imageBuffer).metadata();
  
  const { width, height } = metadata;
  
  // Only resize if larger than max dimension
  if (width <= MAX_DIMENSION && height <= MAX_DIMENSION) {
    const outputBuffer = await sharp(imageBuffer)
      .jpeg({ quality: 90 })
      .toBuffer();
    
    return {
      buffer: outputBuffer,
      width,
      height,
      format: "jpeg",
    };
  }
  
  const resized = await sharp(imageBuffer)
    .resize(MAX_DIMENSION, MAX_DIMENSION, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 90 })
    .toBuffer();
  
  const resizedMeta = await sharp(resized).metadata();
  
  return {
    buffer: resized,
    width: resizedMeta.width,
    height: resizedMeta.height,
    format: "jpeg",
  };
}
