// =============================================
// /api/predictions — Admin: Get All Predictions
// =============================================

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    // Pagination
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const skip = (page - 1) * limit;

    // Filters
    const breed = searchParams.get("breed");
    const ageCategory = searchParams.get("age_category");
    const gender = searchParams.get("gender");

    // Build where clause
    const where = {};
    if (breed) where.breed = { contains: breed, mode: "insensitive" };
    if (ageCategory) where.age_category = ageCategory;
    if (gender) where.gender = gender;

    // Fetch predictions + count
    const [predictions, total] = await Promise.all([
      prisma.prediction.findMany({
        where,
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
      }),
      prisma.prediction.count({ where }),
    ]);

    // Summary stats
    const stats = await prisma.prediction.aggregate({
      _count: { id: true },
      _avg: { estimated_weight_kg: true },
    });

    return NextResponse.json({
      predictions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        totalPredictions: stats._count.id,
        averageWeight: stats._avg.estimated_weight_kg
          ? Math.round(stats._avg.estimated_weight_kg * 100) / 100
          : 0,
      },
    });
  } catch (error) {
    console.error("Failed to fetch predictions:", error);
    return NextResponse.json(
      { error: "Failed to fetch predictions." },
      { status: 500 }
    );
  }
}
