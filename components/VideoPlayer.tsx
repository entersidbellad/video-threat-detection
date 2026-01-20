"use client";

import { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  SkipBack,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Detection, ThreatLevel } from "@/types";

interface VideoPlayerProps {
  videoUrl: string;
  detections: Detection[];
  onTimeUpdate: (time: number) => void;
  seekTo?: number; // External control to seek to a specific time
}

const THREAT_COLORS: Record<ThreatLevel, string> = {
  low: "#eab308", // yellow
  medium: "#f97316", // orange
  high: "#ef4444", // red
  critical: "#dc2626", // darker red
};

export function VideoPlayer({
  videoUrl,
  detections,
  onTimeUpdate,
  seekTo,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoveredTime, setHoveredTime] = useState<number | null>(null);

  // Get current detection at current time
  const currentDetection = detections.find(
    (det) =>
      currentTime >= det.timestamp - 2 && currentTime <= det.timestamp + 2
  );

  // Update time when video time updates
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      const time = video.currentTime;
      setCurrentTime(time);
      onTimeUpdate(time);
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);

    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
    };
  }, [onTimeUpdate]);

  // Handle fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  // Handle external seek requests
  useEffect(() => {
    if (seekTo !== undefined && seekTo !== currentTime) {
      const video = videoRef.current;
      if (video) {
        video.currentTime = Math.max(0, Math.min(seekTo, duration || 0));
        setCurrentTime(video.currentTime);
      }
    }
  }, [seekTo, currentTime, duration]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
  };

  const handleSeek = (time: number) => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = Math.max(0, Math.min(time, duration));
    setCurrentTime(video.currentTime);
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current || !duration) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const time = percentage * duration;

    handleSeek(time);
  };

  const handleTimelineMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current || !duration) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const time = percentage * duration;

    setHoveredTime(time);
  };

  const handleTimelineMouseLeave = () => {
    setHoveredTime(null);
  };

  const handleVolumeChange = (newVolume: number) => {
    const video = videoRef.current;
    if (!video) return;

    const clampedVolume = Math.max(0, Math.min(1, newVolume));
    video.volume = clampedVolume;
    setVolume(clampedVolume);
    setIsMuted(clampedVolume === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isMuted) {
      video.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!isFullscreen) {
      containerRef.current.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const skipBackward = () => {
    handleSeek(currentTime - 10);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getMarkerPosition = (timestamp: number): number => {
    if (!duration) return 0;
    return (timestamp / duration) * 100;
  };

  const getThreatColor = (threatLevel: ThreatLevel): string => {
    return THREAT_COLORS[threatLevel];
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full bg-[#0a0a0a] rounded-lg overflow-hidden"
    >
      {/* Video Element */}
      <div className="relative w-full aspect-video bg-black">
        <video
          ref={videoRef}
          src={videoUrl}
          className="w-full h-full"
          onClick={togglePlay}
        />

        {/* Current Detection Overlay */}
        {currentDetection && (
          <div className="absolute top-4 left-4 bg-[#1a1a1a]/95 backdrop-blur-sm border border-[#262626] rounded-lg p-4 max-w-md">
            <div className="flex items-center gap-2 mb-2">
              <div
                className="h-3 w-3 rounded-full"
                style={{
                  backgroundColor: getThreatColor(currentDetection.threat_level),
                }}
              />
              <span className="text-sm font-semibold text-[#f1f5f9] capitalize">
                {currentDetection.threat_level} Threat
              </span>
              <span className="text-xs text-[#94a3b8]">
                {currentDetection.confidence}% confidence
              </span>
            </div>
            <p className="text-sm text-[#f1f5f9] mb-1">
              <span className="text-[#94a3b8]">Type:</span>{" "}
              {currentDetection.type.replace("_", " ")}
            </p>
            <p className="text-sm text-[#f1f5f9]">
              <span className="text-[#94a3b8]">Action:</span>{" "}
              {currentDetection.action}
            </p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-[#1a1a1a] border-t border-[#262626] p-4">
        {/* Timeline with Detection Markers */}
        <div
          ref={timelineRef}
          className="relative h-2 bg-[#262626] rounded-full mb-4 cursor-pointer group"
          onClick={handleTimelineClick}
          onMouseMove={handleTimelineMouseMove}
          onMouseLeave={handleTimelineMouseLeave}
        >
          {/* Progress Bar */}
          <div
            className="absolute h-full bg-[#3b82f6] rounded-full transition-all"
            style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
          />

          {/* Hover Indicator */}
          {hoveredTime !== null && (
            <div
              className="absolute top-0 h-full w-0.5 bg-[#3b82f6]/50 pointer-events-none"
              style={{ left: `${(hoveredTime / duration) * 100}%` }}
            />
          )}

          {/* Detection Markers */}
          {detections.map((detection, index) => (
            <button
              key={index}
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-[#0a0a0a] hover:scale-125 transition-transform cursor-pointer z-10"
              style={{
                left: `${getMarkerPosition(detection.timestamp)}%`,
                backgroundColor: getThreatColor(detection.threat_level),
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleSeek(detection.timestamp);
              }}
              title={`${formatTime(detection.timestamp)}: ${detection.action} (${detection.threat_level} threat)`}
            />
          ))}

          {/* Current Time Indicator */}
          {duration > 0 && (
            <div
              className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-[#3b82f6] rounded-full border-2 border-white shadow-lg pointer-events-none z-20"
              style={{ left: `${(currentTime / duration) * 100}%` }}
            />
          )}
        </div>

        {/* Control Buttons */}
        <div className="flex items-center gap-4">
          {/* Play/Pause */}
          <Button
            variant="ghost"
            size="icon"
            onClick={togglePlay}
            className="text-[#f1f5f9] hover:bg-[#262626]"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5" />
            )}
          </Button>

          {/* Skip Backward */}
          <Button
            variant="ghost"
            size="icon"
            onClick={skipBackward}
            className="text-[#f1f5f9] hover:bg-[#262626]"
            title="Skip back 10s"
          >
            <SkipBack className="h-4 w-4" />
          </Button>

          {/* Time Display */}
          <div className="text-sm text-[#94a3b8] font-mono min-w-[100px]">
            {formatTime(currentTime)} / {formatTime(duration)}
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-2 ml-auto">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleMute}
              className="text-[#f1f5f9] hover:bg-[#262626]"
            >
              {isMuted ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </Button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="w-24 h-1 bg-[#262626] rounded-lg appearance-none cursor-pointer accent-[#3b82f6]"
            />
          </div>

          {/* Fullscreen */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFullscreen}
            className="text-[#f1f5f9] hover:bg-[#262626]"
          >
            {isFullscreen ? (
              <Minimize className="h-5 w-5" />
            ) : (
              <Maximize className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
