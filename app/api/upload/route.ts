import { NextRequest, NextResponse } from "next/server";
import { saveUploadedFile, validateVideoFile } from "@/lib/video-processor";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    // Parse form data
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    // Check if file exists
    if (!file) {
      return NextResponse.json(
        {
          error: "No file provided",
          code: "NO_FILE",
        },
        { status: 400 }
      );
    }

    // Validate file
    const validationError = validateVideoFile(file);
    if (validationError) {
      return NextResponse.json(
        {
          error: validationError.message,
          code: validationError.code,
        },
        { status: 400 }
      );
    }

    // Save file
    const result = await saveUploadedFile(file);

    // Return success response
    return NextResponse.json(
      {
        videoId: result.videoId,
        fileName: result.fileName,
        fileSize: result.fileSize,
        uploadedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Upload error:", error);

    // Handle specific error types
    if (error instanceof Error) {
      // Check if it's a validation error
      if (error.message.includes("exceeds") || error.message.includes("Invalid")) {
        return NextResponse.json(
          {
            error: error.message,
            code: error.message.includes("exceeds")
              ? "FILE_TOO_LARGE"
              : "INVALID_FILE_TYPE",
          },
          { status: 400 }
        );
      }

      // Handle file system errors
      if (error.message.includes("ENOENT") || error.message.includes("EACCES")) {
        return NextResponse.json(
          {
            error: "Failed to save file. Please try again.",
            code: "SAVE_ERROR",
          },
          { status: 500 }
        );
      }
    }

    // Generic error response
    return NextResponse.json(
      {
        error: "An unexpected error occurred during upload",
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}

