import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const Icon = {
  Menu: (p: P) => (
    <Svg {...p}>
      <path d="M4 8.5h16M4 15.5h10" strokeWidth={2.1} />
    </Svg>
  ),
  Compose: (p: P) => (
    <Svg {...p}>
      <path d="M11.5 4.5H7a2.5 2.5 0 0 0-2.5 2.5v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-4.5" />
      <path d="M17.6 3.9a1.9 1.9 0 0 1 2.6 2.6l-7.4 7.4-3.4.8.8-3.4z" />
    </Svg>
  ),
  More: (p: P) => (
    <Svg {...p} fill="currentColor" stroke="none">
      <circle cx="5.5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="18.5" cy="12" r="1.8" />
    </Svg>
  ),
  TempChat: (p: P) => (
    <Svg {...p}>
      <path d="M12 3.6a8.4 8.4 0 1 1-4.6 15.4L3.8 20l1.1-3.4A8.4 8.4 0 0 1 12 3.6z" strokeDasharray="3.2 2.6" />
    </Svg>
  ),
  Sparkle: (p: P) => (
    <Svg {...p} fill="currentColor" stroke="none">
      <path d="M12 2.5c.5 4.6 2.4 7 7.3 9.5-4.9 2.5-6.8 4.9-7.3 9.5-.5-4.6-2.4-7-7.3-9.5 4.9-2.5 6.8-4.9 7.3-9.5z" />
    </Svg>
  ),
  Plus: (p: P) => (
    <Svg {...p}>
      <path d="M12 5v14M5 12h14" strokeWidth={2} />
    </Svg>
  ),
  Mic: (p: P) => (
    <Svg {...p}>
      <rect x="9" y="3.5" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" />
    </Svg>
  ),
  Wave: (p: P) => (
    <Svg {...p} strokeWidth={2.2}>
      <path d="M6 10v4M9.3 7.5v9M12.6 9.5v5M15.9 6.5v11M19 10.5v3" />
    </Svg>
  ),
  ArrowUp: (p: P) => (
    <Svg {...p} strokeWidth={2.3}>
      <path d="M12 19V5.5M6 11.5l6-6 6 6" />
    </Svg>
  ),
  ArrowDown: (p: P) => (
    <Svg {...p} strokeWidth={2.1}>
      <path d="M12 5v13.5M6 12.5l6 6 6-6" />
    </Svg>
  ),
  Stop: (p: P) => (
    <Svg {...p} fill="currentColor" stroke="none">
      <rect x="7" y="7" width="10" height="10" rx="2" />
    </Svg>
  ),
  Copy: (p: P) => (
    <Svg {...p}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
      <path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </Svg>
  ),
  Check: (p: P) => (
    <Svg {...p}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Svg>
  ),
  ThumbUp: (p: P) => (
    <Svg {...p}>
      <path d="M7.5 10.5v9h-3v-9zM7.5 10.5l3.6-6.2a1.8 1.8 0 0 1 3.3 1.2l-.7 3.5h4.6a2 2 0 0 1 2 2.3l-1.2 6.6a2 2 0 0 1-2 1.6H7.5" />
    </Svg>
  ),
  ThumbDown: (p: P) => (
    <Svg {...p}>
      <path d="M16.5 13.5v-9h3v9zM16.5 13.5l-3.6 6.2a1.8 1.8 0 0 1-3.3-1.2l.7-3.5H5.7a2 2 0 0 1-2-2.3l1.2-6.6a2 2 0 0 1 2-1.6h9.6" />
    </Svg>
  ),
  Speaker: (p: P) => (
    <Svg {...p}>
      <path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </Svg>
  ),
  Share: (p: P) => (
    <Svg {...p}>
      <path d="M12 15V3.8M7.5 8l4.5-4.5L16.5 8" />
      <path d="M8 11.5H6.5a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2H16" />
    </Svg>
  ),
  Close: (p: P) => (
    <Svg {...p} strokeWidth={2.1}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  ),
  Download: (p: P) => (
    <Svg {...p}>
      <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" />
    </Svg>
  ),
  Image: (p: P) => (
    <Svg {...p}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M20.5 15.5l-4.5-4.5-9.5 8.5" />
    </Svg>
  ),
  Pen: (p: P) => (
    <Svg {...p}>
      <path d="M15.5 4.5l4 4L9 19H5v-4z" />
      <path d="M13 7l4 4" />
    </Svg>
  ),
  Bulb: (p: P) => (
    <Svg {...p}>
      <path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2v.2h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.5z" />
    </Svg>
  ),
  Chart: (p: P) => (
    <Svg {...p}>
      <path d="M4.5 19.5h15M7.5 16v-5M12 16V7M16.5 16v-7.5" />
    </Svg>
  ),
  Code: (p: P) => (
    <Svg {...p}>
      <path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5" />
    </Svg>
  ),
  Globe: (p: P) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.3 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.3-3.5-8.5s1-6 3.5-8.5z" />
    </Svg>
  ),
  Book: (p: P) => (
    <Svg {...p}>
      <path d="M5 5.5A2 2 0 0 1 7 3.5h12v14H7a2 2 0 0 0-2 2zM5 19.5a2 2 0 0 0 2 2h12" />
    </Svg>
  ),
  Dollar: (p: P) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M14.8 9.2c-.4-1-1.5-1.7-2.8-1.7-1.6 0-2.8.9-2.8 2.2 0 3 5.8 1.6 5.8 4.6 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.7-3-1.8M12 6v1.5M12 16.5V18" />
    </Svg>
  ),
  Camera: (p: P) => (
    <Svg {...p}>
      <path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5l1.5 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="13" r="3.5" />
    </Svg>
  ),
  File: (p: P) => (
    <Svg {...p}>
      <path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z" />
      <path d="M13.5 3.5V9H19" />
    </Svg>
  ),
  Search: (p: P) => (
    <Svg {...p}>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l4.5 4.5" />
    </Svg>
  ),
  Telescope: (p: P) => (
    <Svg {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M11 7.5V11l2.5 2M16 16l3.5 3.5" />
    </Svg>
  ),
  Brain: (p: P) => (
    <Svg {...p}>
      <path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-1.5 5.5A3 3 0 0 0 8 18.5a2.5 2.5 0 0 0 4 1V5.5a2.5 2.5 0 0 0-3-1zM15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 1.5 5.5 3 3 0 0 1-3.5 5.5 2.5 2.5 0 0 1-4 1" />
    </Svg>
  ),
  Library: (p: P) => (
    <Svg {...p}>
      <rect x="4" y="4" width="7" height="7" rx="2" />
      <rect x="13" y="4" width="7" height="7" rx="2" />
      <rect x="4" y="13" width="7" height="7" rx="2" />
      <rect x="13" y="13" width="7" height="7" rx="2" />
    </Svg>
  ),
  Chevron: (p: P) => (
    <Svg {...p}>
      <path d="M9.5 6l6 6-6 6" />
    </Svg>
  ),
};

export const SUGGESTION_ICONS = {
  image: Icon.Image,
  pen: Icon.Pen,
  bulb: Icon.Bulb,
  chart: Icon.Chart,
  code: Icon.Code,
  globe: Icon.Globe,
  book: Icon.Book,
  dollar: Icon.Dollar,
};
