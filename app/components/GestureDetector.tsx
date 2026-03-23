// components/GestureDetector.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useGestureSpeech } from "../hooks/useGestureSpeech";
import { GestureRecognizer, FilesetResolver } from "@mediapipe/tasks-vision";

export default function GestureDetector({
  videoRef,
}: {
  videoRef: React.RefObject<HTMLVideoElement>;
}) {
  const { processGesture } = useGestureSpeech();
  const recognizerRef = useRef<GestureRecognizer | null>(null);
  const animFrameRef = useRef<number>(0);
  const [currentWord, setCurrentWord] = useState<string>("");

  useEffect(() => {
    async function init() {
      // 1. Load the model
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm",
      );

      recognizerRef.current = await GestureRecognizer.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 2,
        },
      );

      // 2. Start detection loop
      loop();
    }

    function loop() {
      const video = videoRef.current;
      const recognizer = recognizerRef.current;
      if (!video || !recognizer) return;

      // Only process if video is playing
      if (video.readyState >= 2) {
        const result = recognizer.recognizeForVideo(video, Date.now());

        if (result.gestures.length > 0) {
          // Get the top gesture from first hand
          const topGesture = result.gestures[0][0];

          if (topGesture.score > 0.7) {
            // 70% confidence minimum
            setCurrentWord(GESTURE_MAP[topGesture.categoryName] ?? "");
            processGesture(topGesture.categoryName);
          }
        }
      }

      animFrameRef.current = requestAnimationFrame(loop);
    }

    init();

    return () => cancelAnimationFrame(animFrameRef.current);
  }, [videoRef, processGesture]);

  return (
    <div style={{ textAlign: "center", marginTop: 12 }}>
      {currentWord && (
        <p
          style={{
            fontSize: 32,
            fontWeight: "bold",
            color: "#00FF88",
            fontFamily: "monospace",
            letterSpacing: "0.1em",
          }}
        >
          🗣 {currentWord}
        </p>
      )}
    </div>
  );
}

// Keep this here too so the component is self-contained
const GESTURE_MAP: Record<string, string> = {
  Open_Palm: "Hello",
  Thumb_Up: "Yes",
  Thumb_Down: "No",
  Pointing_Up: "Please",
  Victory: "Peace",
  ILoveYou: "I love you",
  Closed_Fist: "Stop",
};
