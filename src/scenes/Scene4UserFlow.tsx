import React from "react";
import {
  Audio,
  Easing,
  Img,
  interpolate,
  OffthreadVideo,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SCENE_FRAMES } from "../config/timing";
import { SUBTITLES_SCENE4 } from "../config/data";
import { BrandHeader } from "../components/BrandHeader";
import { PhoneMockup } from "../components/PhoneMockup";
import { BrowserMockup } from "../components/BrowserMockup";
import { CursorClick, type CursorClickPoint } from "../components/CursorClick";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

// ─── Easy-to-Tune Demo Timing & Click Coordinates (Babak 1) ──
// video_demo_clean.mp4: 608x1280, 60fps, 20.45s (black pillarboxes cleanly cropped)
// Detected screen transitions: 1.33s (Home->NightWalk), 7.27s (NightWalk->Countdown), 18.75s (Countdown->Sent)
export const DEMO_VIDEO_PLAYBACK_RATE = 20.45 / 20.0; // ~1.0225x fits full 20.45s clip in 600 frames

export const DEMO_PHASES = {
  homeEnd: 39,       // ~1.30s -> Home to Night Walk Standby
  standbyEnd: 213,   // ~7.10s -> Night Walk to 10s Countdown
  countdownEnd: 550, // ~18.33s -> 10s Countdown to Signal Sent
} as const;

// Coordinates are % (0–100) relative to inner PhoneMockup content viewport
export const DEMO_CLICKS: CursorClickPoint[] = [
  { frame: 35, x: 72, y: 89 },  // Click "Mulai Night Walk" (bottom-right)
  { frame: 208, x: 78, y: 83 }, // Click "Tekan SOS" (triggers 10s Countdown)
];

// ─── Scene Act Boundaries (Total = 1161 frames / 38.67s) ─────
const SCENE4_TOTAL_FRAMES = SCENE_FRAMES.scene4;
const BABAK1_END = 600; // 0s – 20s: Live Prototype Demo
const BABAK2_END = 905; // 20s – 30.17s (~78%): Linmas Web Dashboard & Verification
// Babak 3: 905 – 1161 (~78% – 100%): PostGIS 500m & Nearby Citizens

// Verified trigger in Babak 2: global frame 712 (23.73s, exact onset of "Once Linmas verifies it")
const BABAK2_VERIFIED_LOCAL_FRAME = 112;
const BABAK2_VERIFIED_GLOBAL_FRAME = BABAK1_END + BABAK2_VERIFIED_LOCAL_FRAME;

// Click on "Validasi: Insiden Darurat Nyata" button after smooth full-width scroll pauses at scrollY=1340
export const LINMAS_VERIFY_CLICKS: CursorClickPoint[] = [
  { frame: BABAK2_VERIFIED_GLOBAL_FRAME - 6, x: 57.6, y: 82.4 },
];

const CROSS_FADE = 6;
const FADE_IN_FRAMES = 6;
const FADE_OUT_FRAMES = 6;
const SAFE_BOTTOM_PX = 160;

// ─── Midnight-Navy Palette ───────────────────────────────────
const BG = "#0B1120";
const CARD_BG = "#111B2E";
const CARD_BORDER = "rgba(148, 163, 184, 0.16)";

const TEXT_PRIMARY = "#F8FAFC";
const TEXT_SECONDARY = "#CBD5E1";
const TEXT_DIM = "#64748B";

const BLUE = "#3B82F6";
const CYAN = "#38BDF8";
const RED = "#EF4444";
const EMERALD = "#10B981";
const AMBER = "#F59E0B";

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

function snappySpring(
  frame: number,
  delayFrames: number,
  fps: number,
  stiffness = 180,
  damping = 22
): number {
  return spring({
    frame: frame - delayFrames,
    fps,
    config: { damping, stiffness, mass: 0.9 },
  });
}

