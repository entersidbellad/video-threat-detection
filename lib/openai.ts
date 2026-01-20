import OpenAI from "openai";
import { readFile, unlink } from "fs/promises";
import { existsSync, statSync } from "fs";
import { spawn } from "child_process";
import ffmpeg from "ffmpeg-static";
import type { VideoAnalysis, Detection, GeminiError } from "@/types";

const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

/**
 * Initialize OpenAI client
 */
function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not set in environment variables"
    );
  }

  return new OpenAI({
    apiKey: apiKey,
  });
}

/**
 * Sleep utility for retries
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Extract frames from video at regular intervals
 */
async function extractFrames(videoPath: string, frameInterval: number = 2): Promise<string[]> {
  const framePaths: string[] = [];
  const tempDir = "/tmp";

  try {
    // Get video duration first
    const durationProcess = spawn(ffmpeg!, [
      "-i", videoPath,
      "-f", "null",
      "-"
    ]);

    let duration = 0;
    let durationOutput = "";

    durationProcess.stderr.on("data", (data) => {
      durationOutput += data.toString();
    });

    await new Promise<void>((resolve) => {
      durationProcess.on("close", (code) => {
        if (code === 0) {
          // Extract duration from output
          const durationMatch = durationOutput.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
          if (durationMatch) {
            const hours = parseInt(durationMatch[1]);
            const minutes = parseInt(durationMatch[2]);
            const seconds = parseFloat(durationMatch[3]);
            duration = hours * 3600 + minutes * 60 + seconds;
          }
          resolve();
        } else {
          throw new Error("Failed to get video duration");
        }
      });
    });

    console.log(`Video duration: ${duration} seconds`);

    // Extract frames at intervals (limit to first 30 seconds for testing)
    const maxFrames = Math.min(15, Math.ceil(duration / frameInterval)); // Max 15 frames
    for (let i = 0; i < maxFrames; i++) {
      const time = i * frameInterval;
      const framePath = `${tempDir}/frame-${Date.now()}-${i}.jpg`;

      const extractProcess = spawn(ffmpeg!, [
        "-ss", time.toString(),
        "-i", videoPath,
        "-frames:v", "1",
        "-q:v", "3", // Good quality JPEG
        "-f", "image2",
        framePath
      ]);

      await new Promise<void>((resolve) => {
        extractProcess.on("close", (code) => {
          if (code === 0) {
            // Verify the frame was created and has content
            try {
              const stats = statSync(framePath);
              if (stats.size > 1000) { // At least 1KB
                framePaths.push(framePath);
                console.log(`Extracted frame ${i + 1}/${maxFrames} at ${time}s (${stats.size} bytes)`);
                resolve();
              } else {
                unlink(framePath).catch(() => {});
                console.warn(`Frame at ${time}s too small (${stats.size} bytes), skipping`);
                resolve(); // Continue with next frame
              }
            } catch (statError) {
              console.warn(`Failed to verify frame at ${time}s:`, statError);
              unlink(framePath).catch(() => {});
              resolve(); // Continue with next frame
            }
          } else {
            console.warn(`FFmpeg failed for frame at ${time}s with code ${code}`);
            resolve(); // Continue with next frame
          }
        });
      });
    }

    console.log(`Successfully extracted ${framePaths.length} frames`);
    return framePaths;
  } catch (error) {
    console.error("Frame extraction error:", error);
    // Clean up any extracted frames on error
    await Promise.all(framePaths.map(path => unlink(path).catch(() => {})));
    throw error;
  }
}

/**
 * Analyze a single frame using OpenAI GPT-4 Vision with retry logic
 */
