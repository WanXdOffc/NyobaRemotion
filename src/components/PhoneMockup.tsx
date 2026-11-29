import React from "react";
import { Img, staticFile } from "remotion";

interface PhoneMockupProps {
  /** Image path relative to public/ (optional when passing custom children such as video) */
  src?: string;
  /** Optional custom viewport contents (<OffthreadVideo>, etc.) rendered below the Status Bar */
  children?: React.ReactNode;
  /** Optional unclipped overlay rendered ABOVE the glass & bezel (e.g. <CursorClick />) */
  overlay?: React.ReactNode;
  /** Optional secondary image overlaid for cross-fade transitions */
  secondarySrc?: string;
  /** Opacity of secondarySrc (0..1) */
  secondaryOpacity?: number;
  /** Total height of the device frame in px (width scales automatically to ~9:19.5) */
  height?: number;
  /** Optional 3D Y-axis tilt in degrees (e.g. -2 or 2) */
  tilt?: number;
  /** Optional accent ring color (e.g. pulsing red during alert or emerald when safe) */
  borderAccent?: string;
  /** Optional small monospace caption below the frame */
  label?: string;
  /** Image fit inside content area — default "cover" with top center alignment */
  objectFit?: "cover" | "contain";
  objectPosition?: string;
}

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

/**
 * Hardware-grade smartphone mockup:
 * - Brushed metallic titanium outer frame + side physical buttons
 * - Deep black inner screen bezel
 * - Dedicated top Status Bar (22:41 | Dynamic Island | Signal/Battery) so app headers are never occluded
 * - Content viewport strictly BELOW Status Bar & ABOVE Home Indicator strip
 * - Unclipped `overlay` slot (`overflow: visible`, `zIndex: 30`) so floating hands/cursors never clip
 */
