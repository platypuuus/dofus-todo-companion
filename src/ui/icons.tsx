import type { ReactNode } from "react";

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}>
      {children}
    </svg>
  );
}

export const CheckIcon = () => (
  <Svg>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);
export const DoneOnceIcon = () => (
  <Svg>
    <path d="M20 12a8 8 0 1 1-2.3-5.7" />
    <path d="M20 3v4h-4" />
    <path d="M8.5 12.5l2.5 2.5 4.5-5" />
  </Svg>
);
export const ListAddIcon = () => (
  <Svg>
    <path d="M4 6h14M4 12h9M4 18h6" />
    <path d="M17 13v8M13 17h8" />
  </Svg>
);
export const ListCheckIcon = () => (
  <Svg>
    <path d="M4 6h14M4 12h9M4 18h6" />
    <path d="M13 17l3 3 5-6" />
  </Svg>
);
export const PinIcon = () => (
  <Svg>
    <path d="M9 3h6l-1 6 4 3v2H6v-2l4-3z" />
    <path d="M12 14v7" />
  </Svg>
);
export const MiniIcon = () => (
  <Svg>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor" stroke="none" />
  </Svg>
);
export const ExpandIcon = () => (
  <Svg>
    <path d="M14 4h6v6" />
    <path d="M10 20H4v-6" />
    <path d="M20 4l-7 7" />
    <path d="M4 20l7-7" />
  </Svg>
);
export const MinusIcon = () => (
  <Svg>
    <path d="M5 12h14" />
  </Svg>
);
export const CloseIcon = () => (
  <Svg>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);
export const SparkIcon = () => (
  <Svg>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" />
  </Svg>
);
export const SparkOffIcon = () => (
  <Svg>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
    <path d="M4 4l16 16" />
  </Svg>
);
export const CopyIcon = () => (
  <Svg>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a2 2 0 0 1 2-2h8" />
  </Svg>
);
export const ExternalIcon = () => (
  <Svg>
    <path d="M14 4h6v6" />
    <path d="M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Svg>
);
export const MapPinIcon = () => (
  <Svg>
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Svg>
);
export const UserIcon = () => (
  <Svg>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </Svg>
);
export const LockIcon = () => (
  <Svg>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </Svg>
);
export const PlusIcon = () => (
  <Svg>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
export const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={2} style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 0.2s" }} aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);
export const ShareIcon = () => (
  <Svg>
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <circle cx="18" cy="18" r="2.5" />
    <path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6" />
  </Svg>
);
export const WarnIcon = () => (
  <Svg>
    <path d="M12 4l9 16H3z" />
    <path d="M12 10v4M12 17v.5" />
  </Svg>
);
export const RefreshIcon = () => (
  <Svg>
    <path d="M20 11a8 8 0 1 0-2.3 5.7" />
    <path d="M20 4v7h-7" />
  </Svg>
);
export const ArrowUpIcon = () => (
  <Svg>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Svg>
);
export const ArrowDownIcon = () => (
  <Svg>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Svg>
);

export const BackIcon = () => (
  <Svg>
    <path d="M15 5l-7 7 7 7" />
  </Svg>
);
export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 1024 1024" aria-hidden="true">
      <defs>
        <linearGradient id="brand-c" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c8f26b" />
          <stop offset="1" stopColor="#6fbf3a" />
        </linearGradient>
      </defs>
      <ellipse cx="512" cy="520" rx="300" ry="380" fill="none" stroke="url(#brand-c)" strokeWidth="70" />
      <path d="M370 540 L480 650 L680 400" fill="none" stroke="url(#brand-c)" strokeWidth="90" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
