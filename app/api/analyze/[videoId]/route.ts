import { NextRequest, NextResponse } from "next/server";
import { join } from "path";
import { existsSync } from "fs";
import { analyzeVideo } from "@/lib/openai";
import { handleOpenAIError } from "@/lib/openai";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ videoId: string }> }
) {
  try {
    const { videoId } = await params;

    if (!videoId) {
      return NextResponse.json(
        { error: "Video ID is required", code: "MISSING_VIDEO_ID" },
        { status: 400 }
      );
    }

    // Find video file in tmp directory
    const tmpDir = join(process.cwd(), "tmp");
    const possibleExtensions = [".mp4", ".mov", ".avi", ".wmv"];
    let videoPath: string | null = null;

    for (const ext of possibleExtensions) {
      const filePath = join(tmpDir, `${videoId}${ext}`);
      if (existsSync(filePath)) {
        videoPath = filePath;
        break;
      }
    }

    if (!videoPath) {
      return NextResponse.json(
        { error: "Video file not found", code: "VIDEO_NOT_FOUND" },
        { status: 404 }
      );
    }

    // Analyze video
    console.log(`Starting analysis for video: ${videoId}`);
    const analysis = await analyzeVideo(videoPath);
    console.log(`Analysis completed for video: ${videoId}, found ${analysis.detections.length} detections`);

    // Return analysis result
    return NextResponse.json(
      {
        videoId,
        videoPath: `/tmp/${videoId}`,
        analysis,
        success: true,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Analysis error:", error);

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