function actEnvelope(
  frame: number,
  start: number,
  end: number,
  isFirst = false,
  isLast = false
): number {
  const fadeIn = isFirst
    ? 1
    : interpolate(frame, [start, start + CROSS_FADE], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  const fadeOut = isLast
    ? 1
    : interpolate(frame, [end - CROSS_FADE, end], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  return Math.min(fadeIn, fadeOut);
}

/** Static subtle grid lines (memoized) */
const StaticGrid = React.memo<{ width: number; height: number }>(
  ({ width, height }) => {
    const cols = 18;
    const rows = 10;
    const cellW = width / cols;
    const cellH = height / rows;
    return (
      <svg
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        width={width}
        height={height}
      >
        {Array.from({ length: cols + 1 }, (_, i) => (
          <line
            key={`v${i}`}
            x1={i * cellW}
            y1={0}
            x2={i * cellW}
            y2={height}
            stroke="rgba(148, 163, 184, 0.04)"
            strokeWidth={1}
          />
        ))}
        {Array.from({ length: rows + 1 }, (_, i) => (
          <line
            key={`h${i}`}
            x1={0}
            y1={i * cellH}
            x2={width}
            y2={i * cellH}
            stroke="rgba(148, 163, 184, 0.04)"
            strokeWidth={1}
          />
        ))}
      </svg>
    );
  }
);

/** Compact animated audio equalizer bars for Phase 2 (Standby YAMNet) */
const MiniAudioWave: React.FC<{ frame: number }> = ({ frame }) => {
  const barCount = 18;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        height: 44,
        marginTop: 28,
      }}
    >
      {Array.from({ length: barCount }, (_, i) => {
        const wave =
          0.35 +
          0.45 * Math.abs(Math.sin(frame * 0.2 + i * 0.65)) +
          0.2 * Math.abs(Math.cos(frame * 0.13 - i * 0.4));
        const scaleY = Math.max(0.15, Math.min(1.0, wave));
        return (
          <div
            key={i}
            style={{
              width: 6,
              height: 44,
              borderRadius: 3,
              backgroundColor: i % 3 === 0 ? CYAN : BLUE,
              transform: `scaleY(${scaleY})`,
              transformOrigin: "center center",
              willChange: "transform",
            }}
          />
        );
      })}
    </div>
  );
};

/** Synchronized pulsing status bar/wave for Phase 3 (Countdown) — no artificial digit clash */
const VibrationStatusIndicator: React.FC<{ frame: number }> = ({ frame }) => {
  const pulse = interpolate(Math.sin(frame * 0.35), [-1, 1], [0.4, 1.0]);
  const barCycle = ((frame - DEMO_PHASES.standbyEnd) % 45) / 45;
  const barSweep = interpolate(barCycle, [0, 1], [0.15, 1.0]);

  return (
    <div
      style={{
        marginTop: 28,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        width: 360,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            backgroundColor: RED,
            opacity: pulse,
          }}
        />
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 15,
            fontWeight: 600,
            color: "#FCA5A5",
            letterSpacing: "0.06em",
          }}
        >
          VIBRATION ALERT ACTIVE
        </span>
      </div>

      {/* Smooth pulsing red status track */}
      <div
        style={{
          width: "100%",
          height: 8,
          backgroundColor: "#1E293B",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            backgroundColor: RED,
            borderRadius: 4,
            opacity: pulse,
            transform: `scaleX(${barSweep})`,
            transformOrigin: "left center",
            willChange: "transform, opacity",
          }}
        />
      </div>
    </div>
  );
};

