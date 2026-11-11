"use client";

import React, { useId } from "react";

interface HeartFillIconProps {
  /** Battery level 0–100 */
  level: number;
  /** SVG size in px (default 32) */
  size?: number;
  /** Accent fill color (default Kala pink) */
  fillColor?: string;
  /** Outline / empty color (default current text color at 25% opacity via CSS class) */
  className?: string;
}

/**
 * Heart-shaped battery fill indicator.
 * - 0%  → dark outline only (empty)
 * - 50% → bottom half filled with accent color
 * - 100% → fully filled
 *
 * Uses SVG clipPath to reveal fill from bottom up.
 * ID is unique per instance via React `useId()`.
 */
export const HeartFillIcon: React.FC<HeartFillIconProps> = ({
  level,
  size = 32,
  fillColor = "#FF7B9C",
  className = "",
}) => {
  const uid = useId();
  const clipId = `hf-${uid.replace(/:/g, "")}`;
  const clamped = Math.max(0, Math.min(100, level));
  const clipY = `${100 - clamped}%`;

  // Standard heart path scaled to 24×24 viewBox
  const heartPath =
    "M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={`Heart Battery ${clamped}%`}
    >
      <defs>
        <clipPath id={clipId}>
          {/* Reveals the bottom `level%` of the heart */}
          <rect x="0" y={clipY} width="24" height="24" />
        </clipPath>
      </defs>

      {/* Empty outline — always visible */}
      <path
        d={heartPath}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity={0.25}
      />

      {/* Filled layer — clipped from bottom up */}
      {clamped > 0 && (
        <path
          d={heartPath}
          fill={fillColor}
          clipPath={`url(#${clipId})`}
        />
      )}

      {/* Accent outline on top for crisp edge when filled */}
      {clamped > 0 && (
        <path
          d={heartPath}
          fill="none"
          stroke={fillColor}
          strokeWidth="1.6"
          strokeLinejoin="round"
          opacity={0.55}
        />
      )}
    </svg>
  );
};

