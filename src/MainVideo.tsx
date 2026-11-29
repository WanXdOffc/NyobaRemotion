import React from "react";
import { AbsoluteFill, Audio, interpolate, Series } from "remotion";
import { staticFile } from "remotion";
import { SCENE_FRAMES, TOTAL_FRAMES } from "./config/timing";
import { Scene1Hook } from "./scenes/Scene1Hook";
import { Scene2Intro } from "./scenes/Scene2Intro";
import { Scene3ProblemSolution } from "./scenes/Scene3ProblemSolution";
import { Scene4UserFlow } from "./scenes/Scene4UserFlow";
import { Scene5Progress } from "./scenes/Scene5Progress";

/**
 * MainVideo — composes all 5 scenes via <Series>.
 *
 * <AbsoluteFill backgroundColor="#0B1120"> provides a solid midnight-navy base
 * behind every scene so that fade-in/fade-out transitions never expose the
 * transparent checkerboard canvas.
 *
 * BGM volume uses a callback so MainVideo never calls useCurrentFrame()
 * and never re-renders every frame.
 */
export const MainVideo: React.FC = () => {
  const bgmVolume = (f: number) =>
    interpolate(
      f,
      [TOTAL_FRAMES - 45, TOTAL_FRAMES],
      [0.10, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B1120" }}>
      {/* Global BGM — 0.10 volume, callback volume avoids per-frame parent re-renders */}
      <Audio
        src={staticFile("audio/bgm1.mp3")}
        volume={bgmVolume}
        loop
      />

      <Series>
        <Series.Sequence durationInFrames={SCENE_FRAMES.scene1}>
          <Scene1Hook />
        </Series.Sequence>

        <Series.Sequence durationInFrames={SCENE_FRAMES.scene2}>
          <Scene2Intro />
        </Series.Sequence>

        <Series.Sequence durationInFrames={SCENE_FRAMES.scene3}>
          <Scene3ProblemSolution />
        </Series.Sequence>

        <Series.Sequence durationInFrames={SCENE_FRAMES.scene4}>
          <Scene4UserFlow />
        </Series.Sequence>

        <Series.Sequence durationInFrames={SCENE_FRAMES.scene5}>
          <Scene5Progress />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
