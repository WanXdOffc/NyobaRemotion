import React from "react";
import { Audio, interpolate, Series } from "remotion";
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
 * Performance notes:
 * - NO useCurrentFrame() here: the parent component must NOT re-render
 *   every frame, so BGM volume is passed as a callback function.
 *   Remotion calls the callback internally without triggering a React re-render.
 * - Each scene component reads its own local frame via useCurrentFrame()
 *   inside its own Series.Sequence context.
 */
export const MainVideo: React.FC = () => {
  /**
   * Volume callback — called by Remotion's audio engine per frame.
   * Keeps MainVideo and <Series> outside the per-frame render cycle.
   */
  const bgmVolume = (f: number) =>
    interpolate(
      f,
      [TOTAL_FRAMES - 45, TOTAL_FRAMES],
      [0.06, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );

  return (
    <>
      {/* Global background music — 0.06 volume, fades out over final 45 frames */}
      <Audio
        src={staticFile("audio/bgm1.mp3")}
        volume={bgmVolume}
        loop
      />

      <Series>
        {/* Scene 1: Hook */}
        <Series.Sequence durationInFrames={SCENE_FRAMES.scene1}>
          <Scene1Hook />
        </Series.Sequence>

        {/* Scene 2: Team & Project Intro */}
        <Series.Sequence durationInFrames={SCENE_FRAMES.scene2}>
          <Scene2Intro />
        </Series.Sequence>

        {/* Scene 3: Problem, Target Users, Solution & Benefits */}
        <Series.Sequence durationInFrames={SCENE_FRAMES.scene3}>
          <Scene3ProblemSolution />
        </Series.Sequence>

        {/* Scene 4: User Flow & Prototype Showcase */}
        <Series.Sequence durationInFrames={SCENE_FRAMES.scene4}>
          <Scene4UserFlow />
        </Series.Sequence>

        {/* Scene 5: Progress Honesty, Next Steps & Outro */}
        <Series.Sequence durationInFrames={SCENE_FRAMES.scene5}>
          <Scene5Progress />
        </Series.Sequence>
      </Series>
    </>
  );
};