// ─── BABAK 1 (0–600): Live Prototype Video + Pointing Hand Overlay ─
const Babak1LivePrototype: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const envOpacity = actEnvelope(frame, 0, BABAK1_END, true, false);
  const driftScale = interpolate(frame, [0, BABAK1_END], [1.0, 1.022], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const phoneSpring = snappySpring(frame, 2, fps);

  const phaseIndex =
    frame < DEMO_PHASES.homeEnd
      ? 0
      : frame < DEMO_PHASES.standbyEnd
        ? 1
        : frame < DEMO_PHASES.countdownEnd
          ? 2
          : 3;

  const phaseStartFrame =
    phaseIndex === 0
      ? 0
      : phaseIndex === 1
        ? DEMO_PHASES.homeEnd
        : phaseIndex === 2
          ? DEMO_PHASES.standbyEnd
          : DEMO_PHASES.countdownEnd;

  const phaseSpring = snappySpring(frame, phaseStartFrame, fps, 180, 22);
  const phaseOpacity = interpolate(phaseSpring, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const phaseY = interpolate(phaseSpring, [0, 1], [16, 0]);

  const pulseAlpha = interpolate(
    Math.sin(frame * 0.25),
    [-1, 1],
    [0.38, 0.95]
  );
  const phoneBorderAccent =
    phaseIndex === 2
      ? `rgba(239, 68, 68, ${pulseAlpha})`
      : phaseIndex === 3
        ? EMERALD
        : phaseIndex === 1
          ? CYAN
          : BLUE;

  const phasesMeta = [
    {
      accent: BLUE,
      tag: "Interactive Prototype",
      title: "Hands-Free Night Walk & SOS",
      desc: "Citizens toggle Night Walk before walking home or hold manual SOS for instant emergency response.",
    },
    {
      accent: CYAN,
      tag: "Listening for screams & crashes",
      title: "Passive On-Device YAMNet",
      desc: "TFLite audio inference runs 100% locally in real time—no recordings ever leave the device.",
    },
    {
      accent: RED,
      tag: "Prevents false alarms before sending GPS",
      title: "10-Second Cancel Window",
      desc: "Vibration alert gives users 10 seconds to cancel accidental triggers before dispatching encrypted GPS.",
    },
    {
      accent: EMERALD,
      tag: "Streamed live to Linmas via Supabase",
      title: "Encrypted GPS Dispatched",
      desc: "Live distress signal, decibel peak, and verified coordinates stream directly to the Linmas center.",
    },
  ];

  const activeMeta = phasesMeta[phaseIndex];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 88px",
        display: "flex",
        alignItems: "center",
        gap: 64,
        opacity: envOpacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Left/Center (~46%): LARGE PhoneMockup playing cropped video_demo_clean.mp4 + Unclipped Hand Overlay */}
      <div
        style={{
          flex: 46,
          display: "flex",
          justifyContent: "center",
          opacity: interpolate(phoneSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(phoneSpring, [0, 1], [20, 0])}px) scale(${interpolate(phoneSpring, [0, 1], [0.97, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <PhoneMockup
          height={700}
          tilt={2}
          borderAccent={phoneBorderAccent}
          overlay={
            <CursorClick clicks={DEMO_CLICKS} initialPos={{ x: 52, y: 60 }} />
          }
        >
          {/* Precision-cropped 608x1280 demo video — fills content viewport cleanly without black bars */}
          <OffthreadVideo
            src={staticFile("demo/video_demo_clean.mp4")}
            muted
            playbackRate={DEMO_VIDEO_PLAYBACK_RATE}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              backgroundColor: "#F8FAFC",
              display: "block",
            }}
          />
        </PhoneMockup>
      </div>

      {/* Right (~54%): Dynamic Phase Explanation Panel */}
      <div
        style={{
          flex: 54,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          paddingRight: 24,
        }}
      >
        {/* Phase Step Indicator Dots */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 28,
          }}
        >
          {phasesMeta.map((p, idx) => (
            <div
              key={p.title}
              style={{
                width: idx === phaseIndex ? 36 : 12,
                height: 4,
                borderRadius: 2,
                backgroundColor:
                  idx === phaseIndex
                    ? p.accent
                    : idx < phaseIndex
                      ? EMERALD
                      : "#1E293B",
              }}
            />
          ))}
        </div>

        {/* Phase Content */}
        <div
          style={{
            opacity: phaseOpacity,
            transform: `translateY(${phaseY}px)`,
            willChange: "transform, opacity",
          }}
        >
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 20,
              fontWeight: 600,
              color: activeMeta.accent,
              letterSpacing: "-0.01em",
            }}
          >
            {activeMeta.tag}
          </div>

          <h2
            style={{
              margin: "12px 0 0 0",
              fontFamily: FONT_SANS,
              fontSize: 48,
              fontWeight: 800,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.03em",
              lineHeight: 1.12,
            }}
          >
            {activeMeta.title}
          </h2>

          <p
            style={{
              margin: "20px 0 0 0",
              fontFamily: FONT_SANS,
              fontSize: 22,
              fontWeight: 400,
              color: TEXT_SECONDARY,
              lineHeight: 1.5,
              maxWidth: 680,
            }}
          >
            {activeMeta.desc}
          </p>

          {phaseIndex === 1 && <MiniAudioWave frame={frame} />}

          {phaseIndex === 2 && <VibrationStatusIndicator frame={frame} />}

          {phaseIndex === 3 && (
            <div
              style={{
                marginTop: 28,
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  backgroundColor: EMERALD,
                }}
              />
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  fontWeight: 600,
                  color: EMERALD,
                  letterSpacing: "0.06em",
                }}
              >
                CASE #AS-2025-0892 • 89 dB DISTRESS SENT
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── BABAK 2 (600–905): Linmas Web Dashboard (linmas_main.png) & Verification ──
const Babak2LinmasVerify: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - BABAK1_END);
  const envOpacity = actEnvelope(frame, BABAK1_END, BABAK2_END, false, false);
  const driftScale = interpolate(
    frame,
    [BABAK1_END, BABAK2_END],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const laptopSpring = snappySpring(localFrame, 2, fps);

  const isVerified = localFrame >= BABAK2_VERIFIED_LOCAL_FRAME;
  const verifiedElapsed = Math.max(0, localFrame - BABAK2_VERIFIED_LOCAL_FRAME);

  const pulseAlpha = interpolate(
    Math.sin(localFrame * 0.25),
    [-1, 1],
    [0.35, 0.95]
  );
  const blinkOpacity = interpolate(
    Math.sin(localFrame * 0.38),
    [-1, 1],
    [0.45, 1.0]
  );
  const browserBorderAccent = isVerified
    ? EMERALD
    : `rgba(239, 68, 68, ${pulseAlpha})`;

  const bannerSlideY = interpolate(localFrame, [0, 10], [-42, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const scrollY = interpolate(localFrame, [20, 84], [0, 1340], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const overlaySpring = spring({
    frame: verifiedElapsed,
    fps,
    config: { damping: 14, stiffness: 220, mass: 0.9 },
  });
  const overlayScale = interpolate(overlaySpring, [0, 1], [0.85, 1.0]);
  const overlayOpacity = interpolate(overlaySpring, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const checkLength = 42;
  const checkDrawOffset = interpolate(
    verifiedElapsed,
    [2, 14],
    [checkLength, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const rippleProgress = interpolate(verifiedElapsed, [2, 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rippleScale = interpolate(rippleProgress, [0, 1], [1.0, 2.0]);
  const rippleOpacity = interpolate(rippleProgress, [0, 1], [0.7, 0]);

  const topBanner = (
    <div
      style={{
        height: 38,
        backgroundColor: isVerified ? "#065F46" : "#7F1D1D",
        borderBottom: isVerified ? `1px solid ${EMERALD}` : `1px solid ${RED}`,
        padding: "0 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        transform: `translateY(${bannerSlideY}px)`,
        willChange: "transform",
      }}
    >
      {isVerified ? (
        <>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13.5,
              fontWeight: 700,
              color: "#FFFFFF",
              letterSpacing: "0.06em",
            }}
          >
            ✓ INCIDENT VERIFIED — DISPATCHING TO 500M CITIZENS
          </span>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 12,
              fontWeight: 500,
              color: "#A7F3D0",
            }}
          >
            SEKTOR 04 • ACTIVE RESPONSE
          </span>
        </>
      ) : (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              opacity: blinkOpacity,
            }}
          >
            <div
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                backgroundColor: "#FCA5A5",
              }}
            />
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 13.5,
                fontWeight: 700,
                color: "#FFFFFF",
                letterSpacing: "0.06em",
              }}
            >
              ● LIVE SOS ALERT — DISTRESS DETECTED
            </span>
          </div>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 12,
              fontWeight: 500,
              color: "#FECACA",
            }}
          >
            CASE #AS-2025-0892 • 89 dB
          </span>
        </>
      )}
    </div>
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: envOpacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      <div
        style={{
          position: "relative",
          opacity: interpolate(laptopSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(laptopSpring, [0, 1], [18, 0])}px) scale(${interpolate(laptopSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <BrowserMockup
          src="demo/linmas_main.png"
          width={1160}
          height={670}
          url="linmas.aurasafe.app"
          objectFit="cover"
          scrollY={scrollY}
          viewportBg="#F7F9FF"
          topBanner={topBanner}
          borderAccent={browserBorderAccent}
          overlay={
            <CursorClick
              clicks={LINMAS_VERIFY_CLICKS}
              initialPos={{ x: 74, y: 60 }}
            />
          }
        />

        {/* Verification Overlay Card — Pops in top-center of dashboard */}
        {isVerified && (
          <div
            style={{
              position: "absolute",
              top: 120,
              left: "50%",
              transform: `translateX(-50%) scale(${overlayScale})`,
              opacity: overlayOpacity,
              zIndex: 35,
              backgroundColor: "#064E3B",
              border: `2px solid ${EMERALD}`,
              borderRadius: 16,
              padding: "22px 34px",
              display: "flex",
              alignItems: "center",
              gap: 24,
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
              willChange: "transform, opacity",
            }}
          >
            <div
              style={{
                position: "relative",
                width: 60,
                height: 60,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  border: `2px solid ${EMERALD}`,
                  transform: `scale(${rippleScale})`,
                  opacity: rippleOpacity,
                  pointerEvents: "none",
                  willChange: "transform, opacity",
                }}
              />

              <div
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: "50%",
                  backgroundColor: EMERALD,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg width={32} height={32} viewBox="0 0 32 32" fill="none">
                  <path
                    d="M7.5 16.5 L13.5 22.5 L24.5 10.5"
                    stroke="#FFFFFF"
                    strokeWidth={3.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={checkLength}
                    strokeDashoffset={checkDrawOffset}
                  />
                </svg>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 30,
                  fontWeight: 800,
                  color: "#FFFFFF",
                  letterSpacing: "-0.02em",
                  lineHeight: 1.1,
                }}
              >
                INCIDENT VERIFIED
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 17,
                  fontWeight: 500,
                  color: "#A7F3D0",
                }}
              >
                Broadcasting to citizens within 500m...
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── BABAK 3 (905–1161): PostGIS 500m & Nearby Citizens ──────
const Babak3PostgisNearby: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const localFrame = Math.max(0, frame - BABAK2_END);
  const envOpacity = actEnvelope(
    frame,
    BABAK2_END,
    SCENE4_TOTAL_FRAMES,
    false,
    true
  );
  const driftScale = interpolate(
    frame,
    [BABAK2_END, SCENE4_TOTAL_FRAMES],
    [1.0, 1.022],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const leftSpring = snappySpring(localFrame, 2, fps);
  const rightSpring = snappySpring(localFrame, 8, fps);

  const radarCycle1 = (localFrame % 60) / 60;
  const radarCycle2 = ((localFrame + 30) % 60) / 60;
  const ring1Scale = interpolate(radarCycle1, [0, 1], [0.15, 1.0]);
  const ring1Opacity = interpolate(radarCycle1, [0, 0.7, 1], [0.8, 0.35, 0]);
  const ring2Scale = interpolate(radarCycle2, [0, 1], [0.15, 1.0]);
  const ring2Opacity = interpolate(radarCycle2, [0, 0.7, 1], [0.65, 0.25, 0]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "0 88px",
        display: "flex",
        alignItems: "center",
        gap: 56,
        opacity: envOpacity,
        transform: `scale(${driftScale})`,
        transformOrigin: "center center",
        willChange: "transform, opacity",
      }}
    >
      {/* Left (~56%): Zoomed PostGIS Result + 70.72m Badge + Pulsing 500m Radar */}
      <div
        style={{
          flex: 56,
          display: "flex",
          flexDirection: "column",
          gap: 22,
          opacity: interpolate(leftSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(leftSpring, [0, 1], [18, 0])}px) scale(${interpolate(leftSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: `2px solid rgba(16, 185, 129, 0.45)`,
            borderRadius: 12,
            overflow: "hidden",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.45)",
          }}
        >
          <div
            style={{
              width: "100%",
              height: 185,
              overflow: "hidden",
              position: "relative",
              borderBottom: "1px dashed #CBD5E1",
            }}
          >
            <Img
              src={staticFile("demo/postgis_result.jpg")}
              style={{
                width: "100%",
                height: "auto",
                display: "block",
                transform: "translateY(-18px)",
              }}
            />
          </div>

          <div
            style={{
              width: "100%",
              height: 235,
              overflow: "hidden",
              position: "relative",
            }}
          >
            <Img
              src={staticFile("demo/postgis_result.jpg")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "left bottom",
                display: "block",
              }}
            />
          </div>
        </div>

        <div
          style={{
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderRadius: 12,
            padding: "18px 28px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 28,
          }}
        >
          <div>
            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: 54,
                fontWeight: 800,
                color: EMERALD,
                fontVariantNumeric: "tabular-nums",
                lineHeight: 1.0,
                letterSpacing: "-0.025em",
              }}
            >
              70.72m
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: FONT_SANS,
                fontSize: 19,
                fontWeight: 500,
                color: TEXT_SECONDARY,
              }}
            >
              Within 500m Radius
            </div>
          </div>

          <div
            style={{
              position: "relative",
              width: 150,
              height: 150,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 4,
                borderRadius: "50%",
                border: `2px solid ${BLUE}`,
                transform: `scale(${ring1Scale})`,
                opacity: ring1Opacity,
                willChange: "transform, opacity",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 4,
                borderRadius: "50%",
                border: `1.5px solid ${EMERALD}`,
                transform: `scale(${ring2Scale})`,
                opacity: ring2Opacity,
                willChange: "transform, opacity",
              }}
            />

            <svg width={150} height={150} viewBox="0 0 150 150">
              <circle cx={75} cy={75} r={24} fill="none" stroke="#1E293B" strokeWidth={1.5} />
              <circle cx={75} cy={75} r={48} fill="none" stroke="#1E293B" strokeWidth={1.5} />
              <circle
                cx={75}
                cy={75}
                r={71}
                fill="none"
                stroke="#334155"
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              <line x1={75} y1={4} x2={75} y2={146} stroke="#1E293B" strokeWidth={1} />
              <line x1={4} y1={75} x2={146} y2={75} stroke="#1E293B" strokeWidth={1} />
              <line
                x1={75}
                y1={75}
                x2={92}
                y2={64}
                stroke={CYAN}
                strokeWidth={2}
                strokeDasharray="2 2"
              />
              <circle cx={75} cy={75} r={6} fill={RED} />
              <circle
                cx={92}
                cy={64}
                r={5.5}
                fill={EMERALD}
                stroke={TEXT_PRIMARY}
                strokeWidth={1.5}
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Right (~44%): Clean Safety Note + LARGE PhoneMockup */}
      <div
        style={{
          flex: 44,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          opacity: interpolate(rightSpring, [0, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transform: `translateY(${interpolate(rightSpring, [0, 1], [18, 0])}px) scale(${interpolate(rightSpring, [0, 1], [0.98, 1.0])})`,
          willChange: "transform, opacity",
        }}
      >
        <div
          style={{
            backgroundColor: CARD_BG,
            border: `1px solid ${CARD_BORDER}`,
            borderLeft: `4px solid ${AMBER}`,
            borderRadius: 8,
            padding: "12px 20px",
          }}
        >
          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 18,
              fontWeight: 600,
              color: TEXT_PRIMARY,
            }}
          >
            Witness or First Aid Only —{" "}
            <span style={{ color: AMBER }}>Never Confront</span>
          </span>
        </div>

        <PhoneMockup
          src="demo/figma_nearby.png"
          height={670}
          tilt={-2}
          borderAccent={EMERALD}
        />
      </div>
    </div>
  );
};

