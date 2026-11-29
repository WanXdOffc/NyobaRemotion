import React from "react";
import {
  Audio,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export interface CursorClickPoint {
  /** Frame (relative to enclosing scene) when the click lands */
  frame: number;
  /** Horizontal hotspot coordinate in percent (0–100) relative to container */
  x: number;
  /** Vertical hotspot coordinate in percent (0–100) relative to container */
  y: number;
}

interface CursorClickProps {
  clicks: CursorClickPoint[];
  /** Starting coordinate before the first glide */
  initialPos?: { x: number; y: number };
  /** Hand icon size in px (default 66) */
  size?: number;
  /** Click SFX volume (default 0.4) */
  sfxVolume?: number;
}

const GLIDE_DURATION = 22;
const PRESS_DURATION = 10;
const RIPPLE_DURATION = 16;
const IDLE_HIDE_THRESHOLD = 45;

// Index fingertip hotspot inside 66x66 viewBox
const HOTSPOT_X = 23;
const HOTSPOT_Y = 8;

/**
 * Large, highly visible 66px Pointing Hand cursor with deterministic click animation:
 * - Natural wrist tilt while gliding (`-6deg -> 0deg`)
 * - Tactile tap press (`scale 1 -> 0.82 -> 1`, `translateY 0 -> 5px -> 0`, `rotate 0 -> -10deg -> 0`)
 * - Touch Highlight glow dot (`rgba(59, 130, 246, 0.45)`) + Double Ripple rings (`#3B82F6` + `#FFFFFF`)
 * - Crisp static SVG drop shadow (zero `filter: blur`, zero CSS animations)
 */
export const CursorClick: React.FC<CursorClickProps> = ({
  clicks,
  initialPos = { x: 50, y: 58 },
  size = 66,
  sfxVolume = 0.4,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (clicks.length === 0) return null;

  let currentX = initialPos.x;
  let currentY = initialPos.y;
  let visibility = 0;
  let glideTilt = 0;

  for (let i = 0; i < clicks.length; i++) {
    const c = clicks[i];
    const prev = i === 0 ? initialPos : clicks[i - 1];
    const next = i < clicks.length - 1 ? clicks[i + 1] : null;

    const glideStart = Math.max(0, c.frame - GLIDE_DURATION);
    const segmentEnd = next
      ? Math.max(c.frame + RIPPLE_DURATION + 4, next.frame - GLIDE_DURATION)
      : c.frame + RIPPLE_DURATION + 12;

    if (frame >= glideStart && frame <= segmentEnd) {
      const moveProgress = spring({
        frame: frame - glideStart,
        fps,
        config: { damping: 18, stiffness: 150, mass: 0.9 },
      });
      const clampedMove = Math.max(0, Math.min(1, moveProgress));
      currentX = prev.x + (c.x - prev.x) * clampedMove;
      currentY = prev.y + (c.y - prev.y) * clampedMove;

      // Natural wrist tilt during flight (-6deg -> 0deg)
      glideTilt = interpolate(clampedMove, [0, 0.65, 1], [-6, -2.5, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

      const fadeIn = interpolate(frame, [glideStart, glideStart + 6], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const shouldHideAfter =
        !next || next.frame - c.frame > IDLE_HIDE_THRESHOLD;
      const fadeOut = shouldHideAfter
        ? interpolate(
            frame,
            [c.frame + RIPPLE_DURATION + 2, c.frame + RIPPLE_DURATION + 10],
            [1, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        : 1;

      visibility = Math.min(fadeIn, fadeOut);
      break;
    }
  }

  // Tactile press animation over 10 frames:
  // scale: 1 -> 0.82 -> 1, translateY: 0 -> 5px -> 0, rotate: 0 -> -10deg -> 0
  let pressScale = 1.0;
  let pressY = 0;
  let pressRotate = 0;

  for (const c of clicks) {
    if (frame >= c.frame && frame <= c.frame + PRESS_DURATION) {
      const elapsed = frame - c.frame;
      pressScale = interpolate(
        elapsed,
        [0, 4, PRESS_DURATION],
        [1.0, 0.82, 1.0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
      pressY = interpolate(elapsed, [0, 4, PRESS_DURATION], [0, 5, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      pressRotate = interpolate(
        elapsed,
        [0, 4, PRESS_DURATION],
        [0, -10, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
      break;
    }
  }

  const totalRotate = glideTilt + pressRotate;
  const hotspotScale = size / 66;
  const offsetX = HOTSPOT_X * hotspotScale;
  const offsetY = HOTSPOT_Y * hotspotScale;

  // Hand path in 66x66 viewBox (index fingertip centered at (23, 8))
  const handPath =
    "M 19 8 C 19 5.2, 27 5.2, 27 8 L 27 23 C 29 20.5, 35.5 20.5, 36 24.5 C 38 22, 44.5 22, 45 26.5 C 47 24.5, 53 25.5, 53 30 L 53 41 C 53 49.5, 48.5 56, 44.5 59.5 L 25 59.5 C 21.5 54.5, 19.5 49, 17.5 46 L 10.5 37.5 C 8 34.5, 11.5 30, 15.5 32.5 L 19 35.5 Z";

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "visible",
        pointerEvents: "none",
        zIndex: 30,
      }}
    >
      {/* Click SFX */}
      {sfxVolume > 0 &&
        clicks.map((c, idx) => (
          <Sequence
            key={`sfx-hand-${idx}-${c.frame}`}
            from={c.frame}
            durationInFrames={20}
          >
            <Audio src={staticFile("SFX/pop.mp3")} volume={sfxVolume} />
          </Sequence>
        ))}

      {/* Touch Highlight + Double Ripple at exact fingertip (x%, y%) */}
      {clicks.map((c, idx) => {
        const elapsed = frame - c.frame;
        if (elapsed < 0 || elapsed > RIPPLE_DURATION + 2) return null;

        // Touch highlight blue glow dot
        const highlightAlpha = interpolate(elapsed, [0, 3, 14], [0.45, 0.55, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        // Ripple 1: Blue (#3B82F6), Ripple 2: White (#FFFFFF) staggered by 2 frames
        const r1Progress = interpolate(elapsed, [0, RIPPLE_DURATION], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const r2Progress = interpolate(
          elapsed - 2,
          [0, RIPPLE_DURATION],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );

        const r1Scale = interpolate(r1Progress, [0, 1], [0.3, 2.4]);
        const r1Opacity = interpolate(r1Progress, [0, 1], [0.95, 0]);
        const r2Scale = interpolate(r2Progress, [0, 1], [0.3, 2.4]);
        const r2Opacity = interpolate(r2Progress, [0, 1], [0.9, 0]);

        return (
          <React.Fragment key={`touch-${idx}-${c.frame}`}>
            {/* Solid blue touch highlight */}
            <div
              style={{
                position: "absolute",
                left: `${c.x}%`,
                top: `${c.y}%`,
                width: 30,
                height: 30,
                marginLeft: -15,
                marginTop: -15,
                borderRadius: "50%",
                backgroundColor: `rgba(59, 130, 246, ${highlightAlpha})`,
              }}
            />

            {/* Ripple 1: Thick Electric Blue Ring */}
            <div
              style={{
                position: "absolute",
                left: `${c.x}%`,
                top: `${c.y}%`,
                width: 36,
                height: 36,
                marginLeft: -18,
                marginTop: -18,
                borderRadius: "50%",
                border: "3px solid #3B82F6",
                transform: `scale(${r1Scale})`,
                opacity: r1Opacity,
                willChange: "transform, opacity",
              }}
            />

            {/* Ripple 2: Thick White Ring */}
            {elapsed >= 2 && (
              <div
                style={{
                  position: "absolute",
                  left: `${c.x}%`,
                  top: `${c.y}%`,
                  width: 36,
                  height: 36,
                  marginLeft: -18,
                  marginTop: -18,
                  borderRadius: "50%",
                  border: "3px solid #FFFFFF",
                  transform: `scale(${r2Scale})`,
                  opacity: r2Opacity,
                  willChange: "transform, opacity",
                }}
              />
            )}
          </React.Fragment>
        );
      })}

      {/* Big 66px Pointing Hand SVG */}
      {visibility > 0 && (
        <div
          style={{
            position: "absolute",
            left: `${currentX}%`,
            top: `${currentY}%`,
            opacity: visibility,
            transform: `translate(${-offsetX}px, ${-offsetY + pressY}px) scale(${pressScale}) rotate(${totalRotate}deg)`,
            transformOrigin: `${offsetX}px ${offsetY}px`,
            willChange: "transform, opacity",
          }}
        >
          <svg width={size} height={size} viewBox="0 0 66 66" fill="none">
            {/* Static floating drop shadow layer (no filter: blur) */}
            <path
              d={handPath}
              transform="translate(2.5, 4)"
              fill="rgba(2, 6, 23, 0.42)"
            />

            {/* Hand silhouette: pure white with bold #0F172A outline */}
            <path
              d={handPath}
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Crisp finger knuckle creases for 3D depth */}
            <line
              x1={27}
              y1={23}
              x2={27}
              y2={33}
              stroke="#0F172A"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <line
              x1={36}
              y1={24.5}
              x2={36}
              y2={33.5}
              stroke="#0F172A"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <line
              x1={45}
              y1={26.5}
              x2={45}
              y2={34.5}
              stroke="#0F172A"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
};
