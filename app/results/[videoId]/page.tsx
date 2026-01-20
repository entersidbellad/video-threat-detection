"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { VideoPlayer } from "@/components/VideoPlayer";
import { DetectionCard } from "@/components/DetectionCard";
import { StatsSidebar } from "@/components/StatsSidebar";
import { VideoTranscript } from "@/components/VideoTranscript";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Send, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VideoAnalysis, Detection } from "@/types";

interface AnalysisResponse {
  videoId: string;
  videoPath: string;
  analysis: VideoAnalysis;
}

export default function ResultsPage() {
  const params = useParams();
  const videoId = params?.videoId as string;

  const [analysis, setAnalysis] = useState<VideoAnalysis | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [currentTime, setCurrentTime] = useState(0);
  const [seekTo, setSeekTo] = useState<number | undefined>(undefined);
  const [activeDetectionIndex, setActiveDetectionIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch analysis data
  useEffect(() => {
    const fetchAnalysis = async () => {
      if (!videoId) return;

      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(`/api/analyze/${videoId}`);
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to fetch analysis");
        }

        const data: AnalysisResponse = await response.json();
        
        setAnalysis(data.analysis);
        // Construct video URL - in production, this would be from your storage/CDN
        setVideoUrl(`/api/video/${videoId}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
        console.error("Error fetching analysis:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAnalysis();
  }, [videoId]);

  // Update active detection based on current time
  useEffect(() => {
    if (!analysis || !analysis.detections.length) return;

    const activeIndex = analysis.detections.findIndex(
      (det) => currentTime >= det.timestamp - 2 && currentTime <= det.timestamp + 2
    );

    setActiveDetectionIndex(activeIndex >= 0 ? activeIndex : null);
  }, [currentTime, analysis]);

  const handleTimeUpdate = (time: number) => {
    setCurrentTime(time);
  };

  const handleJumpToTime = (detection: Detection) => {
    // Trigger seek in VideoPlayer
    setSeekTo(detection.timestamp);
    // Reset after a brief moment to allow re-seeking to same time
    setTimeout(() => setSeekTo(undefined), 100);
  };

  const handleSendAlert = async (detection: Detection) => {
    // TODO: Implement email alert functionality
    console.log("Sending alert for detection:", detection);
    alert(`Alert sent for detection at ${detection.timestamp}s`);
  };

  const handleSendEmailAlert = async () => {
    if (!analysis) return;

    // TODO: Implement bulk email alert
    console.log("Sending email alert for all detections");
    alert("Email alert sent for all detections");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#3b82f6] mx-auto mb-4" />
          <p className="text-[#94a3b8]">Analyzing video...</p>
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <Card className="bg-[#1a1a1a] border-[#262626] p-8 max-w-md">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="h-6 w-6 text-[#ef4444]" />
            <h2 className="text-xl font-semibold text-[#f1f5f9]">Error</h2>
          </div>
          <p className="text-[#94a3b8] mb-4">{error || "Failed to load analysis"}</p>
          <Button
            onClick={() => window.location.reload()}
            className="bg-[#3b82f6] text-white hover:bg-[#2563eb]"
          >
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f1f5f9]">
      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
        {/* Header with Email Alert Button */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-[#f1f5f9]">Analysis Results</h1>
            <p className="text-[#94a3b8] mt-1">Video ID: {videoId}</p>
          </div>
          <Button
            onClick={handleSendEmailAlert}
            className="bg-[#3b82f6] text-white hover:bg-[#2563eb]"
          >
            <Send className="h-4 w-4 mr-2" />
            Send Email Alert
          </Button>
        </div>

        {/* Top Section: Video Player + Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-[60%_40%] gap-6 mb-8">
          {/* Video Player */}
          <div>
            {videoUrl ? (
              <VideoPlayer
                videoUrl={videoUrl}
                detections={analysis.detections}
                onTimeUpdate={handleTimeUpdate}
                seekTo={seekTo}
              />
            ) : (
              <Card className="bg-[#1a1a1a] border-[#262626] aspect-video flex items-center justify-center">
                <p className="text-[#94a3b8]">Video loading...</p>
              </Card>
            )}
          </div>

          {/* Stats Sidebar */}
          <div>
            <StatsSidebar analysis={analysis} />
          </div>
        </div>

        {/* Video Transcript */}
        <div className="mb-8">
          <VideoTranscript
            analysis={analysis}
            currentTime={currentTime}
            onSeekToTime={(time) => {
              setSeekTo(time);
              setTimeout(() => setSeekTo(undefined), 100);
            }}
          />
        </div>

        {/* Detection Cards Grid */}
        <div>
          <h2 className="text-2xl font-bold text-[#f1f5f9] mb-4">
            Detections ({analysis.detections.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analysis.detections.map((detection, index) => (
              <div
                key={index}
                className={cn(
                  "transition-all duration-200",
                  activeDetectionIndex === index &&
                    "ring-2 ring-[#3b82f6] rounded-lg"
                )}
              >
                <DetectionCard
                  detection={detection}
                  onViewClick={() => handleJumpToTime(detection)}
                  onAlertClick={() => handleSendAlert(detection)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