// ─── Scene4UserFlow ──────────────────────────────────────────
export const Scene4UserFlow: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const sceneOpacity = interpolate(frame, [0, FADE_IN_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const fadeOutOpacity = interpolate(
    frame,
    [SCENE4_TOTAL_FRAMES - FADE_OUT_FRAMES, SCENE4_TOTAL_FRAMES - 1],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const activeAct = frame < BABAK1_END ? 1 : frame < BABAK2_END ? 2 : 3;

  const isAlertSignal =
    (activeAct === 1 &&
      frame >= DEMO_PHASES.standbyEnd &&
      frame < DEMO_PHASES.countdownEnd) ||
    (activeAct === 2 && frame - BABAK1_END < BABAK2_VERIFIED_LOCAL_FRAME);

  const cornerDisclaimer =
    activeAct === 3 ? "Early Test • PostGIS" : "UI Mockup";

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
      <Audio src={staticFile("audio/04_flow_prototype.mp3")} volume={1.0} />

      {/* SFX: Whoosh on Scene start, Babak 2 entry, and Babak 3 entry */}
      <Sequence durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={BABAK1_END} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>
      <Sequence from={BABAK2_END} durationInFrames={32}>
        <Audio src={staticFile("SFX/woosh.mp3")} trimBefore={3} volume={0.22} />
      </Sequence>

      {/* SFX: Alert chime on Countdown phase & Babak 2 Live SOS Alert */}
      <Sequence from={DEMO_PHASES.standbyEnd} durationInFrames={45}>
        <Audio src={staticFile("SFX/alert.mp3")} volume={0.22} />
      </Sequence>
      <Sequence from={BABAK1_END} durationInFrames={45}>
        <Audio src={staticFile("SFX/alert.mp3")} volume={0.22} />
      </Sequence>

      {/* SFX: Verified chime when Linmas verifies */}
      <Sequence from={BABAK2_VERIFIED_GLOBAL_FRAME} durationInFrames={25}>
        <Audio src={staticFile("SFX/verified.mp3")} volume={0.26} />
      </Sequence>

      {/* Static radial gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 65% 48% at 50% 24%, rgba(30, 58, 138, 0.24) 0%, transparent 72%)",
          pointerEvents: "none",
        }}
      />

      {/* Static grid */}
      <StaticGrid width={width} height={height} />

      {/* Safe workspace above bottom: 160px */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: SAFE_BOTTOM_PX,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <BrandHeader signalColor={isAlertSignal ? RED : BLUE} />

        {/* Plain corner transparency text */}
        <div
          style={{
            padding: "8px 88px 0 88px",
            display: "flex",
            justifyContent: "flex-end",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 13,
              fontWeight: 500,
              color: TEXT_DIM,
            }}
          >
            {cornerDisclaimer}
          </span>
        </div>

        {/* 3 Acts */}
        <div style={{ flex: 1, position: "relative" }}>
          {frame <= BABAK1_END + CROSS_FADE && (
            <Babak1LivePrototype frame={frame} fps={fps} />
          )}

          {frame >= BABAK1_END - CROSS_FADE &&
            frame <= BABAK2_END + CROSS_FADE && (
              <Babak2LinmasVerify frame={frame} fps={fps} />
            )}

          {frame >= BABAK2_END - CROSS_FADE && (
            <Babak3PostgisNearby frame={frame} fps={fps} />
          )}
        </div>
      </div>

      {/* Subtitles */}
      <SubtitleOverlay subtitles={SUBTITLES_SCENE4} fps={fps} />

      {/* #0B1120 fade-out overlay (last 6 frames) */}
      {fadeOutOpacity > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: BG,
            opacity: fadeOutOpacity,
            zIndex: 200,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
};
