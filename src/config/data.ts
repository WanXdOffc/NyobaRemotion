// ============================================================
// AuraSafe Video — Centralized Data & Content
// DO NOT ALTER verified numbers from VIDEO_SPEC.md
// ============================================================

// ─── Team & Institution Data ─────────────────────────────────
export const UNIVERSITY = "Universitas Pendidikan Ganesha";
export const GROUP_PHOTO = "team/full_member.jpeg";

export interface TeamMember {
  id: string;
  name: string;
  major: string;
  role: string;
  photo: string;
  photoPosition?: string;
}

export const TEAM: TeamMember[] = [
  {
    id: "ketut",
    name: "I Ketut Dharmawan",
    major: "S1 Computer Science",
    role: "Backend, Spatial & AI Engineer",
    photo: "team/dharmawan.jpg",
    photoPosition: "center 18%",
  },
  {
    id: "artha",
    name: "Ida Bagus Kade Artha Dharmayasa",
    major: "S1 Computer Science",
    role: "Mobile & Frontend Developer",
    photo: "team/artha.jpeg",
    photoPosition: "center 6%",
  },
  {
    id: "petrus",
    name: "Petrus M. Sinaga",
    major: "S1 Information System",
    role: "UI/UX Designer & System Analyst",
    photo: "team/petrus.jpeg",
    photoPosition: "center 14%",
  },
  {
    id: "ronatio",
    name: "Ronatio Br Parhusip",
    major: "S1 Information System",
    role: "User Researcher & QA Lead",
    photo: "team/ronatio.jpeg",
    photoPosition: "center 18%",
  },
];

// ─── Survey Data (n = 34, November 2026) ─────────────────────
export interface SurveyItem {
  label: string;
  percentage: number;
  color: string;
  group: "risk" | "barrier";
}

export const SURVEY_ITEMS: SurveyItem[] = [
  {
    label: "Quiet streets at night",
    percentage: 67.6,
    color: "#3B82F6",
    group: "risk",
  },
  {
    label: "Poorly lit public areas",
    percentage: 47.1,
    color: "#38BDF8",
    group: "risk",
  },
  {
    label: "Experienced reporting barriers",
    percentage: 82.4,
    color: "#EF4444",
    group: "barrier",
  },
  {
    label: "Do not know authority contacts",
    percentage: 52.9,
    color: "#F87171",
    group: "barrier",
  },
];

// ─── Progress & Next Steps ────────────────────────────────────
export interface ProgressItem {
  label: string;
  detail?: string;
}

export const COMPLETED_ITEMS: ProgressItem[] = [
  {
    label: "Supabase PostGIS + 500m RPC",
    detail: "get_nearby_citizens tested (70.72m verified)",
  },
  {
    label: "Fine-tuned YAMNet → 2× TFLite models",
    detail: "0.81 accuracy | 0.93 crash recall | 0.80 scream recall",
  },
  {
    label: "Core Figma UI/UX workflows",
    detail: "Flutter project architecture initialized",
  },
];

export const NEXT_STEPS: ProgressItem[] = [
  { label: "Integrate TFLite YAMNet into Flutter" },
  { label: "End-to-end Supabase Realtime alert & 500m routing" },
  { label: "Controlled acoustic testing & threshold tuning" },
];

export const TARGET_BENCHMARKS = [
  { label: "Alert Latency", value: "< 15s", detail: "end-to-end incl. 10s countdown" },
  { label: "Detection Recall", value: "≥ 85%", detail: "crash + scream combined" },
];

export const YAMNET_METRICS = [
  { label: "Overall Accuracy", value: "0.81" },
  { label: "Crash Recall", value: "0.93" },
  { label: "Scream Recall", value: "0.80" },
  { label: "Samples", value: "1,701" },
];

// ─── Subtitle Types & Scene Arrays ───────────────────────────
export interface SubtitleEntry {
  startSec: number;
  endSec: number;
  text: string;
}

/**
 * Scene 1 subtitles — timed to 01_hook.mp3 (6.80s actual)
 * Speech pause detected at 2.25s–2.69s right before "sudden danger"
 */
export const SUBTITLES_SCENE1: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 4.2,
    text: "Walking home on a quiet street at night, sudden danger leaves no time",
  },
  {
    startSec: 4.2,
    endSec: 6.75,
    text: "to unlock your phone and call for help.",
  },
];

/**
 * Scene 2 subtitles — timed to 02_intro.mp3 (11.68s actual)
 * Speech segments via silencedetect:
 *   0.03s – 6.43s: "We're Team Brimstone, presenting AuraSafe for Case 2: Stronger Communities and Everyday Services—"
 *   6.75s – 11.44s: "an AI-powered acoustic emergency network built to modernize neighborhood safety."
 */
