// =============================================
// /api/predictions/[id] — Get Single Prediction
// =============================================

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { unlink } from "fs/promises";
import path from "path";

export async function GET(request, { params }) {
  try {
    const { id } = await params;

    const prediction = await prisma.prediction.findUnique({
      where: { id },
    });

    if (!prediction) {
      return NextResponse.json(
        { error: "Prediction not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ prediction });
  } catch (error) {
    console.error("Failed to fetch prediction:", error);
    return NextResponse.json(
      { error: "Failed to fetch prediction." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // 1. Find the prediction to get image paths
    const prediction = await prisma.prediction.findUnique({
      where: { id },
    });

    if (!prediction) {
      return NextResponse.json({ error: "Prediction not found." }, { status: 404 });
    }

    // 2. Delete files from filesystem
    const uploadsDir = path.join(process.cwd(), "public");
    
    const fileDeletions = [];
    
    if (prediction.original_image_url) {
      const originalPath = path.join(uploadsDir, prediction.original_image_url);
      fileDeletions.push(unlink(originalPath).catch(err => console.error(`Failed to delete original: ${err.message}`)));
    }
    
    if (prediction.cropped_image_url) {
      const croppedPath = path.join(uploadsDir, prediction.cropped_image_url);
      fileDeletions.push(unlink(croppedPath).catch(err => console.error(`Failed to delete cropped: ${err.message}`)));
    }

    await Promise.all(fileDeletions);

    // 3. Delete from database
    await prisma.prediction.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "Prediction and associated files deleted." });
  } catch (error) {
    console.error("Failed to delete prediction:", error);
    return NextResponse.json(
      { error: "Failed to delete prediction." },
      { status: 500 }
    );
  }
}
