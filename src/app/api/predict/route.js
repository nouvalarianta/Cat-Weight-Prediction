// =============================================
// /api/predict — Main Prediction Pipeline
// =============================================
// Full AI pipeline:
// 1. Receive image + metadata from guest
// 2. Resize image (max 640x640)
// 3. Send to YOLO service (detect & crop cat)
// 4. If cat found → send to Gemini API (estimate weight)
// 5. Save everything to database
// 6. Return result
// =============================================

import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { resizeImage } from "@/lib/imageProcessor";
import { detectAndCropCat } from "@/lib/yolo";
import { estimateCatWeight } from "@/lib/gemini";
import prisma from "@/lib/prisma";

// Allowed file types
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/jpg"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request) {
  try {
    // ─── Step 1: Parse form data ────────────────
    const formData = await request.formData();

    const catName = formData.get("cat_name");
    const breed = formData.get("breed");
    const ageCategory = formData.get("age_category");
    const gender = formData.get("gender");
    const imageFile = formData.get("image");

    // Validate required fields
    if (!catName || !breed || !ageCategory || !gender || !imageFile) {
      return NextResponse.json(
        { error: "All fields are required: cat_name, breed, age_category, gender, image" },
        { status: 400 }
      );
    }

    // Validate enums
    if (!["Kitten", "Adult", "Senior"].includes(ageCategory)) {
      return NextResponse.json(
        { error: "age_category must be one of: Kitten, Adult, Senior" },
        { status: 400 }
      );
    }

    if (!["Male", "Female"].includes(gender)) {
      return NextResponse.json(
        { error: "gender must be one of: Male, Female" },
        { status: 400 }
      );
    }

    // Validate image
    if (!ALLOWED_TYPES.includes(imageFile.type)) {
      return NextResponse.json(
        { error: "Invalid image format. Please upload a JPG or PNG file." },
        { status: 400 }
      );
    }

    const imageBytes = await imageFile.arrayBuffer();
    if (imageBytes.byteLength > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image is too large. Maximum size is 5MB." },
        { status: 400 }
      );
    }

    const imageBuffer = Buffer.from(imageBytes);
    const predictionId = randomUUID();

    // ─── Step 2: Resize Image ───────────────────
    console.log(`[${predictionId}] Step 2: Resizing image...`);
    const resized = await resizeImage(imageBuffer);
    console.log(`[${predictionId}] Resized to ${resized.width}x${resized.height}`);

    // Save original (resized) image to disk
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(path.join(uploadsDir, "originals"), { recursive: true });
    await mkdir(path.join(uploadsDir, "cropped"), { recursive: true });

    const originalFilename = `${predictionId}.jpg`;
    const originalPath = path.join(uploadsDir, "originals", originalFilename);
    await writeFile(originalPath, resized.buffer);
    const originalImageUrl = `/uploads/originals/${originalFilename}`;

    // ─── Step 3: YOLO Detection & Cropping ──────
    console.log(`[${predictionId}] Step 3: YOLO detection...`);
    const yoloResult = await detectAndCropCat(resized.buffer);

    if (!yoloResult.success) {
      // Save to DB with no AI result (for analytics)
      await prisma.prediction.create({
        data: {
          id: predictionId,
          cat_name: catName,
          breed,
          age_category: ageCategory,
          gender,
          original_image_url: originalImageUrl,
          cropped_image_url: null,
          estimated_weight_kg: null,
          confidence_percentage: null,
          reasoning: `Detection failed: ${yoloResult.error}`,
        },
      });

      return NextResponse.json(
        {
          error: yoloResult.error,
          prediction_id: predictionId,
        },
        { status: 422 }
      );
    }

    // Save cropped image to disk
    const croppedFilename = `${predictionId}_cropped.jpg`;
    const croppedPath = path.join(uploadsDir, "cropped", croppedFilename);
    await writeFile(croppedPath, yoloResult.croppedBuffer);
    const croppedImageUrl = `/uploads/cropped/${croppedFilename}`;
    console.log(`[${predictionId}] Cat detected. Cropped image saved.`);

    // ─── Step 4: Gemini Weight Estimation ───────
    console.log(`[${predictionId}] Step 4: Gemini weight estimation...`);
    let geminiResult;
    try {
      geminiResult = await estimateCatWeight(yoloResult.croppedBuffer, {
        breed,
        age_category: ageCategory,
        gender,
      });
      console.log(
        `[${predictionId}] Gemini result: ${geminiResult.estimated_weight_kg}kg ` +
        `(${geminiResult.confidence_percentage}% confidence)`
      );
    } catch (geminiError) {
      console.error(`[${predictionId}] Gemini API error:`, geminiError);
      return NextResponse.json(
        {
          error: "AI weight estimation failed. Please try again.",
          prediction_id: predictionId,
        },
        { status: 500 }
      );
    }

    // ─── Step 5: Save to Database ───────────────
    console.log(`[${predictionId}] Step 5: Saving to database...`);
    const prediction = await prisma.prediction.create({
      data: {
        id: predictionId,
        cat_name: catName,
        breed,
        age_category: ageCategory,
        gender,
        original_image_url: originalImageUrl,
        cropped_image_url: croppedImageUrl,
        estimated_weight_kg: geminiResult.estimated_weight_kg,
        confidence_percentage: geminiResult.confidence_percentage,
        reasoning: geminiResult.reasoning,
      },
    });

    // ─── Step 6: Return Result ──────────────────
    console.log(`[${predictionId}] ✅ Pipeline complete!`);
    return NextResponse.json({
      success: true,
      prediction: {
        id: prediction.id,
        cat_name: prediction.cat_name,
        breed: prediction.breed,
        age_category: prediction.age_category,
        gender: prediction.gender,
        original_image_url: prediction.original_image_url,
        cropped_image_url: prediction.cropped_image_url,
        estimated_weight_kg: prediction.estimated_weight_kg,
        confidence_percentage: prediction.confidence_percentage,
        reasoning: prediction.reasoning,
        created_at: prediction.created_at,
      },
    });
  } catch (error) {
    console.error("Prediction pipeline error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
