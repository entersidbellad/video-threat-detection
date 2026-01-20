import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ videoId: string }> }
) {
  try {
    const { videoId } = await params;

    if (!videoId) {
      return NextResponse.json(
        { error: "Video ID is required" },
        { status: 400 }
      );
    }

    // Find video file in tmp directory
    const tmpDir = join(process.cwd(), "tmp");
    const possibleExtensions = [".mp4", ".mov", ".avi", ".wmv"];
    let videoPath: string | null = null;
    let mimeType: string = "video/mp4";

    for (const ext of possibleExtensions) {
      const filePath = join(tmpDir, `${videoId}${ext}`);
      if (existsSync(filePath)) {
        videoPath = filePath;
        // Set appropriate MIME type
        if (ext === ".mp4") mimeType = "video/mp4";
        else if (ext === ".mov") mimeType = "video/quicktime";
        else if (ext === ".avi") mimeType = "video/x-msvideo";
        else if (ext === ".wmv") mimeType = "video/x-ms-wmv";
        break;
      }
    }

    if (!videoPath) {
      return NextResponse.json(
        { error: "Video file not found" },
        { status: 404 }
      );
    }

    // Read and return video file
    const videoBuffer = await readFile(videoPath);

    return new NextResponse(videoBuffer, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Length": videoBuffer.length.toString(),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Video serving error:", error);
    return NextResponse.json(
      { error: "Failed to serve video" },
      { status: 500 }
    );
  }
}

