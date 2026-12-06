import { TOKENS } from './tokens';

export interface WattFlowMarkProps {
  size?: number;
  className?: string;
  title?: string;
}

export function WattFlowMark({
  size = 30,
  className,
  title,
}: WattFlowMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={className}
    >
      {title && <title>{title}</title>}
      <rect width="512" height="512" rx="112" fill={TOKENS.color.surface.app} />
      <rect
        x="20"
        y="20"
        width="472"
        height="472"
        rx="96"
        stroke={TOKENS.color.border.rule}
        strokeWidth="8"
      />
      <path
        d="M126 328C96 270 104 196 150 148C198 98 274 92 332 132"
        stroke={TOKENS.color.brand.cadenceArc}
        strokeWidth="28"
        strokeLinecap="round"
      />
      <path
        d="M386 184C416 242 408 316 362 364C314 414 238 420 180 380"
        stroke={TOKENS.color.brand.cadenceTrack}
        strokeWidth="28"
        strokeLinecap="round"
      />
      <path
        d="M278 134L198 266H262L234 378L318 242H252L278 134Z"
        fill={TOKENS.color.brand.volt}
        stroke={TOKENS.color.brand.volt}
        strokeWidth="10"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