export const PhoneMockup: React.FC<PhoneMockupProps> = ({
  src,
  children,
  overlay,
  secondarySrc,
  secondaryOpacity = 0,
  height = 680,
  tilt = 0,
  borderAccent,
  label,
  objectFit = "cover",
  objectPosition = "top center",
}) => {
  const width = Math.round(height * (9 / 19.5));
  const scaleRatio = height / 680;

  const outerRadius = Math.round(46 * scaleRatio);
  const bezelRadius = Math.round(42 * scaleRatio);
  const screenRadius = Math.round(34 * scaleRatio);

  const statusBarH = Math.max(26, Math.round(38 * scaleRatio));
  const homeBarH = Math.max(11, Math.round(14 * scaleRatio));
  const islandHeight = Math.max(14, Math.round(20 * scaleRatio));
  const lensSize = Math.max(5, Math.round(7 * scaleRatio));

  const bezelInset = 13; // 4px outer titanium + 9px black bezel

  const frameBoxShadow = borderAccent
    ? `0 24px 60px rgba(0, 0, 0, 0.55), 0 0 0 2.5px ${borderAccent}`
    : "0 24px 60px rgba(0, 0, 0, 0.55)";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        flexShrink: 0,
      }}
    >
      {/* 3D Tilt Wrapper + Side Hardware Buttons */}
      <div
        style={{
          position: "relative",
          width,
          height,
          transform:
            tilt !== 0
              ? `perspective(1200px) rotateY(${tilt}deg)`
              : undefined,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Left Side Physical Buttons: Mute + Volume Up + Volume Down */}
        <div
          style={{
            position: "absolute",
            left: -3,
            top: "16%",
            width: 3,
            height: "3.8%",
            backgroundColor: "#475569",
            borderRadius: "2px 0 0 2px",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -3,
            top: "23%",
            width: 3,
            height: "7.5%",
            backgroundColor: "#475569",
            borderRadius: "2px 0 0 2px",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -3,
            top: "32.5%",
            width: 3,
            height: "7.5%",
            backgroundColor: "#475569",
            borderRadius: "2px 0 0 2px",
          }}
        />

        {/* Right Side Physical Button: Power */}
        <div
          style={{
            position: "absolute",
            right: -3,
            top: "26%",
            width: 3,
            height: "11.5%",
            backgroundColor: "#475569",
            borderRadius: "0 2px 2px 0",
          }}
        />

        {/* Metallic Titanium Outer Frame */}
        <div
          style={{
            width: "100%",
            height: "100%",
            background:
              "linear-gradient(145deg, #64748B 0%, #1E293B 45%, #334155 100%)",
            padding: 4,
            borderRadius: outerRadius,
            boxSizing: "border-box",
            boxShadow: frameBoxShadow,
          }}
        >
          {/* Inner Black Screen Bezel */}
          <div
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: "#000000",
              padding: 9,
              borderRadius: bezelRadius,
              boxSizing: "border-box",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Active Screen Container */}
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: screenRadius,
                overflow: "hidden",
                position: "relative",
                backgroundColor: "#F8FAFC",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {/* ── Dedicated Top Status Bar (never overlaps app content) ── */}
              <div
                style={{
                  height: statusBarH,
                  width: "100%",
                  backgroundColor: "#F8FAFC",
                  padding: `0 ${Math.round(18 * scaleRatio)}px`,
                  boxSizing: "border-box",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexShrink: 0,
                  position: "relative",
                  zIndex: 10,
                }}
              >
                {/* Left: Clock */}
                <span
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: Math.max(9, Math.round(12 * scaleRatio)),
                    fontWeight: 700,
                    color: "#0F172A",
                    fontVariantNumeric: "tabular-nums",
                    letterSpacing: "-0.01em",
                  }}
                >
                  22:41
                </span>

                {/* Center: Dynamic Island */}
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "30%",
                    height: islandHeight,
                    borderRadius: 999,
                    backgroundColor: "#000000",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    paddingRight: Math.max(4, Math.round(6 * scaleRatio)),
                    boxSizing: "border-box",
                  }}
                >
                  <div
                    style={{
                      width: lensSize,
                      height: lensSize,
                      borderRadius: "50%",
                      backgroundColor: "#111827",
                      border: "1px solid #1F2937",
                    }}
                  />
                </div>

                {/* Right: Minimalist Signal & Battery SVG */}
                <svg
                  width={Math.round(36 * scaleRatio)}
                  height={Math.round(12 * scaleRatio)}
                  viewBox="0 0 36 12"
                  fill="none"
                >
                  {/* 4 Signal Bars */}
                  <rect x={1} y={7.5} width={2.2} height={3.5} rx={0.6} fill="#0F172A" />
                  <rect x={4.5} y={5.5} width={2.2} height={5.5} rx={0.6} fill="#0F172A" />
                  <rect x={8} y={3.5} width={2.2} height={7.5} rx={0.6} fill="#0F172A" />
                  <rect x={11.5} y={1.5} width={2.2} height={9.5} rx={0.6} fill="#0F172A" />
                  {/* Battery */}
                  <rect
                    x={17.5}
                    y={2}
                    width={15}
                    height={8}
                    rx={2}
                    stroke="#0F172A"
                    strokeWidth={1.2}
                  />
                  <rect x={19.2} y={3.7} width={10.5} height={4.6} rx={1} fill="#0F172A" />
                  <rect x={33.2} y={4.4} width={1.5} height={3.2} rx={0.5} fill="#0F172A" />
                </svg>
              </div>

              {/* ── App Content Viewport (strictly below Status Bar) ── */}
              <div
                style={{
                  flex: 1,
                  width: "100%",
                  position: "relative",
                  overflow: "hidden",
                  backgroundColor: "#F8FAFC",
                }}
              >
                {src && (
                  <Img
                    src={staticFile(src)}
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      objectFit,
                      objectPosition,
                      display: "block",
                    }}
                  />
                )}

                {secondarySrc && secondaryOpacity > 0 && (
                  <Img
                    src={staticFile(secondarySrc)}
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      objectFit,
                      objectPosition,
                      opacity: secondaryOpacity,
                      display: "block",
                    }}
                  />
                )}

                {children}
              </div>

              {/* ── Bottom Home Indicator Strip (protects bottom nav bar) ── */}
              <div
                style={{
                  height: homeBarH,
                  width: "100%",
                  backgroundColor: "#F8FAFC",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: "34%",
                    height: 3.5,
                    borderRadius: 999,
                    backgroundColor: "rgba(15, 23, 42, 0.24)",
                  }}
                />
              </div>

              {/* Subtle Static Glass Sheen */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(125deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 32%)",
                  pointerEvents: "none",
                  zIndex: 15,
                }}
              />
            </div>
          </div>
        </div>

        {/* Unclipped Floating Overlay (aligned directly to inner App Content Viewport) */}
        {overlay && (
          <div
            style={{
              position: "absolute",
              top: bezelInset + statusBarH,
              left: bezelInset,
              right: bezelInset,
              bottom: bezelInset + homeBarH,
              overflow: "visible",
              zIndex: 30,
              pointerEvents: "none",
            }}
          >
            {overlay}
          </div>
        )}
      </div>

      {/* Optional Caption */}
      {label && (
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 12.5,
            fontWeight: 500,
            color: "#94A3B8",
            letterSpacing: "0.08em",
            textAlign: "center",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
};
