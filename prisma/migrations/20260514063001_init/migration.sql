-- CreateEnum
CREATE TYPE "AgeCategory" AS ENUM ('Kitten', 'Adult', 'Senior');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('Male', 'Female');

-- CreateTable
CREATE TABLE "admins" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "predictions" (
    "id" TEXT NOT NULL,
    "cat_name" TEXT NOT NULL,
    "breed" TEXT NOT NULL,
    "age_category" "AgeCategory" NOT NULL,
    "gender" "Gender" NOT NULL,
    "original_image_url" TEXT NOT NULL,
    "cropped_image_url" TEXT,
    "estimated_weight_kg" DOUBLE PRECISION,
    "confidence_percentage" INTEGER,
    "reasoning" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "predictions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admins_email_key" ON "admins"("email");
