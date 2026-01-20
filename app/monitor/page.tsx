"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Detection } from "@/types";

interface LiveDetection extends Detection {
  chunkId: string;
  chunkStartTime: number;
}

export default function LiveMonitorPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const analysisIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const [isMonitoring, setIsMonitoring] = useState(false);
  const [detections, setDetections] = useState<LiveDetection[]>([]);
  const [currentDetections, setCurrentDetections] = useState<LiveDetection[]>([]);
  const [threatScore, setThreatScore] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Start the analysis loop
  const startAnalysisLoop = useCallback(() => {
    let chunkId = 0;

    analysisIntervalRef.current = setInterval(async () => {
      if (!streamRef.current || !isMonitoring) return;

      try {
        // Create a 4-5 second recording
        const recorder = new MediaRecorder(streamRef.current, {
          mimeType: 'video/mp4;codecs=avc1.42E01E'
        });

        chunksRef.current = [];
        recorderRef.current = recorder;

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            chunksRef.current.push(event.data);
          }
        };

        recorder.onstop = async () => {
          if (chunksRef.current.length > 0) {
            const videoBlob = new Blob(chunksRef.current, { type: 'video/mp4' });
            await analyzeVideoChunk(videoBlob, chunkId);
          }
        };

        // Record for 8 seconds for better analysis
        recorder.start();
        setTimeout(() => {
          if (recorder.state === "recording") {
            recorder.stop();
          }
        }, 8000);

        chunkId++;

      } catch (err) {
        console.error("Recording error:", err);
      }
    }, 5000); // Check every 5 seconds
  }, [isMonitoring]);

  // Start camera monitoring
  const startMonitoring = useCallback(async () => {
    try {
      setError(null);
      setIsLoading(true);

      // Request camera access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user"
        },
        audio: false
      });

      streamRef.current = stream;

      // Set up video element
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsMonitoring(true);
      setIsLoading(false);

      // Start analysis loop
      startAnalysisLoop();

    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to access camera");
      setIsLoading(false);
    }
  }, [startAnalysisLoop]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    // Stop analysis loop
    if (analysisIntervalRef.current) {
      clearInterval(analysisIntervalRef.current);
      analysisIntervalRef.current = null;
    }

    // Stop recording if active
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }

    // Stop camera stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Clear video element
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsMonitoring(false);
    setCurrentDetections([]);
  }, []);

  // Analyze video chunk
  const analyzeVideoChunk = async (videoBlob: Blob, chunkId: number) => {
    try {
      console.log(`🔍 Analyzing video chunk ${chunkId}, size: ${videoBlob.size} bytes`);

      const formData = new FormData();
      formData.append("video", videoBlob);
      formData.append("chunkId", chunkId.toString());

      const response = await fetch("/api/analyze/live", {
        method: "POST",
        body: formData,
      });

      console.log(`📡 API Response status: ${response.status}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ API Error:", errorText);
        throw new Error(`Analysis failed: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      console.log("✅ Analysis result:", result);

      if (!result.detections || result.detections.length === 0) {
        console.log("⚠️ No detections found in this chunk");
        return;
      }

      // Update detections with adjusted timestamps
      const chunkStartTime = Date.now() - 4500; // Approximate start time
      const newDetections: LiveDetection[] = result.detections.map((det: Detection) => ({
        ...det,
        chunkId: chunkId.toString(),
        chunkStartTime,
        timestamp: chunkStartTime + (det.timestamp * 1000), // Convert to absolute time
      }));

      console.log(`🎯 Found ${newDetections.length} detections:`, newDetections);

      // Update state
      setDetections(prev => {
        // Keep only recent detections (last 30 seconds)
        const thirtySecondsAgo = Date.now() - 30000;
        const recentDetections = prev.filter(d => d.timestamp > thirtySecondsAgo);
        return [...recentDetections, ...newDetections];
      });

      setThreatScore(result.threat_score);

    } catch (err) {
      console.error("❌ Analysis error:", err);
      setError(`Analysis failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  // Update current detections based on time
  useEffect(() => {
    if (!isMonitoring) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const activeDetections = detections.filter(det =>
        now >= det.timestamp && now <= det.timestamp + 2000 // Show for 2 seconds
      );
      setCurrentDetections(activeDetections);
    }, 100); // Update 10 times per second

    return () => clearInterval(interval);
  }, [detections, isMonitoring]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMonitoring();
    };
  }, [stopMonitoring]);

  return (
    <div className="min-h-screen matrix-bg text-green-400 matrix-text">
      <div className="matrix-data-stream"></div>
      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8 relative">
        {/* Header - Terminal Style */}
        <div className="matrix-terminal p-4 mb-6 matrix-glow">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-green-400 font-bold text-xl">[SYS]</div>
              <div>
                <h1 className="text-2xl font-bold text-green-300 matrix-glitch">NEURAL SURVEILLANCE v2.1</h1>
                <p className="text-green-500 text-sm">INITIATING CAMERA PROTOCOL...</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Threat Score - Matrix Style */}
              <div className="matrix-hud px-3 py-1">
                <span className="text-green-400 text-xs">THREAT_LEVEL:</span>
                <span className={cn(
                  "ml-2 font-bold",
                  threatScore >= 70 ? "text-red-400" :
                    threatScore >= 40 ? "text-orange-400" :
                      "text-green-400"
                )}>
                  {threatScore}%
                </span>
              </div>

              {/* Agent Status */}
              <div className="matrix-hud px-3 py-1">
                <span className="text-green-400 text-xs">AGENT_STATUS:</span>
                <span className={cn(
                  "ml-2 font-bold",
                  threatScore >= 70 ? "text-red-500 animate-pulse" : "text-green-400"
                )}>
                  [{threatScore >= 70 ? "ALERTING" : "STANDBY"}]
                </span>
              </div>

              {/* Controls - Terminal Style */}
              <Button
                onClick={isMonitoring ? stopMonitoring : startMonitoring}
                disabled={isLoading}
                className="matrix-border bg-black text-green-400 hover:bg-green-400/10 font-mono"
              >
                {isLoading ? (
                  "INITIALIZING..."
                ) : isMonitoring ? (
                  <>
                    [DEACTIVATE]
                  </>
                ) : (
                  <>
                    [ACTIVATE]
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Camera Feed */}
          <div className="lg:col-span-2">
            <div className="matrix-terminal p-2 matrix-scanline">
              <div className="relative aspect-video bg-black matrix-border">
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  playsInline
                  muted
                />

                {/* HUD Overlay */}
                <div className="absolute top-2 left-2 matrix-hud px-2 py-1 text-xs">
                  <span className="text-green-400">CAMERA_ACTIVE:</span>
                  <span className="text-green-300 ml-1">{isMonitoring ? 'TRUE' : 'FALSE'}</span>
                </div>

                <div className="absolute top-2 right-2 matrix-hud px-2 py-1 text-xs">
                  <span className="text-green-400">ANALYSIS:</span>
                  <span className="text-green-300 ml-1">{isMonitoring ? 'RUNNING' : 'STANDBY'}</span>
                </div>

                {/* Detection Overlays */}
                {currentDetections.map((detection, index) => (
                  <div
                    key={`${detection.chunkId}-${index}`}
                    className="absolute matrix-hud p-2 text-xs matrix-glow"
                    style={{
                      // Position randomly for demo - in real implementation,
                      // this would use actual detection coordinates
                      top: `${20 + (index * 15)}%`,
                      left: `${10 + (index * 20)}%`,
                      minWidth: "180px"
                    }}
                  >
                    <div className="text-green-300 font-bold mb-1 text-xs">
                      [{detection.type.replace("_", " ").toUpperCase()}]
                    </div>
                    <div className="text-green-200 text-xs leading-tight">
                      {detection.action}
                    </div>
                    <div className="text-green-400 text-xs mt-1">
                      CONF:{detection.confidence}%
                    </div>
                  </div>
                ))}

                {/* Status Overlay */}
                {!isMonitoring && !isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/80 matrix-hud">
                    <div className="text-center p-4">
                      <div className="text-green-400 font-bold text-lg mb-2">[STANDBY_MODE]</div>
                      <p className="text-green-500 text-sm">ACTIVATE SURVEILLANCE PROTOCOL</p>
                    </div>
                  </div>
                )}

                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/80 matrix-hud">
                    <div className="text-center p-4">
                      <div className="text-green-400 font-bold text-lg mb-2">[INITIALIZING]</div>
                      <div className="animate-pulse text-green-500 text-sm">CONNECTING NEURAL NETWORK...</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Matrix Terminal Style */}
          <div className="space-y-6">
            {/* Recent Detections - Terminal Style */}
            <div className="matrix-terminal p-4">
              <h3 className="text-green-400 font-bold text-sm mb-4 font-mono">
                [DETECTION_LOG] :: {detections.length} EVENTS
              </h3>
              <div className="space-y-2 max-h-96 overflow-y-auto font-mono text-xs">
                {detections.slice(-10).reverse().map((detection, index) => (
                  <div
                    key={`${detection.chunkId}-${index}`}
                    className="matrix-hud p-2 text-green-300"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-green-400 font-bold">
                        [{detection.type.replace("_", " ").toUpperCase()}]
                      </span>
                      <span className="text-green-500">
                        {detection.confidence}%
                      </span>
                    </div>
                    <p className="text-green-200 leading-tight">
                      {detection.action}
                    </p>
                    <p className="text-green-500/70 text-xs mt-1">
                      {new Date(detection.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                ))}
                {detections.length === 0 && (
                  <div className="text-center py-8">
                    <div className="text-green-600 animate-pulse">[NO_DETECTIONS]</div>
                    <p className="text-green-700 text-xs mt-2">WAITING FOR INPUT...</p>
                  </div>
                )}
              </div>
            </div>

            {/* Error Display - Matrix Style */}
            {error && (
              <div className="matrix-terminal p-4 border-red-500/50">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-red-400 font-bold">[ERROR]</span>
                </div>
                <p className="text-red-400 text-sm font-mono">{error}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
