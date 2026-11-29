import React from "react";
import {
  Audio,
  interpolate,
  Loop,
  OffthreadVideo,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FPS, SCENE_DURATIONS_SEC } from "../config/timing";
import { SUBTITLES_SCENE1 } from "../config/data";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

// ─── Palette ─────────────────────────────────────────────────
const BG = "#0B1120";
const CYAN = "#38BDF8";
const RED = "#EF4444";
const TEXT_PRIMARY = "#F8FAFC";
const TEXT_MUTED = "#94A3B8";

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

// ─── Timing (Synced to 01_hook.mp3 = 6.80s) ─────────────────
// 0.00s – 2.50s (frame 0..75):   "Quiet street." (calm 41–44 dB #38BDF8)
// 2.50s – 4.20s (frame 75..126): "Sudden danger." (alert SFX, 89.4 dB #EF4444, 2.5x waveform, shake)
// 4.20s – 7.07s (frame 126..213):"No time to unlock your phone."
const SCENE1_TOTAL_FRAMES = Math.ceil(SCENE_DURATIONS_SEC.scene1 * FPS);
const DANGER_START_FRAME = 75;
const PHRASE2_START_FRAME = 126;

// night_walk_bg.mp4 is 5.875s (177 frames @ 30fps) -> loop cleanly
const BG_VIDEO_FRAMES = Math.ceil(5.875 * FPS);
const FADE_IN_FRAMES = 6;
const FADE_OUT_FRAMES = 6;
const SAFE_BOTTOM_PX = 160;

// 32 Symmetric Waveform Bars
const BAR_COUNT = 32;
const BAR_W = 11;
const BAR_GAP = 8;
const MAX_WAVE_H = 82; // Max bar height during danger surge

// Pre-parsed color channels (#38BDF8 -> #EF4444)
const CYAN_RGB = { r: 0x38, g: 0xbd, b: 0xf8 };
const RED_RGB = { r: 0xef, g: 0x44, b: 0x44 };

function mixCyanToRed(t: number): string {
  const r = Math.round(CYAN_RGB.r + (RED_RGB.r - CYAN_RGB.r) * t);
  const g = Math.round(CYAN_RGB.g + (RED_RGB.g - CYAN_RGB.g) * t);
  const b = Math.round(CYAN_RGB.b + (RED_RGB.b - CYAN_RGB.b) * t);
  return `rgb(${r},${g},${b})`;
}

// ─── Symmetric Bell-Shaped Waveform Row ──────────────────────
const SymmetricWaveform: React.FC<{
  frame: number;
  dangerMix: number;
}> = ({ frame, dangerMix }) => {
  const barColor = mixCyanToRed(dangerMix);

  // Surge multiplier: calm 0.36 -> danger 0.92 (~2.55x taller)
  const amplitudeMultiplier = interpolate(dangerMix, [0, 1], [0.36, 0.92]);
  const totalW = BAR_COUNT * (BAR_W + BAR_GAP) - BAR_GAP;

  const rowOpacity = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: BAR_GAP,
        width: totalW,
        height: MAX_WAVE_H,
        opacity: rowOpacity,
      }}
    >
      {Array.from({ length: BAR_COUNT }, (_, i) => {
        // Symmetric bell envelope with small edge floor so all 32 bars stay visible (zero gaps)
        const bell = 0.16 + 0.84 * Math.sin((i / 31) * Math.PI);
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.22 + i * 0.55));
        const scaleY = Math.max(0.08, Math.min(1.0, bell * pulse * amplitudeMultiplier));

        return (
          <div
            key={i}
            style={{
              width: BAR_W,
              height: MAX_WAVE_H,
              borderRadius: 5,
              backgroundColor: barColor,
              transform: `scaleY(${scaleY})`,
              transformOrigin: "center center",
              willChange: "transform",
              flexShrink: 0,
            }}
          />
        );
      })}
    </div>
  );
};

