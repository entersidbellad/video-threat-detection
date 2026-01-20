import { randomUUID } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const ACCEPTED_MIME_TYPES = [
  "video/mp4",
  "video/quicktime", // .mov
  "video/x-msvideo", // .avi
  "video/x-ms-wmv", // .wmv
];

const ACCEPTED_EXTENSIONS = [".mp4", ".mov", ".avi", ".wmv"];

export interface SaveFileResult {
  videoId: string;
  path: string;
  fileName: string;
  fileSize: number;
}

export interface ValidationError {
  code: string;
  message: string;
}

/**
 * Validates a video file
 */
export function validateVideoFile(file: File): ValidationError | null {
  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    return {
      code: "FILE_TOO_LARGE",
      message: `File size exceeds 100MB limit. Current size: ${(file.size / (1024 * 1024)).toFixed(2)}MB`,
    };
  }

  // Check MIME type
  if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
    // Fallback: check file extension
    const extension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();
    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      return {
        code: "INVALID_FILE_TYPE",
        message: `Invalid file type. Accepted formats: ${ACCEPTED_EXTENSIONS.join(", ")}`,
      };
    }
  }

  return null;
}

/**
 * Gets file extension from filename or MIME type
 */
function getFileExtension(fileName: string, mimeType: string): string {
  // Try to get extension from filename
  const fileNameExt = fileName.substring(fileName.lastIndexOf("."));
  if (fileNameExt && ACCEPTED_EXTENSIONS.includes(fileNameExt.toLowerCase())) {
    return fileNameExt.toLowerCase();
  }

  // Fallback to MIME type mapping
  const mimeToExt: Record<string, string> = {
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/x-msvideo": ".avi",
    "video/x-ms-wmv": ".wmv",
  };

  return mimeToExt[mimeType] || ".mp4";
}

/**
 * Saves an uploaded video file to the /tmp directory
 */
export async function saveUploadedFile(
  file: File
): Promise<SaveFileResult> {
  // Validate file
  const validationError = validateVideoFile(file);
  if (validationError) {
    throw new Error(validationError.message);
  }

  // Generate unique ID
  const videoId = randomUUID();

  // Get file extension
  const extension = getFileExtension(file.name, file.type);
  const fileName = `${videoId}${extension}`;

  // Ensure /tmp directory exists
  const tmpDir = join(process.cwd(), "tmp");
  if (!existsSync(tmpDir)) {
    await mkdir(tmpDir, { recursive: true });
  }

  // Save file
  const filePath = join(tmpDir, fileName);

  // Convert File to Buffer
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  await writeFile(filePath, buffer);

  return {
    videoId,
    path: filePath,
    fileName,
    fileSize: file.size,
  };
}

