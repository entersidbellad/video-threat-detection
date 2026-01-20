"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VideoAnalysis, Detection, ThreatLevel } from "@/types";

interface VideoTranscriptProps {
  analysis: VideoAnalysis;
  currentTime: number;
  onSeekToTime: (time: number) => void;
}

const THREAT_COLORS: Record<ThreatLevel, string> = {
  low: "#eab308",
  medium: "#f97316",
  high: "#ef4444",
  critical: "#dc2626",
};

const formatTimestamp = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
};

const formatType = (type: string): string => {
  return type
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export function VideoTranscript({
  analysis,
  currentTime,
  onSeekToTime,
}: VideoTranscriptProps) {
  // Sort detections by timestamp
  const sortedDetections = [...analysis.detections].sort(
    (a, b) => a.timestamp - b.timestamp
  );

  // Check if a detection is currently active
  const isActive = (detection: Detection): boolean => {
    return (
      currentTime >= detection.timestamp - 2 &&
      currentTime <= detection.timestamp + 2
    );
  };

  return (
    <Card className="bg-[#1a1a1a] border-[#262626]">
      <CardHeader>
        <CardTitle className="text-xl font-semibold text-[#f1f5f9] flex items-center gap-2">
          <FileText className="h-5 w-5 text-[#3b82f6]" />
          Video Transcript
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Section */}
        {analysis.summary && (
          <div>
            <h3 className="text-sm font-semibold text-[#94a3b8] mb-2 uppercase tracking-wide">
              Summary
            </h3>
            <p className="text-sm text-[#f1f5f9] leading-relaxed bg-[#262626]/50 rounded-lg p-4">
              {analysis.summary}
            </p>
          </div>
        )}

        {/* Timeline Transcript */}
        <div>
          <h3 className="text-sm font-semibold text-[#94a3b8] mb-4 uppercase tracking-wide">
            Timeline Transcript
          </h3>
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-3">
              {sortedDetections.map((detection, index) => {
                const active = isActive(detection);
                return (
                  <div
                    key={index}
                    className={cn(
                      "group relative rounded-lg border p-4 transition-all duration-200 cursor-pointer",
                      active
                        ? "bg-[#3b82f6]/10 border-[#3b82f6]/50 shadow-lg shadow-[#3b82f6]/10"
                        : "bg-[#262626]/50 border-[#262626] hover:bg-[#262626] hover:border-[#3b82f6]/30"
                    )}
                    onClick={() => onSeekToTime(detection.timestamp)}
                  >
                    {/* Timestamp and Type */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#94a3b8]" />
                        <span className="text-sm font-mono font-semibold text-[#f1f5f9]">
                          {formatTimestamp(detection.timestamp)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className="bg-[#262626]/50 border-[#3b82f6]/30 text-[#3b82f6] text-xs"
                        >
                          {formatType(detection.type)}
                        </Badge>
                        <div
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: THREAT_COLORS[detection.threat_level],
                          }}
                        />
                      </div>
                    </div>

                    {/* Action/Description */}
                    <p
                      className={cn(
                        "text-sm leading-relaxed",
                        active ? "text-[#f1f5f9]" : "text-[#cbd5e1]"
                      )}
                    >
                      {detection.action}
                    </p>

                    {/* Confidence and Threat Level */}
                    <div className="flex items-center gap-3 mt-2 text-xs text-[#94a3b8]">
                      <span>Confidence: {detection.confidence}%</span>
                      <span className="capitalize">
                        Threat: {detection.threat_level}
                      </span>
                    </div>

                    {/* Active Indicator */}
                    {active && (
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#3b82f6] rounded-l-lg" />
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  );
}

