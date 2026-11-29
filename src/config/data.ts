// ============================================================
// AuraSafe Video — Centralized Data & Content
// DO NOT ALTER verified numbers from VIDEO_SPEC.md
// ============================================================

// ─── Team Data ───────────────────────────────────────────────

/**
 * Set to true once public/team/ photos are added.
 * When false, member cards render an elegant avatar placeholder instead.
 */
export const USE_TEAM_PHOTOS = false;

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  photo: string;     // path relative to public/
  initials: string;  // 2-letter abbreviation for placeholder avatar
}

export const TEAM: TeamMember[] = [
  {
    id: "ketut",
    name: "I Ketut Dharmawan",
    role: "Backend, Spatial & AI Engineer",
    photo: "team/ketut.jpg",
    initials: "KD",
  },
  {
    id: "artha",
    name: "Ida Bagus Kade Artha Dharmayasa",
    role: "Mobile & Frontend Developer",
    photo: "team/artha.jpg",
    initials: "AD",
  },
  {
    id: "petrus",
    name: "Petrus M. Sinaga",
    role: "UI/UX Designer & System Analyst",
    photo: "team/petrus.jpg",
    initials: "PS",
  },
  {
    id: "ronatio",
    name: "Ronatio Br Parhusip",
    role: "User Researcher & QA Lead",
    photo: "team/ronatio.jpg",
    initials: "RP",
  },
];

// ─── Survey Data (n = 34, November 2026) ─────────────────────
export interface SurveyItem {
  label: string;
  percentage: number;
  color: string;
}

export const SURVEY_ITEMS: SurveyItem[] = [
  { label: "Quiet Streets at Night", percentage: 67.6, color: "#EF4444" },
  { label: "Poorly Lit Public Areas", percentage: 47.1, color: "#F97316" },
  { label: "Face Reporting Barriers", percentage: 82.4, color: "#EF4444" },
  { label: "Don't Know Authority Contacts", percentage: 52.9, color: "#F97316" },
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
 * Split at ~3.4s midpoint (original spec: 0–4.5s / 4.5–9.0s, scaled to 6.8s)
 */
export const SUBTITLES_SCENE1: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 3.3,
    text: "Walking home on a quiet street at night, sudden danger leaves no time",
  },
  {
    startSec: 3.3,
    endSec: 6.6,
    text: "to unlock your phone and call for help.",
  },
];

/** Scene 2 subtitles — timed to 02_intro.mp3 (11.68s actual) */
export const SUBTITLES_SCENE2: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 5.5,
    text: "We're Team Brimstone, presenting AuraSafe for Case 2: Stronger Communities and Everyday Services—",
  },
  {
    startSec: 5.5,
    endSec: 11.5,
    text: "an AI-powered acoustic emergency network built to modernize neighborhood safety.",
  },
];

/** Scene 3 subtitles — timed to 03_problem_solution.mp3 (31.44s actual) */
export const SUBTITLES_SCENE3: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 6.5,
    text: "Our survey of 34 residents and students showed 67.6% fear quiet night streets and 47.1% cite poorly lit areas.",
  },
  {
    startSec: 6.5,
    endSec: 13.5,
    text: "Meanwhile, 82.4% face reporting barriers, with 52.9% not knowing local authority contacts.",
  },
  {
    startSec: 13.5,
    endSec: 19.0,
    text: "AuraSafe bridges night commuters and Linmas guards.",
  },
  {
    startSec: 19.0,
    endSec: 31.0,
    text: "Audio runs 100% on-device—keeping user privacy intact, cutting cloud costs, and strengthening community Siskamling.",
  },
];

/** Scene 4 subtitles — timed to 04_flow_prototype.mp3 (38.40s actual) */
export const SUBTITLES_SCENE4: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 5.0,
    text: "Here's the user flow. Citizens start Night Walk mode or tap manual SOS.",
  },
  {
    startSec: 5.0,
    endSec: 10.5,
    text: "On-device TFLite YAMNet listens passively for screams or crashes.",
  },
  {
    startSec: 10.5,
    endSec: 16.5,
    text: "When triggered, a 10-second vibration countdown lets users cancel false alarms.",
  },
  {
    startSec: 16.5,
    endSec: 24.5,
    text: "If uncancelled, encrypted GPS coordinates stream via Supabase to the Linmas dashboard as a flashing alert.",
  },
  {
    startSec: 24.5,
    endSec: 32.0,
    text: "Once Linmas verifies it, our PostGIS query finds nearby citizens within 500 meters, sending verified alerts and navigation routes",
  },
  {
    startSec: 32.0,
    endSec: 38.0,
    text: "so neighbors can serve as witnesses or give first aid safely—without confronting perpetrators.",
  },
];

/** Scene 5 subtitles — timed to 05_progress_next.mp3 (28.16s actual) */
export const SUBTITLES_SCENE5: SubtitleEntry[] = [
  {
    startSec: 0.0,
    endSec: 7.5,
    text: "Honestly, here's where we stand today. Our Supabase PostGIS tables and 500-meter RPC query are tested and working.",
  },
  {
    startSec: 7.5,
    endSec: 15.0,
    text: "Our fine-tuned YAMNet models are exported to TFLite with 0.81 baseline accuracy, and core Figma designs are ready.",
  },
  {
    startSec: 15.0,
    endSec: 24.5,
    text: "Next, we'll integrate TFLite into Flutter, complete end-to-end realtime routing, and tune for under 15-second latency and 85% recall.",
  },
  {
    startSec: 24.5,
    endSec: 27.5,
    text: "Thank you.",
  },
];