async function analyzeFrame(framePath: string, timestamp: number): Promise<Detection[]> {
  // Validate frame file exists and is readable
  try {
    const stats = statSync(framePath);
    if (stats.size < 1000) {
      console.warn(`Frame file too small (${stats.size} bytes), skipping analysis`);
      return [];
    }
  } catch (error) {
    console.warn(`Cannot access frame file ${framePath}:`, error);
    return [];
  }

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const client = getOpenAIClient();

      // Read frame file as base64
      const frameData = await readFile(framePath);
      const frameBase64 = frameData.toString("base64");

      // Verify base64 is valid
      if (!frameBase64 || frameBase64.length < 1000) {
        throw new Error("Invalid base64 data generated from frame");
      }

      console.log(`Analyzing frame at ${timestamp}s (attempt ${attempt}/${MAX_RETRIES})`);

      // Construct the prompt for frame analysis
      const prompt = `Analyze this image from a security video and identify all visible objects, people, and potential security threats. Be specific and detailed.

Return ONLY valid JSON in this exact format:
{
  "detections": [
    {
      "type": "person",
      "action": "Person walking with backpack",
      "confidence": 85,
      "threat_level": "low"
    },
    {
      "type": "object",
      "action": "Black backpack visible",
      "confidence": 90,
      "threat_level": "medium"
    }
  ]
}

Types: "person", "object", "weapon", "suspicious_activity", "bag", "tool", "vehicle", "other"
Threat levels: "low", "medium", "high", "critical"

Focus on security-relevant items and behaviors. If nothing concerning, still identify normal objects and people.`;

      // Generate content with frame using GPT-4 Vision
      const response = await client.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${frameBase64}`,
                },
              },
            ],
          },
        ],
        max_tokens: 800,
        temperature: 0.1,
      });

      const text = response.choices[0]?.message?.content;

      if (!text) {
        throw new Error("Empty response from OpenAI API");
      }

      console.log(`OpenAI response received (${text.length} chars)`);

      // Parse JSON response
      let jsonText = text.trim();

      // Remove markdown code blocks if present
      const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        jsonText = jsonMatch[1];
      }

      // Clean up any extra text before/after JSON
      const jsonStart = jsonText.indexOf('{');
      const jsonEnd = jsonText.lastIndexOf('}');
      if (jsonStart !== -1 && jsonEnd !== -1) {
        jsonText = jsonText.substring(jsonStart, jsonEnd + 1);
      }

      const parsed = JSON.parse(jsonText);

      if (!parsed.detections || !Array.isArray(parsed.detections)) {
        console.warn("Invalid response format, no detections array");
        return [];
      }

      // Add timestamps to detections
      const detections = parsed.detections.map((det: Record<string, unknown>) => ({
        timestamp,
        type: (det.type as string) || "other",
        action: String(det.action || ""),
        confidence: typeof det.confidence === "number" ? Math.max(0, Math.min(100, det.confidence)) : 50,
        threat_level: (det.threat_level as string) || "low",
      }));

      console.log(`Successfully analyzed frame: ${detections.length} detections`);
      return detections;

    } catch (error) {
      console.error(`OpenAI API call failed (attempt ${attempt}/${MAX_RETRIES}):`, error);

      if (attempt === MAX_RETRIES) {
        console.error("All retry attempts failed for frame analysis");
        return []; // Return empty detections instead of throwing
      }

      // Wait before retry
      await sleep(RETRY_DELAY * attempt);
    }
  }

  return [];
}



/**
 * Analyzes a video file by extracting frames and analyzing them with OpenAI GPT-4 Vision
 */
export async function analyzeVideo(
  videoPath: string,
  frameInterval: number = 2
): Promise<VideoAnalysis> {
  // Validate video file exists
  if (!existsSync(videoPath)) {
    throw new Error(`Video file not found: ${videoPath}`);
  }

  const framePaths: string[] = [];
  const allDetections: Detection[] = [];

  try {
    // Extract frames from the video
    console.log(`Extracting frames from video: ${videoPath}`);
    const extractedFrames = await extractFrames(videoPath, frameInterval);
    framePaths.push(...extractedFrames);
    console.log(`Extracted ${framePaths.length} frames`);

    if (framePaths.length === 0) {
      throw new Error("No frames could be extracted from the video");
    }

    // Analyze each frame
    for (let i = 0; i < framePaths.length; i++) {
      const framePath = framePaths[i];
      const timestamp = i * frameInterval;

      try {
        console.log(`Analyzing frame ${i + 1}/${framePaths.length} at ${timestamp}s`);
        const frameDetections = await analyzeFrame(framePath, timestamp);
        allDetections.push(...frameDetections);
      } catch (frameError) {
        console.warn(`Failed to analyze frame at ${timestamp}s:`, frameError);
        // Continue with other frames
      }
    }

    if (allDetections.length === 0) {
      throw new Error("No detections found in any frames");
    }

    // Generate summary and threat score
    const summary = generateVideoSummary(allDetections);
    const threatScore = calculateThreatScore(allDetections);

    return {
      detections: allDetections,
      summary,
      threat_score: threatScore,
    };

  } catch (error) {
    console.error("Video analysis error:", error);
    throw error;
  } finally {
    // Clean up extracted frames
    await Promise.all(framePaths.map(path => unlink(path).catch(() => {})));
  }
}

/**
 * Generate a summary of the video based on detections
 */
function generateVideoSummary(detections: Detection[]): string {
  if (detections.length === 0) {
    return "No significant activity detected in the video.";
  }

  const peopleCount = detections.filter(d => d.type === "person").length;
  const objectCount = detections.filter(d => d.type === "object").length;
  const highThreatCount = detections.filter(d => d.threat_level === "high" || d.threat_level === "critical").length;

  let summary = `Video analysis detected ${peopleCount} person-related activities and ${objectCount} objects. `;

  if (highThreatCount > 0) {
    summary += `${highThreatCount} potentially concerning activities were identified. `;
  }

  // Get most common actions
  const actions = detections.map(d => d.action).filter(a => a.length > 0);
  if (actions.length > 0) {
    const uniqueActions = [...new Set(actions)].slice(0, 3);
    summary += `Key activities include: ${uniqueActions.join(", ")}.`;
  }

  return summary;
}

/**
 * Calculate overall threat score based on detections
 */
function calculateThreatScore(detections: Detection[]): number {
  if (detections.length === 0) {
    return 0;
  }

  // Weight threat levels
  const threatWeights = {
    low: 10,
    medium: 40,
    high: 70,
    critical: 100,
  };

  const totalWeight = detections.reduce((sum, det) => {
    return sum + (threatWeights[det.threat_level] * (det.confidence / 100));
  }, 0);

  const averageThreat = totalWeight / detections.length;

  // Normalize to 0-100 scale
  return Math.min(100, Math.max(0, Math.round(averageThreat)));
}

/**
 * Helper function to handle OpenAI errors gracefully
 */
export function handleOpenAIError(error: unknown): GeminiError {
  if (error instanceof Error) {
    // Check for specific error types
    if (error.message.includes("OPENAI_API_KEY")) {
      return {
        code: "MISSING_API_KEY",
        message: "OpenAI API key is not configured",
      };
    }

    if (error.message.includes("not found")) {
      return {
        code: "FILE_NOT_FOUND",
        message: error.message,
      };
    }

    if (error.message.includes("parse") || error.message.includes("JSON")) {
      return {
        code: "PARSE_ERROR",
        message: "Failed to parse OpenAI response",
        details: error.message,
      };
    }

    if (error.message.includes("quota") || error.message.includes("rate limit")) {
      return {
        code: "RATE_LIMIT",
        message: "OpenAI API rate limit exceeded",
      };
    }

    if (error.message.includes("insufficient_quota")) {
      return {
        code: "INSUFFICIENT_QUOTA",
        message: "OpenAI API quota exceeded",
      };
    }

    return {
      code: "ANALYSIS_ERROR",
      message: error.message,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: "An unknown error occurred during video analysis",
    details: String(error),
  };
}
