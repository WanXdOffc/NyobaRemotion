import React from "react";
import { Img, staticFile } from "remotion";

interface BrowserMockupProps {
  /** Image path relative to public/ */
  src: string;
  /** Display width in px (laptop base extends slightly wider to 108%) */
  width?: number;
  /** Inner browser window height in px */
  height?: number;
  url?: string;
  /** Dynamic status banner rendered cleanly inside the screen top bar */
  topBanner?: React.ReactNode;
  /** Optional border accent color for alert/verified state */
  borderAccent?: string;
  /** Image object-fit inside viewport — default "cover", use "contain" for tall full screens */
  objectFit?: "cover" | "contain";
  /** Background color behind the image (useful when objectFit="contain") */
  viewportBg?: string;
  /** Optional vertical scroll offset (px) when objectFit="cover" */
  scrollY?: number;
  /** Optional unclipped overlay rendered above the viewport (e.g. <CursorClick />) */
  overlay?: React.ReactNode;
  /** Optional small monospace caption below the laptop base */
  label?: string;
}

const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

/**
 * Sleek aluminum laptop / desktop display mockup:
 * - Metallic outer display bezel + deep #020617 inner bezel with webcam dot
 * - macOS window header (#0F172A, authentic #FF5F56 / #FFBD2E / #27C93F dots, clean URL pill)
 * - In-screen topBanner slot for live alert/verified status
 * - Supports `objectFit="contain"` or `"cover"` with matched `viewportBg`
 * - Thin curved aluminum chin base with center thumb notch
 */
export const BrowserMockup: React.FC<BrowserMockupProps> = ({
  src,
  width = 1180,
  height = 560,
  url = "linmas.aurasafe.app",
  topBanner,
  borderAccent,
  objectFit = "cover",
  viewportBg = "#F8FAFC",
  scrollY = 0,
  overlay,
  label,
}) => {
  const frameShadow = borderAccent
    ? `0 24px 60px rgba(0, 0, 0, 0.55), 0 0 0 2.5px ${borderAccent}`
    : "0 24px 60px rgba(0, 0, 0, 0.55)";

  return (
    <div
      style={{
        width,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        flexShrink: 0,
      }}
    >
      {/* Metallic Outer Display Lid */}
      <div
        style={{
          width: "100%",
          background: "linear-gradient(180deg, #475569, #1E293B)",
          padding: 3,
          borderRadius: "18px 18px 4px 4px",
          boxSizing: "border-box",
          boxShadow: frameShadow,
          position: "relative",
        }}
      >
        {/* Deep Black Display Bezel */}
        <div
          style={{
            width: "100%",
            backgroundColor: "#020617",
            padding: "12px 12px 10px 12px",
            borderRadius: "15px 15px 2px 2px",
            boxSizing: "border-box",
            position: "relative",
          }}
        >
          {/* Webcam Dot Centered in Top Bezel */}
          <div
            style={{
              position: "absolute",
              top: 3.5,
              left: "50%",
              transform: "translateX(-50%)",
              width: 5,
              height: 5,
              borderRadius: "50%",
              backgroundColor: "#1E293B",
              border: "1px solid #334155",
            }}
          />

          {/* macOS Browser Window */}
          <div
            style={{
              width: "100%",
              height,
              borderRadius: 8,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#0F172A",
            }}
          >
            {/* Window Header Bar */}
            <div
              style={{
                height: 38,
                backgroundColor: "#0F172A",
                borderBottom: "1px solid #1E293B",
                padding: "0 14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexShrink: 0,
              }}
            >
              {/* Left: Authentic macOS Traffic Lights */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  width: 80,
                }}
              >
                <div
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: "50%",
                    backgroundColor: "#FF5F56",
                  }}
                />
                <div
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: "50%",
                    backgroundColor: "#FFBD2E",
                  }}
                />
                <div
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: "50%",
                    backgroundColor: "#27C93F",
                  }}
                />
              </div>

              {/* Center: Clean URL Pill */}
              <div
                style={{
                  backgroundColor: "#1E293B",
                  border: "1px solid rgba(148, 163, 184, 0.14)",
                  borderRadius: 999,
                  padding: "3px 22px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <span
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 12,
                    fontWeight: 500,
                    color: "#94A3B8",
                  }}
                >
                  {url}
                </span>
              </div>

              {/* Right spacer to balance traffic lights */}
              <div style={{ width: 80 }} />
            </div>

            {/* In-Screen Content Area */}
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                backgroundColor: viewportBg,
                position: "relative",
              }}
            >
              {/* Optional Top Banner Inside Screen */}
              {topBanner && (
                <div style={{ flexShrink: 0, zIndex: 5 }}>{topBanner}</div>
              )}

              {/* Dashboard Viewport */}
              <div
                style={{
                  flex: 1,
                  overflow: "hidden",
                  position: "relative",
                  backgroundColor: viewportBg,
                }}
              >
                {objectFit === "contain" ? (
                  <Img
                    src={staticFile(src)}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain",
                      objectPosition: "center center",
                      display: "block",
                    }}
                  />
                ) : (
                  <Img
                    src={staticFile(src)}
                    style={{
                      width: "100%",
                      height: "auto",
                      display: "block",
                      transform: `translateY(-${scrollY}px)`,
                      willChange: "transform",
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Unclipped Floating Overlay (aligned cleanly to inner dashboard viewport) */}
        {overlay && (
          <div
            style={{
              position: "absolute",
              top: 53 + (topBanner ? 38 : 0),
              left: 15,
              right: 15,
              bottom: 13,
              overflow: "visible",
              zIndex: 30,
              pointerEvents: "none",
            }}
          >
            {overlay}
          </div>
        )}
      </div>

      {/* Thin Aluminum Laptop Base / Chin */}
      <div
        style={{
          width: "108%",
          height: 14,
          background: "linear-gradient(180deg, #64748B, #334155)",
          borderRadius: "0 0 12px 12px",
          position: "relative",
          display: "flex",
          justifyContent: "center",
          boxShadow: "0 12px 24px rgba(0, 0, 0, 0.45)",
        }}
      >
        {/* Center Thumb Notch */}
        <div
          style={{
            width: "14%",
            height: 5,
            backgroundColor: "#1E293B",
            borderRadius: "0 0 6px 6px",
          }}
        />
      </div>

      {/* Optional Caption */}
      {label && (
        <span
          style={{
            marginTop: 10,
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
