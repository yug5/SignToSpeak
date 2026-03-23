// hooks/useGestureSpeech.ts
import { useRef, useCallback } from "react";

// Map MediaPipe gesture names → words to speak
const GESTURE_MAP: Record<string, string> = {
  Open_Palm:    "Hello",
  Thumb_Up:     "Yes",
  Thumb_Down:   "No",
  Pointing_Up:  "Please",
  Victory:      "Peace",
  ILoveYou:     "I love you",
  Closed_Fist:  "Stop",
};

export function useGestureSpeech() {
  const lastSpokenRef = useRef<string>("");       // avoid repeating same word
  const isSpeakingRef = useRef<boolean>(false);   // track if TTS is busy

  const speak = useCallback((text: string) => {
    // ✅ Non-blocking — queues behind current speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => { isSpeakingRef.current = true; };
    utterance.onend   = () => { isSpeakingRef.current = false; };
    window.speechSynthesis.speak(utterance); // queues automatically
  }, []);

  const processGesture = useCallback((gestureName: string) => {
    const word = GESTURE_MAP[gestureName];
    if (!word) return;

    // Don't repeat the same word back to back
    if (word === lastSpokenRef.current) return;

    lastSpokenRef.current = word;
    speak(word); // speaks while next gesture is already being detected
  }, [speak]);

  return { processGesture };
}