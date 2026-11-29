import React from "react";
import { Img, staticFile } from "remotion";

interface BrowserMockupProps {
  /** Image path relative to public/ */
  src: string;
  url?: string;
  width?: number | string;
  height?: number;
  /** Dynamic status badge rendered in the right corner of the browser header */
  statusBadge?: React.ReactNode;
  label?: string;
  /** Optional vertical scroll offset (px) for tall web pages */
  scrollY?: number;
  /** Optional border color override for urgency/verified state */
  borderColor?: string;
}

const FONT_MONO =
  "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

/**
 * Clean desktop browser frame (#0F172A chrome, 3 neutral gray dots, slim URL bar).
 * No heavy boxShadow or filter: blur.
 */
export const BrowserMockup: React.FC<BrowserMockupProps> = ({
  src,
  url = "linmas.aurasafe.app/verification",
  width = "100%",
  height = 615,
  statusBadge,
  label,
  scrollY = 0,
  borderColor = "#334155",
}) => {
  return (
    <div
      style={{
        width,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
      }}
    >
      {/* Window Frame */}
      <div
        style={{
          width: "100%",
          height,
          backgroundColor: "#0F172A",
          border: `1.5px solid ${borderColor}`,
          borderRadius: 12,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Top Chrome Bar */}
        <div
          style={{
            height: 44,
            backgroundColor: "#0F172A",
            borderBottom: "1px solid #1E293B",
            padding: "0 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
            gap: 16,
          }}
        >
          {/* Left: 3 neutral gray dots */}
          <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 64 }}>
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                backgroundColor: "#475569",
              }}
            />
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                backgroundColor: "#475569",
              }}
            />
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                backgroundColor: "#475569",
              }}
            />
          </div>

          {/* Center: Slim URL bar */}
          <div
            style={{
              backgroundColor: "#1E293B",
              border: "1px solid rgba(148, 163, 184, 0.14)",
              borderRadius: 6,
              padding: "4px 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minWidth: 320,
            }}
          >
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 12.5,
                fontWeight: 500,
                color: "#94A3B8",
              }}
            >
              {url}
            </span>
          </div>

          {/* Right: Dynamic status badge slot */}
          <div
            style={{
              minWidth: 230,
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
            }}
          >
            {statusBadge}
          </div>
        </div>

        {/* Viewport */}
        <div
          style={{
            flex: 1,
            overflow: "hidden",
            backgroundColor: "#F8FAFC",
            position: "relative",
          }}
        >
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
