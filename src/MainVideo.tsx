import React from "react";
import { Audio, interpolate, Series, useCurrentFrame } from "remotion";
import { staticFile } from "remotion";
import { SCENE_FRAMES, TOTAL_FRAMES } from "./config/timing";
import { Scene1Hook } from "./scenes/Scene1Hook";
import { Scene2Intro } from "./scenes/Scene2Intro";
import { Scene3ProblemSolution } from "./scenes/Scene3ProblemSolution";
import { Scene4UserFlow } from "./scenes/Scene4UserFlow";
import { Scene5Progress } from "./scenes/Scene5Progress";

/**
 * MainVideo — composes all 5 scenes via <Series>.
 * Global BGM plays across all scenes at volume 0.06 with a smooth fade-out
 * in the final 45 frames.
 */
export const MainVideo: React.FC = () => {
  const frame = useCurrentFrame();

  // BGM volume: 0.06 normally, fade to 0 over last 45 frames
  const bgmVolume = interpolate(
    frame,
    [TOTAL_FRAMES - 45, TOTAL_FRAMES],
    [0.06, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <>
      {/* Global background music — subtle ambient underlay */}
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
