// ============================================================
// AuraSafe Video — Centralized Timing Configuration
// Audio durations measured via ffprobe + 0.27s buffer per scene
// ============================================================

export const FPS = 30;

/**
 * Audio durations in seconds (from ffprobe) + 0.27s buffer per scene.
 * Buffer trimmed from 0.5s to keep total comfortably below 120s.
 *
 * Raw durations:
 *   01_hook.mp3            6.80s
 *   02_intro.mp3          11.68s
 *   03_problem_solution   31.44s
 *   04_flow_prototype     38.40s
 *   05_progress_next      28.16s
 *   Sum                  116.48s  (+5×0.27 = 1.35s buffer) = 117.83s total
 */
export const SCENE_DURATIONS_SEC = {
  scene1: 6.80  + 0.27, //  7.07s
  scene2: 11.68 + 0.27, // 11.95s
  scene3: 31.44 + 0.27, // 31.71s
  scene4: 38.40 + 0.27, // 38.67s
  scene5: 28.16 + 0.27, // 28.43s
} as const;

/** Convert seconds to frames at 30fps (always rounds up) */
export const secToFrames = (seconds: number): number =>
  Math.ceil(seconds * FPS);

/** Frame count per scene */
export const SCENE_FRAMES = {
  scene1: secToFrames(SCENE_DURATIONS_SEC.scene1), // 213
  scene2: secToFrames(SCENE_DURATIONS_SEC.scene2), // 359
  scene3: secToFrames(SCENE_DURATIONS_SEC.scene3), // 952
  scene4: secToFrames(SCENE_DURATIONS_SEC.scene4), // 1161
  scene5: secToFrames(SCENE_DURATIONS_SEC.scene5), // 853
} as const;

/**
 * Total video duration in frames.
 * Target: 3480–3530 frames (116–117.7s).
 * Must stay < 3600 (120s @ 30fps).
 * 213 + 359 + 952 + 1161 + 853 = 3538 frames ≈ 117.9s ✅
 */
export const TOTAL_FRAMES =
  SCENE_FRAMES.scene1 +
  SCENE_FRAMES.scene2 +
  SCENE_FRAMES.scene3 +
  SCENE_FRAMES.scene4 +
  SCENE_FRAMES.scene5;

if (TOTAL_FRAMES >= 3600) {
  console.warn(
    `[timing.ts] WARNING: TOTAL_FRAMES=${TOTAL_FRAMES} exceeds 3600 (120s)!`
  );
}
