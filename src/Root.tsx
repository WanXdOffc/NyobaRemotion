import React from "react";
import { Composition } from "remotion";
import { MainVideo } from "./MainVideo";
import { FPS, TOTAL_FRAMES } from "./config/timing";

/**
 * AuraSafe Video — Remotion Root
 * Registers the main AuraSafeVideo composition (1920x1080, 30fps).
 * Total frames are computed from actual audio durations in src/config/timing.ts.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AuraSafeVideo"
        component={MainVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />
    </>
  );
};
