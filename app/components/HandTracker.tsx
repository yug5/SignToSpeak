"use client";

import { useEffect, useRef } from "react";
import GestureDetector from "./GestureDetector";

// ─── Type declarations (avoids import errors in strict TS projects) ───────────
declare global {
  interface Window {
    Camera: new (
      videoElement: HTMLVideoElement,
      options: { onFrame: () => Promise<void>; width: number; height: number },
    ) => { start: () => void; stop: () => void };
  }
}

// ─── Inline types so you don't need @types/mediapipe ─────────────────────────
interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

interface HandsResults {
  image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement;
  multiHandLandmarks?: NormalizedLandmark[][];
  multiHandedness?: Array<{ label: string; score: number }>;
}

export default function HandTracker() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!videoRef.current || !canvasRef.current) return;

    let camera: { start: () => void; stop: () => void } | null = null;

    async function init() {
      // Dynamic imports prevent SSR issues in Next.js
      const { Hands, HAND_CONNECTIONS } = await import("@mediapipe/hands");
      const { Camera } = await import("@mediapipe/camera_utils");
      const { drawConnectors, drawLandmarks } =
        await import("@mediapipe/drawing_utils");

      if (!videoRef.current || !canvasRef.current) return;

      // 1. Create model
      const hands = new Hands({
        locateFile: (file: string) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      });

      // 2. Configure
      hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7,
      });

      // 3. On results
      hands.onResults((results: HandsResults) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // ✅ Clear everything
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // ✅ Reset composite mode (important!)
        ctx.globalCompositeOperation = "source-over";

        // ✅ Draw mirrored camera feed FIRST
        ctx.save();
        ctx.translate(-canvas.width, 0);
        ctx.scale(1, -1);
        ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
        ctx.restore();

        // ✅ Draw landmarks ON TOP after restore
        if (results.multiHandLandmarks) {
          for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
              color: "#00FF88",
              lineWidth: 2,
            });
            drawLandmarks(ctx, landmarks, {
              color: "#FF2D78",
              lineWidth: 1,
              radius: 4,
            });
          }
        }
      });
      // 4. Camera loop
      camera = new Camera(videoRef.current!, {
        onFrame: async () => {
          if (videoRef.current) {
            await hands.send({ image: videoRef.current });
          }
        },
        width: 640,
        height: 480,
      });

      camera.start();
    }

    init().catch(console.error);

    // Cleanup on unmount
    return () => {
      camera?.stop();
    };
  }, []);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
        padding: "24px",
        background: "#0a0a0a",
        minHeight: "100vh",
      }}
    >
      <h2
        style={{
          color: "#00FF88",
          fontFamily: "monospace",
          letterSpacing: "0.15em",
          margin: 0,
        }}
      >
        HAND TRACKER
      </h2>

      {/* Hidden video feed */}
      <video ref={videoRef} style={{ display: "none" }} playsInline muted />

      {/* Visible canvas */}
      <canvas
        ref={canvasRef}
        width={640}
        height={480}
        style={{
          borderRadius: "8px",
          border: "1px solid #00FF8844",
          boxShadow: "0 0 32px #00FF8822",
          maxWidth: "100%",
        }}
      />

      <GestureDetector videoRef={videoRef} />
      <p
        style={{
          color: "#555",
          fontFamily: "monospace",
          fontSize: "12px",
          margin: 0,
        }}
      >
        Allow camera access · up to 2 hands detected
      </p>
    </div>
  );
}
