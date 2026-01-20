"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Upload, FileVideo, X, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB in bytes
const ACCEPTED_FILE_TYPES = [".mp4", ".mov", ".avi"];
const ACCEPTED_MIME_TYPES = ["video/mp4", "video/quicktime", "video/x-msvideo"];

interface UploadedFile {
  file: File;
  name: string;
  size: number;
}

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const validateFile = useCallback((file: File): string | null => {
    // Check file type
    const fileExtension = "." + file.name.split(".").pop()?.toLowerCase();
    const isValidType =
      ACCEPTED_FILE_TYPES.includes(fileExtension) ||
      ACCEPTED_MIME_TYPES.includes(file.type);

    if (!isValidType) {
      return `Invalid file type. Please upload ${ACCEPTED_FILE_TYPES.join(", ")} files.`;
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return `File size exceeds 100MB limit. Current size: ${formatFileSize(
        file.size
      )}`;
    }

    return null;
  }, []);

  const handleFileSelect = useCallback(
    (selectedFile: File) => {
      const error = validateFile(selectedFile);
      if (error) {
        alert(error);
        return;
      }

      setFile({
        file: selectedFile,
        name: selectedFile.name,
        size: selectedFile.size,
      });
      setUploadProgress(0);
    },
    [validateFile]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      handleFileSelect(selectedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveFile = () => {
    setFile(null);
    setUploadProgress(0);
    setIsUploading(false);
    setIsAnalyzing(false);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;

    try {
      setIsUploading(true);
      setIsAnalyzing(false);
      setError(null);
      setUploadProgress(0);

      // Upload file with progress tracking
      const formData = new FormData();
      formData.append("file", file.file);

      const xhr = new XMLHttpRequest();
      
      // Track upload progress
      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable) {
          const percentComplete = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(percentComplete);
        }
      });

      const uploadPromise = new Promise<{ videoId: string }>((resolve, reject) => {
        xhr.addEventListener("load", () => {
          if (xhr.status === 200) {
            try {
              const data = JSON.parse(xhr.responseText);
              resolve(data);
            } catch {
              reject(new Error("Failed to parse response"));
            }
          } else {
            try {
              const errorData = JSON.parse(xhr.responseText);
              reject(new Error(errorData.error || "Upload failed"));
            } catch {
              reject(new Error("Upload failed"));
            }
          }
        });

        xhr.addEventListener("error", () => {
          reject(new Error("Network error during upload"));
        });

        xhr.open("POST", "/api/upload");
        xhr.send(formData);
      });

      const uploadData = await uploadPromise;
      setUploadProgress(100);
      setIsUploading(false);

      // Start analysis
      setIsAnalyzing(true);
      const analyzeResponse = await fetch(`/api/analyze/${uploadData.videoId}`);

      if (!analyzeResponse.ok) {
        const errorData = await analyzeResponse.json();
        throw new Error(errorData.error || "Analysis failed");
      }

      // Redirect to results page
      router.push(`/results/${uploadData.videoId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
      setIsUploading(false);
      setIsAnalyzing(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f1f5f9]">
      <div className="mx-auto max-w-4xl px-6 py-12 lg:px-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-[#f1f5f9]">
            Upload Video
          </h1>
          <p className="mt-2 text-lg text-[#94a3b8]">
            Upload a video file for threat detection analysis
          </p>
        </div>

        <Card className="bg-[#1a1a1a] border-[#262626] p-8">
          {/* Drag and Drop Area */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleClick}
            className={cn(
              "relative cursor-pointer rounded-lg border-2 border-dashed transition-colors duration-200",
              isDragging
                ? "border-[#3b82f6] bg-[#3b82f6]/5"
                : "border-[#262626] hover:border-[#3b82f6]/50 hover:bg-[#1a1a1a]",
              file && "border-[#262626] cursor-default"
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_FILE_TYPES.join(",")}
              onChange={handleFileInputChange}
              className="hidden"
            />

            {!file ? (
              <div className="flex flex-col items-center justify-center py-12 px-6">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#3b82f6]/10">
                  <Upload className="h-8 w-8 text-[#3b82f6]" />
                </div>
                <p className="mb-2 text-lg font-semibold text-[#f1f5f9]">
                  Click to upload or drag and drop
                </p>
                <p className="text-sm text-[#94a3b8]">
                  {ACCEPTED_FILE_TYPES.join(", ").toUpperCase()} (max 100MB)
                </p>
              </div>
            ) : (
              <div className="py-6 px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#3b82f6]/10">
                      <FileVideo className="h-6 w-6 text-[#3b82f6]" />
                    </div>
                    <div>
                      <p className="font-medium text-[#f1f5f9]">{file.name}</p>
                      <p className="text-sm text-[#94a3b8]">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile();
                    }}
                    className="rounded-lg p-2 text-[#94a3b8] hover:bg-[#262626] hover:text-[#f1f5f9] transition-colors"
                    aria-label="Remove file"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Upload Progress */}
          {(isUploading || isAnalyzing) && (
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="text-[#94a3b8]">
                  {isUploading ? "Uploading..." : "Analyzing video..."}
                </span>
                <span className="text-[#f1f5f9]">
                  {isUploading ? `${uploadProgress}%` : "Processing..."}
                </span>
              </div>
              <Progress
                value={isUploading ? uploadProgress : 100}
                className="h-2 bg-[#262626]"
              />
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-6 flex items-center gap-2 text-sm text-[#ef4444] bg-[#ef4444]/10 border border-[#ef4444]/50 rounded-lg p-3">
              <X className="h-4 w-4" />
              <span>{error}</span>
            </div>
          )}

          {/* File Uploaded Success */}
          {file && !isUploading && !isAnalyzing && uploadProgress === 100 && !error && (
            <div className="mt-6 flex items-center gap-2 text-sm text-[#3b82f6]">
              <CheckCircle2 className="h-4 w-4" />
              <span>File uploaded successfully</span>
            </div>
          )}

          {/* Analyze Button */}
          <div className="mt-8 flex justify-end">
            <Button
              onClick={handleAnalyze}
              disabled={!file || isUploading || isAnalyzing}
              className="bg-[#3b82f6] text-white hover:bg-[#2563eb] disabled:opacity-50 disabled:cursor-not-allowed px-8"
              size="lg"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : isUploading ? (
                "Uploading..."
              ) : (
                "Analyze Video"
              )}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
