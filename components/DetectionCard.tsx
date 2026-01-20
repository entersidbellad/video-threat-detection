"use client";

import Image from "next/image";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Clock, AlertTriangle, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Detection, ThreatLevel } from "@/types";

interface DetectionCardProps {
  detection: Detection;
  onViewClick: () => void;
  onAlertClick: () => void;
  thumbnailUrl?: string;
}

const THREAT_COLORS: Record<ThreatLevel, { bg: string; text: string; border: string }> = {
  low: {
    bg: "bg-[#eab308]/20",
    text: "text-[#eab308]",
    border: "border-[#eab308]/50",
  },
  medium: {
    bg: "bg-[#f97316]/20",
    text: "text-[#f97316]",
    border: "border-[#f97316]/50",
  },
  high: {
    bg: "bg-[#ef4444]/20",
    text: "text-[#ef4444]",
    border: "border-[#ef4444]/50",
  },
  critical: {
    bg: "bg-[#dc2626]/20",
    text: "text-[#dc2626]",
    border: "border-[#dc2626]/50",
  },
};

const formatTimestamp = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
};

const formatDetectionType = (type: string): string => {
  return type
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export function DetectionCard({
  detection,
  onViewClick,
  onAlertClick,
  thumbnailUrl,
}: DetectionCardProps) {
  const threatColors = THREAT_COLORS[detection.threat_level];

  return (
    <Card
      className={cn(
        "group relative overflow-hidden bg-[#1a1a1a]/80 backdrop-blur-sm border-[#262626]",
        "hover:border-[#3b82f6]/50 hover:bg-[#1a1a1a]/90",
        "transition-all duration-300 hover:shadow-lg hover:shadow-[#3b82f6]/10",
        "hover:-translate-y-1"
      )}
    >
      {/* Glassmorphism gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#3b82f6]/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      <CardContent className="p-6 relative z-10">
        {/* Header: Timestamp and Threat Badge */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#94a3b8]" />
            <span className="text-lg font-mono font-semibold text-[#f1f5f9]">
              {formatTimestamp(detection.timestamp)}
            </span>
          </div>
          <Badge
            className={cn(
              "border",
              threatColors.bg,
              threatColors.text,
              threatColors.border,
              "font-semibold capitalize"
            )}
          >
            {detection.threat_level}
          </Badge>
        </div>

        {/* Thumbnail (optional) */}
        {thumbnailUrl && (
          <div className="mb-4 rounded-lg overflow-hidden border border-[#262626]">
            <Image
              src={thumbnailUrl}
              alt={`Thumbnail at ${formatTimestamp(detection.timestamp)}`}
              width={400}
              height={128}
              className="w-full h-32 object-cover"
            />
          </div>
        )}

        {/* Type Badge */}
        <div className="mb-3">
          <Badge
            variant="outline"
            className="bg-[#262626]/50 border-[#3b82f6]/30 text-[#3b82f6] text-xs"
          >
            {formatDetectionType(detection.type)}
          </Badge>
        </div>

        {/* Action Description */}
        <div className="mb-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-[#94a3b8] mt-0.5 flex-shrink-0" />
            <p className="text-sm text-[#f1f5f9] leading-relaxed">
              {detection.action}
            </p>
          </div>
        </div>

        {/* Confidence with Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#94a3b8]">Confidence</span>
            <span className="text-[#f1f5f9] font-semibold">
              {detection.confidence}%
            </span>
          </div>
          <Progress
            value={detection.confidence}
            className="h-2 bg-[#262626]"
          />
        </div>
      </CardContent>

      <CardFooter className="p-6 pt-0 flex gap-3 relative z-10">
        <Button
          onClick={onViewClick}
          className="flex-1 bg-[#3b82f6] text-white hover:bg-[#2563eb] transition-all duration-200"
        >
          <Clock className="h-4 w-4 mr-2" />
          Jump to Time
        </Button>
        <Button
          onClick={onAlertClick}
          variant="outline"
          className="flex-1 border-[#262626] bg-[#1a1a1a] text-[#f1f5f9] hover:bg-[#262626] hover:border-[#3b82f6]/50 transition-all duration-200"
        >
          <Send className="h-4 w-4 mr-2" />
          Send Alert
        </Button>
      </CardFooter>
    </Card>
  );
}
