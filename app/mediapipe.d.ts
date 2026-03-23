// mediapipe.d.ts
declare module "@mediapipe/tasks-vision" {
  export class FilesetResolver {
    static forVisionTasks(wasmFileset: string): Promise<any>;
  }

  export class GestureRecognizer {
    static createFromOptions(
      wasmFileset: any,
      options: {
        baseOptions: {
          modelAssetPath: string;
          delegate?: "GPU" | "CPU";
        };
        runningMode: "IMAGE" | "VIDEO";
        numHands?: number;
      }
    ): Promise<GestureRecognizer>;

    recognizeForVideo(
      video: HTMLVideoElement,
      timestamp: number
    ): {
      gestures: Array<Array<{ categoryName: string; score: number }>>;
      handedness: Array<Array<{ categoryName: string; score: number }>>;
    };

    close(): void;
  }
}