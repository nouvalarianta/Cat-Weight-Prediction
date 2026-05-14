// =============================================
// YOLO Service Client
// Communicates with the Python YOLO microservice
// =============================================

const YOLO_SERVICE_URL = process.env.YOLO_SERVICE_URL || "http://localhost:8000";

/**
 * Send an image to the YOLO microservice for cat detection and cropping.
 * 
 * @param {Buffer} imageBuffer - Resized image buffer (JPEG)
 * @returns {Promise<{success: boolean, croppedBuffer?: Buffer, confidence?: number, error?: string}>}
 */
export async function detectAndCropCat(imageBuffer) {
  try {
    // Create FormData with the image
    const formData = new FormData();
    const blob = new Blob([imageBuffer], { type: "image/jpeg" });
    formData.append("file", blob, "image.jpg");

    const response = await fetch(`${YOLO_SERVICE_URL}/detect`, {
      method: "POST",
      body: formData,
    });

    // No cat detected
    if (response.status === 404) {
      const errorData = await response.json();
      return {
        success: false,
        error: errorData.detail || "No cat detected in the image. Please upload a clearer side-view photo.",
      };
    }

    // Other errors
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.detail || `YOLO service error (${response.status})`,
      };
    }

    // Success — get cropped image
    const croppedBuffer = Buffer.from(await response.arrayBuffer());
    const confidence = parseFloat(response.headers.get("X-Detection-Confidence") || "0");

    return {
      success: true,
      croppedBuffer,
      confidence,
    };
  } catch (error) {
    console.error("YOLO service connection error:", error);
    return {
      success: false,
      error: "AI detection service is unavailable. Please try again later.",
    };
  }
}

/**
 * Check if the YOLO service is running.
 * @returns {Promise<boolean>}
 */
export async function isYoloServiceHealthy() {
  try {
    const response = await fetch(`${YOLO_SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(3000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
