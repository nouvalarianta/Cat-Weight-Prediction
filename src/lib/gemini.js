// =============================================
// Gemini API Client — Weight Estimation
// Uses the Gemini Multimodal API with structured
// prompt to estimate cat weight from image + metadata
// =============================================

import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// System instruction as per PRD specification
const SYSTEM_INSTRUCTION = `You are a veterinary AI assistant. Your task is to estimate the weight of a cat based on the provided cropped image and metadata.

Consider the body condition score, muscle tone, and breed-specific density when making your estimation.

You MUST respond ONLY in valid JSON format without markdown blocks.
Required JSON schema:
{
  "estimated_weight_kg": <float>,
  "confidence_percentage": <integer 1-100>,
  "reasoning": "<string>"
}`;

/**
 * Estimate cat weight using Gemini Multimodal API.
 * 
 * @param {Buffer} croppedImageBuffer - Cropped cat image (JPEG)
 * @param {Object} metadata - Cat metadata
 * @param {string} metadata.breed - Cat breed
 * @param {string} metadata.age_category - 'Kitten', 'Adult', or 'Senior'
 * @param {string} metadata.gender - 'Male' or 'Female'
 * @returns {Promise<{estimated_weight_kg: number, confidence_percentage: number, reasoning: string}>}
 */
export async function estimateCatWeight(croppedImageBuffer, metadata) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: SYSTEM_INSTRUCTION,
  });

  // Build the user prompt with metadata
  const userPrompt = `Analyze this cropped image of a cat and estimate its weight.

Metadata:
- Breed: ${metadata.breed}
- Age Category: ${metadata.age_category}
- Gender: ${metadata.gender}

Based on the visual cues from the image (body size, proportions, body condition score) and the metadata above, provide your weight estimation.`;

  // Convert image buffer to base64 for Gemini API
  const imageBase64 = croppedImageBuffer.toString("base64");

  const result = await model.generateContent([
    userPrompt,
    {
      inlineData: {
        mimeType: "image/jpeg",
        data: imageBase64,
      },
    },
  ]);

  const responseText = result.response.text();

  // Parse JSON from response (handle possible markdown code blocks)
  let parsed;
  try {
    // Try direct JSON parse first
    parsed = JSON.parse(responseText);
  } catch {
    // Try extracting JSON from markdown code block
    const jsonMatch = responseText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[1].trim());
    } else {
      // Try finding JSON object in the response
      const objectMatch = responseText.match(/\{[\s\S]*\}/);
      if (objectMatch) {
        parsed = JSON.parse(objectMatch[0]);
      } else {
        throw new Error(`Failed to parse Gemini response as JSON: ${responseText}`);
      }
    }
  }

  // Validate response structure
  if (
    typeof parsed.estimated_weight_kg !== "number" ||
    typeof parsed.confidence_percentage !== "number" ||
    typeof parsed.reasoning !== "string"
  ) {
    throw new Error(`Invalid Gemini response structure: ${JSON.stringify(parsed)}`);
  }

  return {
    estimated_weight_kg: Math.round(parsed.estimated_weight_kg * 100) / 100,
    confidence_percentage: Math.min(100, Math.max(1, Math.round(parsed.confidence_percentage))),
    reasoning: parsed.reasoning,
  };
}
