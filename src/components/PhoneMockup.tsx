import React from "react";
import { Img, staticFile } from "remotion";

interface PhoneMockupProps {
  /** Image path relative to public/ */
  src: string;
  /** Optional secondary image overlaid for cross-fade transitions */
  secondarySrc?: string;
  /** Opacity of secondarySrc (0..1) */
  secondaryOpacity?: number;
  width?: number;
  height?: number;
  /** Optional small monospace caption below the phone frame */
  label?: string;
  /** Default "cover" (top center) for tall Figma exports; use "contain" for 9:20 screens */
  objectFit?: "cover" | "contain";
  objectPosition?: string;
  /** Optional border accent color */
  borderColor?: string;
}

const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

/**
 * Clean, lightweight mobile device frame (#0F172A bezel, 2px solid #334155).
 * No heavy boxShadow or filter: blur for smooth 30fps Remotion Studio preview.
 */
export const PhoneMockup: React.FC<PhoneMockupProps> = ({
  src,
  secondarySrc,
  secondaryOpacity = 0,
  width = 276,
  height = 596,
  label,
  objectFit = "cover",
  objectPosition = "top center",
  borderColor = "#334155",
}) => {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        flexShrink: 0,
      }}
    >
      {/* Outer Phone Bezel */}
      <div
        style={{
          width,
          height,
          backgroundColor: "#0F172A",
          border: `2px solid ${borderColor}`,
          borderRadius: 28,
          padding: "16px 9px 10px 9px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          position: "relative",
        }}
      >
        {/* Minimalist camera pill in top bezel */}
        <div
          style={{
            position: "absolute",
            top: 6,
            left: "50%",
            transform: "translateX(-50%)",
            width: 54,
            height: 6,
            borderRadius: 99,
            backgroundColor: "#1E293B",
          }}
        />

        {/* Inner Screen Viewport */}
        <div
          style={{
            width: "100%",
            flex: 1,
            borderRadius: 19,
            overflow: "hidden",
            backgroundColor: "#F8FAFC",
            position: "relative",
          }}
        >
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
        </div>
      </div>

      {/* Optional Label */}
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
