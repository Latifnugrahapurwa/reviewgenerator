"use client";

import React from "react";

interface StarRatingProps {
  rating: number;
  size?: number;
  accentColor?: string;
}

export function StarRating({
  rating,
  size = 16,
  accentColor = "#de7921",
}: StarRatingProps) {
  const clamped = Math.max(0, Math.min(5, rating));
  const uid = React.useId();

  return (
    <span
      className="inline-flex items-center gap-[2px] align-middle"
      aria-label={`${clamped.toFixed(1)} out of 5 stars`}
    >
      {[0, 1, 2, 3, 4].map((idx) => {
        const fillRatio = Math.max(0, Math.min(1, clamped - idx));
        const clipId = `${uid}-star-${idx}`;
        return (
          <svg
            key={idx}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            className="shrink-0"
          >
            <defs>
              <clipPath id={clipId}>
                <rect x="0" y="0" width={24 * fillRatio} height="24" />
              </clipPath>
            </defs>
            {/* Outline / Empty star */}
            <path
              d="M12 2.2l2.92 6.08 6.68.92-4.86 4.68 1.18 6.64L12 17.34l-5.92 3.18 1.18-6.64L2.4 9.2l6.68-.92L12 2.2z"
              fill="#ffffff"
              stroke={accentColor}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Filled portion */}
            {fillRatio > 0 && (
              <path
                d="M12 2.2l2.92 6.08 6.68.92-4.86 4.68 1.18 6.64L12 17.34l-5.92 3.18 1.18-6.64L2.4 9.2l6.68-.92L12 2.2z"
                fill={accentColor}
                stroke={accentColor}
                strokeWidth="1.2"
                strokeLinejoin="round"
                clipPath={`url(#${clipId})`}
              />
            )}
          </svg>
        );
      })}
    </span>
  );
}
