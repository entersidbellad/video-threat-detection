"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Users, Package, Activity, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VideoAnalysis, DetectionType } from "@/types";

interface StatsSidebarProps {
  analysis: VideoAnalysis;
}

const getThreatColor = (score: number): string => {
  if (score >= 75) return "#ef4444"; // red
  if (score >= 50) return "#f97316"; // orange
  if (score >= 25) return "#eab308"; // yellow
  return "#3b82f6"; // blue (low threat)
};

const getThreatGradient = (score: number): string => {
  if (score >= 75) return "from-[#ef4444] to-[#dc2626]";
  if (score >= 50) return "from-[#f97316] to-[#ef4444]";
  if (score >= 25) return "from-[#eab308] to-[#f97316]";
  return "from-[#3b82f6] to-[#eab308]";
};

export function StatsSidebar({ analysis }: StatsSidebarProps) {
  const { detections, threat_score, summary } = analysis;

  // Breakdown by type
  const typeCounts = detections.reduce(
    (acc, det) => {
      acc[det.type] = (acc[det.type] || 0) + 1;
      return acc;
    },
    {} as Record<DetectionType, number>
  );

  // Get unique detected objects/actions
  const detectedObjects = Array.from(
    new Set(
      detections
        .filter((d) => d.type === "weapon" || d.type === "tool" || d.type === "bag")
        .map((d) => d.action)
    )
  );

  // Timeline summary (first and last detection times)
  const timestamps = detections.map((d) => d.timestamp).sort((a, b) => a - b);
  const firstDetection = timestamps[0] || 0;
  const lastDetection = timestamps[timestamps.length - 1] || 0;

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatType = (type: string): string => {
    return type
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <div className="space-y-4">
      {/* Threat Level Meter */}
      <Card className="bg-[#1a1a1a] border-[#262626]">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-[#f1f5f9] flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#3b82f6]" />
            Threat Level
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <span className="text-3xl font-bold" style={{ color: getThreatColor(threat_score) }}>
                {threat_score}
              </span>
              <span className="text-sm text-[#94a3b8]">/ 100</span>
            </div>
            <div className="relative h-4 bg-[#262626] rounded-full overflow-hidden">
              <div
                className={cn(
                  "absolute inset-0 bg-gradient-to-r rounded-full transition-all duration-500",
                  getThreatGradient(threat_score)
                )}
                style={{ width: `${threat_score}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Total Detections */}
      <Card className="bg-[#1a1a1a] border-[#262626]">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#94a3b8]">Total Detections</p>
              <p className="text-2xl font-bold text-[#f1f5f9]">{detections.length}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-[#3b82f6]/10 flex items-center justify-center">
              <Activity className="h-6 w-6 text-[#3b82f6]" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Breakdown by Type */}
      <Card className="bg-[#1a1a1a] border-[#262626]">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-[#f1f5f9] flex items-center gap-2">
            <Package className="h-5 w-5 text-[#3b82f6]" />
            Breakdown by Type
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Object.entries(typeCounts).map(([type, count]) => (
            <div key={type} className="flex items-center justify-between">
              <Badge variant="outline" className="bg-[#262626]/50 border-[#3b82f6]/30 text-[#3b82f6]">
                {formatType(type)}
              </Badge>
              <span className="text-lg font-semibold text-[#f1f5f9]">{count}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Detected Objects */}
      {detectedObjects.length > 0 && (
        <Card className="bg-[#1a1a1a] border-[#262626]">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-[#f1f5f9] flex items-center gap-2">
              <Users className="h-5 w-5 text-[#3b82f6]" />
              Detected Objects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {detectedObjects.map((obj, index) => (
                <div
                  key={index}
                  className="text-sm text-[#f1f5f9] bg-[#262626]/50 rounded px-3 py-2"
                >
                  {obj}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Timeline Summary */}
      <Card className="bg-[#1a1a1a] border-[#262626]">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-[#f1f5f9] flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#3b82f6]" />
            Timeline Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#94a3b8]">First Detection</span>
            <span className="text-sm font-mono font-semibold text-[#f1f5f9]">
              {formatTime(firstDetection)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#94a3b8]">Last Detection</span>
            <span className="text-sm font-mono font-semibold text-[#f1f5f9]">
              {formatTime(lastDetection)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#94a3b8]">Duration</span>
            <span className="text-sm font-mono font-semibold text-[#f1f5f9]">
              {formatTime(lastDetection - firstDetection)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      {summary && (
        <Card className="bg-[#1a1a1a] border-[#262626]">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-[#f1f5f9]">
              Analysis Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#94a3b8] leading-relaxed">{summary}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