// ─── KineticWord ─────────────────────────────────────────────
const KineticWord: React.FC<{
  word: string;
  delay: number;
  frame: number;
  fps: number;
  color?: string;
  size?: number;
  weight?: number;
}> = ({
  word,
  delay,
  frame,
  fps,
  color = TEXT_PRIMARY,
  size = 104,
  weight = 800,
}) => {
  const progress = spring({
    frame: frame - delay,
    fps,
    config: { damping: 16, stiffness: 190, mass: 0.85 },
  });
  const opacity = interpolate(progress, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const translateY = interpolate(progress, [0, 1], [24, 0]);
  const scale = interpolate(progress, [0, 1], [0.92, 1]);

  return (
    <span
      style={{
        display: "inline-block",
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity,
        color,
        fontSize: size,
        fontWeight: weight,
        fontFamily: FONT_SANS,
        letterSpacing: "-0.03em",
        lineHeight: 1.1,
        marginRight: "0.22em",
        willChange: "transform, opacity",
      }}
    >
      {word}
    </span>
  );
};

// ─── Scene1Hook ──────────────────────────────────────────────
export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // Smooth zoom-in 1.0 -> 1.08 across entire scene
  const bgScale = interpolate(frame, [0, SCENE1_TOTAL_FRAMES], [1.0, 1.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Scene fade-in & fade-out overlay
  const sceneOpacity = interpolate(frame, [0, FADE_IN_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOutOverlayOpacity = interpolate(
    frame,
    [SCENE1_TOTAL_FRAMES - FADE_OUT_FRAMES, SCENE1_TOTAL_FRAMES - 1],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Calm -> Danger transition (starts right at DANGER_START_FRAME = 75)
  const dangerMix = interpolate(
    frame,
    [DANGER_START_FRAME, DANGER_START_FRAME + 10],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Minimalist Night Telemetry dB readout:
  // Calm: fluctuates smoothly 41–44 dB -> surges rapidly to 89.4 dB at DANGER_START_FRAME
  const calmDb = 42.5 + 1.4 * Math.sin(frame * 0.14);
  const peakDb = 89.4 + 0.15 * Math.sin(frame * 0.45);
  const currentDb = interpolate(dangerMix, [0, 1], [calmDb, peakDb]).toFixed(1);
  const telemetryColor = dangerMix > 0.4 ? RED : CYAN;
  const dotPulse = interpolate(Math.sin(frame * 0.35), [-1, 1], [0.45, 1.0]);

  // Subtle horizontal micro-impact shake (±3px for 6 frames when "Sudden danger." hits)
  const shakeElapsed = frame - DANGER_START_FRAME;
  const microShakeX =
    shakeElapsed >= 0 && shakeElapsed <= 6
      ? Math.sin(shakeElapsed * 2.5) * 3 * (1 - shakeElapsed / 6)
      : 0;

  // Phrase transitions
  const phrase1Opacity = interpolate(
    frame,
    [PHRASE2_START_FRAME - 6, PHRASE2_START_FRAME + 4],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const phrase2Opacity = interpolate(
    frame,
    [PHRASE2_START_FRAME, PHRASE2_START_FRAME + 6],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <div
      style={{
        width,
        height,
        backgroundColor: BG,
        position: "relative",
        overflow: "hidden",
        opacity: sceneOpacity,
      }}
    >
      {/* Narration */}
      <Audio src={staticFile("audio/01_hook.mp3")} volume={1.0} />

      {/* SFX: Alert chime synchronized right when "Sudden danger." hits */}
      <Sequence from={DANGER_START_FRAME} durationInFrames={45}>
        <Audio src={staticFile("SFX/alert.mp3")} volume={0.25} />
      </Sequence>

      {/* Layer 0: Looped Background Video with smooth 1.0 -> 1.08 zoom */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${bgScale})`,
          transformOrigin: "center center",
          willChange: "transform",
        }}
      >
        <Loop durationInFrames={BG_VIDEO_FRAMES}>
          <OffthreadVideo
            src={staticFile("demo/night_walk_bg.mp4")}
            muted
            style={{
              objectFit: "cover",
              width: "100%",
              height: "100%",
              display: "block",
            }}
          />
        </Loop>
      </div>

      {/* Layer 1: Dark Navy Scrim (#0B1120 ~0.58) + subtle bottom vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(11, 17, 32, 0.58)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 300,
          background:
            "linear-gradient(to top, rgba(11, 17, 32, 0.90) 0%, rgba(11, 17, 32, 0) 100%)",
        }}
      />

      {/* Layer 2: Minimalist Night Telemetry (Top Corners) */}
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 72,
          fontFamily: FONT_MONO,
          fontSize: 14,
          fontWeight: 500,
          color: TEXT_MUTED,
          letterSpacing: "0.08em",
        }}
      >
        22:41 WIB&nbsp;&nbsp;•&nbsp;&nbsp;QUIET STREET
      </div>

      <div
        style={{
          position: "absolute",
          top: 44,
          right: 72,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            backgroundColor: telemetryColor,
            opacity: dangerMix > 0.4 ? dotPulse : 0.9,
          }}
        />
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 16,
            fontWeight: 700,
            color: telemetryColor,
            fontVariantNumeric: "tabular-nums",
            letterSpacing: "0.04em",
          }}
        >
          {currentDb} dB
        </span>
      </div>

      {/* Layer 3: Safe Main Content Zone (above bottom: 160px) */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: SAFE_BOTTOM_PX,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 54,
        }}
      >
        {/* Kinetic Typography Block with micro-impact shake */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 250,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `translateX(${microShakeX}px)`,
            willChange: "transform",
          }}
        >
          {/* Phrase 1: "Quiet street." -> "Sudden danger." */}
          <div
            style={{
              position: "absolute",
              textAlign: "center",
              padding: "0 120px",
              opacity: phrase1Opacity,
            }}
          >
            <div>
              <KineticWord
                word="Quiet"
                delay={2}
                frame={frame}
                fps={fps}
                color={TEXT_PRIMARY}
                size={108}
                weight={800}
              />
              <KineticWord
                word="street."
                delay={8}
                frame={frame}
                fps={fps}
                color={TEXT_PRIMARY}
                size={108}
                weight={800}
              />
            </div>

            {frame >= DANGER_START_FRAME - 2 && (
              <div style={{ marginTop: 8 }}>
                <KineticWord
                  word="Sudden"
                  delay={DANGER_START_FRAME}
                  frame={frame}
                  fps={fps}
                  color={RED}
                  size={108}
                  weight={800}
                />
                <KineticWord
                  word="danger."
                  delay={DANGER_START_FRAME + 5}
                  frame={frame}
                  fps={fps}
                  color={RED}
                  size={108}
                  weight={800}
                />
              </div>
            )}
          </div>

          {/* Phrase 2: "No time to unlock your phone." */}
          {frame >= PHRASE2_START_FRAME - 2 && (
            <div
              style={{
                position: "absolute",
                textAlign: "center",
                padding: "0 120px",
                opacity: phrase2Opacity,
              }}
            >
              <div>
                {["No", "time", "to"].map((w, i) => (
                  <KineticWord
                    key={w}
                    word={w}
                    delay={PHRASE2_START_FRAME + i * 4}
                    frame={frame}
                    fps={fps}
                    color={TEXT_PRIMARY}
                    size={98}
                    weight={800}
                  />
                ))}
              </div>
              <div style={{ marginTop: 8 }}>
                {["unlock", "your", "phone."].map((w, i) => (
                  <KineticWord
                    key={w}
                    word={w}
                    delay={PHRASE2_START_FRAME + 12 + i * 4}
                    frame={frame}
                    fps={fps}
                    color={RED}
                    size={98}
                    weight={800}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 32-Bar Symmetric Acoustic Waveform */}
        <SymmetricWaveform frame={frame} dangerMix={dangerMix} />
      </div>

      {/* Subtitles */}
      <SubtitleOverlay subtitles={SUBTITLES_SCENE1} fps={fps} />

      {/* Dark #0B1120 fade-out overlay (last 6 frames) */}
      {fadeOutOverlayOpacity > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: BG,
            opacity: fadeOutOverlayOpacity,
            zIndex: 200,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
};
