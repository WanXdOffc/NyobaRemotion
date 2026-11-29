import React from "react";

interface BrandHeaderProps {
  /** Signal indicator dot color — defaults to Electric Blue */
  signalColor?: string;
}

const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

/**
 * Sharp 4-color GDG bracket mark (`< >`) using rounded diagonal capsules:
 * Red #EA4335, Blue #4285F4, Green #34A853, Yellow #FBBC04.
 */
export const GdgBracketLogo: React.FC = () => (
  <svg
    width={40}
    height={26}
    viewBox="0 0 40 26"
    fill="none"
    style={{ display: "block", flexShrink: 0 }}
  >
    {/* Left chevron `<` */}
    <line
      x1={6}
      y1={13}
      x2={14.5}
      y2={21.5}
      stroke="#4285F4"
      strokeWidth={4.6}
      strokeLinecap="round"
    />
    <line
      x1={14.5}
      y1={4.5}
      x2={6}
      y2={13}
      stroke="#EA4335"
      strokeWidth={4.6}
      strokeLinecap="round"
    />

    {/* Right chevron `>` */}
    <line
      x1={34}
      y1={13}
      x2={25.5}
      y2={21.5}
      stroke="#FBBC04"
      strokeWidth={4.6}
      strokeLinecap="round"
    />
    <line
      x1={25.5}
      y1={4.5}
      x2={34}
      y2={13}
      stroke="#34A853"
      strokeWidth={4.6}
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Reusable top header bar for Scene 2–5.
 * Static/memoized so it never causes per-frame layout overhead.
 */
export const BrandHeader: React.FC<BrandHeaderProps> = React.memo(
  ({ signalColor = "#3B82F6" }) => {
    return (
      <div
        style={{
          padding: "40px 88px 0 88px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          width: "100%",
          boxSizing: "border-box",
          flexShrink: 0,
        }}
      >
        {/* Top-left: GDG Bracket Logo + GDGoC ITB | STACK 2026 */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <GdgBracketLogo />

          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 16,
              fontWeight: 500,
              color: "#CBD5E1",
              letterSpacing: "-0.01em",
            }}
          >
            GDGoC ITB
          </span>

          <div
            style={{
              width: 1,
              height: 18,
              backgroundColor: "#334155",
              flexShrink: 0,
            }}
          />

          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 17,
              fontWeight: 700,
              color: "#F8FAFC",
              letterSpacing: "0.03em",
            }}
          >
            STACK 2026
          </span>
        </div>

        {/* Top-right: Signal Dot + AuraSafe / Case 2 */}
        <div
          style={{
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
              backgroundColor: signalColor,
              flexShrink: 0,
            }}
          />

          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 20,
              fontWeight: 700,
              color: "#F8FAFC",
              letterSpacing: "-0.02em",
            }}
          >
            AuraSafe
          </span>

          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 15,
              fontWeight: 400,
              color: "#475569",
            }}
          >
            /
          </span>

          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 15,
              fontWeight: 500,
              color: "#94A3B8",
            }}
          >
            Case 2
          </span>
        </div>
      </div>
    );
  }
);
