import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { writeFile } from "fs/promises";
import { join } from "path";
import { analyzeVideo } from "@/lib/openai";
import { handleOpenAIError } from "@/lib/openai";
import { notifyAgent } from "@/lib/notifications";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    // Parse form data
    const formData = await request.formData();
    const videoFile = formData.get("video") as File | null;
    const chunkId = formData.get("chunkId") as string;

    if (!videoFile) {
      return NextResponse.json(
        { error: "No video file provided", code: "NO_VIDEO" },
        { status: 400 }
      );
    }

    if (!chunkId) {
      return NextResponse.json(
        { error: "No chunk ID provided", code: "NO_CHUNK_ID" },
        { status: 400 }
      );
    }

    // Generate unique filename for temporary storage
    const tempFileName = `live-${chunkId}-${randomUUID()}.mp4`;
    const tempDir = join(process.cwd(), "tmp");

    // Ensure tmp directory exists
    try {
      await writeFile(join(tempDir, ".gitkeep"), "");
    } catch {
      // Directory exists or will be created
    }

    const tempFilePath = join(tempDir, tempFileName);

    // Convert File to Buffer and save temporarily
    const arrayBuffer = await videoFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await writeFile(tempFilePath, buffer);

    try {
      // Analyze the video chunk with more frequent frames for live processing
      const analysis = await analyzeVideo(tempFilePath, 1); // 1 second intervals for live chunks

      // Trigger notifications for threats
      notifyAgent(analysis.detections).catch((err: unknown) =>
        console.error("Notification error:", err)
      );

      // Clean up temporary file
      try {
        const { unlink } = await import("fs/promises");
        await unlink(tempFilePath);
      } catch (cleanupError) {
        console.warn("Failed to clean up temp file:", cleanupError);
      }

      // Return analysis result
      return NextResponse.json(
        {
          chunkId,
          analysis,
          detections: analysis.detections,
          threat_score: analysis.threat_score,
          summary: analysis.summary,
        },
        { status: 200 }
      );

    } catch (analysisError) {
      // Clean up on analysis error
      try {
        const { unlink } = await import("fs/promises");
        await unlink(tempFilePath);
      } catch (cleanupError) {
        console.warn("Failed to clean up temp file:", cleanupError);
      }
      throw analysisError;
    }

  } catch (error) {
    console.error("Live analysis error:", error);

    const openaiError = handleOpenAIError(error);

    return NextResponse.json(
      {
        error: openaiError.message,
        code: openaiError.code,
      },
      { status: 500 }
    );
  }
}