export const SUBTITLES_SCENE2: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 6.5,
    text: "We're Team Brimstone, presenting AuraSafe for Case 2: Stronger Communities and Everyday Services—",
  },
  {
    startSec: 6.65,
    endSec: 11.55,
    text: "an AI-powered acoustic emergency network built to modernize neighborhood safety.",
  },
];

/**
 * Scene 3 subtitles — timed to 03_problem_solution.mp3 (31.44s actual)
 * Speech pauses via silencedetect:
 *   0.00s – 10.35s (pause 10.35–10.88s)
 *  10.88s – 18.75s (pause 18.75–19.37s) -> SPLIT_FRAME at 19.1s (frame 573)
 *  19.37s – 22.67s (pause 22.67–23.13s)
 *  23.13s – 31.25s
 */
export const SUBTITLES_SCENE3: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 10.55,
    text: "Our survey of 34 residents and students showed 67.6% fear quiet night streets and 47.1% cite poorly lit areas.",
  },
  {
    startSec: 10.75,
    endSec: 18.9,
    text: "Meanwhile, 82.4% face reporting barriers, with 52.9% not knowing local authority contacts.",
  },
  {
    startSec: 19.25,
    endSec: 22.85,
    text: "AuraSafe bridges night commuters and Linmas guards.",
  },
  {
    startSec: 23.0,
    endSec: 31.35,
    text: "Audio runs 100% on-device—keeping user privacy intact, cutting cloud costs, and strengthening community Siskamling.",
  },
];

/**
 * Scene 4 subtitles — timed to 04_flow_prototype.mp3 (38.40s actual)
 * Speech pauses via silencedetect:
 *   0.00s –  5.55s (pause 5.55–6.07s) -> Step 1 -> Step 2 at 5.87s (frame 176)
 *   6.07s – 10.53s (pause 10.53–11.02s)
 *  11.02s – 15.93s (pause 15.93–16.43s) -> Step 2 -> Step 3 at 16.20s (frame 486)
 *  16.43s – 23.19s (pause 23.19–23.75s) -> Step 3 -> Step 4 at 23.50s (frame 705)
 *  23.75s – 32.50s
 *  32.50s – 38.19s (dramatic pause 36.07–36.43s before "without confronting")
 */
export const SUBTITLES_SCENE4: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 5.75,
    text: "Here's the user flow. Citizens start Night Walk mode or tap manual SOS.",
  },
  {
    startSec: 5.95,
    endSec: 10.75,
    text: "On-device TFLite YAMNet listens passively for screams or crashes.",
  },
  {
    startSec: 10.95,
    endSec: 16.15,
    text: "When triggered, a 10-second vibration countdown lets users cancel false alarms.",
  },
  {
    startSec: 16.35,
    endSec: 23.4,
    text: "If uncancelled, encrypted GPS coordinates stream via Supabase to the Linmas dashboard as a flashing alert.",
  },
  {
    startSec: 23.65,
    endSec: 32.5,
    text: "Once Linmas verifies it, our PostGIS query finds nearby citizens within 500 meters, sending verified alerts and navigation routes",
  },
  {
    startSec: 32.5,
    endSec: 38.3,
    text: "so neighbors can serve as witnesses or give first aid safely—without confronting perpetrators.",
  },
];

/**
 * Scene 5 subtitles — timed to 05_progress_next.mp3 (28.16s actual)
 * Speech pauses via silencedetect:
 *   0.03s –  8.59s (pause 8.59–9.10s)
 *   9.10s – 17.12s (pause 17.12–17.65s) -> Right Column highlights at frame 515 (17.17s)
 *  17.65s – 27.02s (pause 27.02–27.53s) -> OUTRO_START_FRAME at frame 815 (27.17s)
 *  27.53s – 27.93s "Thank you."
 */
export const SUBTITLES_SCENE5: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 8.85,
    text: "Honestly, here's where we stand today. Our Supabase PostGIS tables and 500-meter RPC query are tested and working.",
  },
  {
    startSec: 9.0,
    endSec: 17.3,
    text: "Our fine-tuned YAMNet models are exported to TFLite with 0.81 baseline accuracy, and core Figma designs are ready.",
  },
  {
    startSec: 17.5,
    endSec: 27.15,
    text: "Next, we'll integrate TFLite into Flutter, complete end-to-end realtime routing, and tune for under 15-second latency and 85% recall.",
  },
  {
    startSec: 27.35,
    endSec: 28.25,
    text: "Thank you.",
  },
];
