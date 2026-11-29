// ============================================================
// AuraSafe Video — Centralized Timing Configuration
// Audio durations measured via ffprobe + 0.5s buffer per scene
// ============================================================

export const FPS = 30;

/** Audio durations in seconds (from ffprobe), plus 0.5s buffer */
export const SCENE_DURATIONS_SEC = {
  scene1: 6.8 + 0.5,   // 7.3s  — 01_hook.mp3 (6.80s)
  scene2: 11.68 + 0.5, // 12.18s — 02_intro.mp3 (11.68s)
  scene3: 31.44 + 0.5, // 31.94s — 03_problem_solution.mp3 (31.44s)
  scene4: 38.4 + 0.5,  // 38.9s  — 04_flow_prototype.mp3 (38.40s)
  scene5: 28.16 + 0.5, // 28.66s — 05_progress_next.mp3 (28.16s)
} as const;

/** Convert seconds to frames at 30fps */
export const secToFrames = (seconds: number): number =>
  Math.ceil(seconds * FPS);

/** Frame count per scene */
export const SCENE_FRAMES = {
  scene1: secToFrames(SCENE_DURATIONS_SEC.scene1), // 219
  scene2: secToFrames(SCENE_DURATIONS_SEC.scene2), // 366
  scene3: secToFrames(SCENE_DURATIONS_SEC.scene3), // 959
  scene4: secToFrames(SCENE_DURATIONS_SEC.scene4), // 1167
  scene5: secToFrames(SCENE_DURATIONS_SEC.scene5), // 860
} as const;

/** Total video duration in frames — must be < 3600 (120s @ 30fps) */
export const TOTAL_FRAMES =
  SCENE_FRAMES.scene1 +
  SCENE_FRAMES.scene2 +
  SCENE_FRAMES.scene3 +
  SCENE_FRAMES.scene4 +
  SCENE_FRAMES.scene5;

// Safety assertion: total must be under 3600 frames (120s)
// 219 + 366 + 959 + 1167 + 860 = 3571 frames ≈ 118.97s ✅
if (TOTAL_FRAMES >= 3600) {
  console.warn(
    `[timing.ts] WARNING: TOTAL_FRAMES=${TOTAL_FRAMES} exceeds 3600 (120s)!`
  );
}
