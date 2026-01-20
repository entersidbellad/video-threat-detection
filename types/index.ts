/**
 * Threat level classification
 */
export type ThreatLevel = "low" | "medium" | "high" | "critical";

/**
 * Detection type classification
 */
export type DetectionType =
  | "person"
  | "object"
  | "activity"
  | "gesture"
  | "suspicious_activity"
  | "weapon"
  | "tool"
  | "bag"
  | "other";

/**
 * Individual detection from video analysis
 */
export interface Detection {
  timestamp: number; // Time in seconds from video start
  type: DetectionType;
  action: string; // Description of the action/behavior
  confidence: number; // 0-100 confidence score
  threat_level: ThreatLevel;
}

/**
 * Complete video analysis result from Gemini
 */
export interface VideoAnalysis {
  detections: Detection[];
  summary: string;
  threat_score: number; // 0-100 overall threat score
}

/**
 * Error response structure
 */
export interface GeminiError {
  code: string;
  message: string;
  details?: unknown;
}
