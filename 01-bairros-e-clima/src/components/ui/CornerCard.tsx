import React from "react";

interface CornerCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  largeCorner?: boolean;
  hover?: boolean;
}

/**
 * Superfície neutra minimalista com borda 1px precisa em Dark e Light mode.
 * Quando `largeCorner` está ativo, aplica a marca de registro editorial `.editorial-corner`.
 */
export function CornerCard({
  children,
  largeCorner = false,
  hover = false,
  className = "",
  ...rest
}: CornerCardProps) {
  return (
    <div
      className={`atlas-card ${largeCorner ? "atlas-card-accent editorial-corner" : ""} ${
        hover ? "atlas-card-hover" : ""
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
