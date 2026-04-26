export type HeaderLogoPresetKey =
  | "classic"
  | "hobby"
  | "bubble_car"
  | "racing"
  | "truck"
  | "suv"
  | "crossover";

type HeaderLogoSvgProps = {
  primaryColor?: string;
  className?: string;
};

export type HeaderLogoComponentProps = HeaderLogoSvgProps;

export const ClassicLogo = ({
  primaryColor = "#FF6B00",
  className = "h-12",
}: HeaderLogoSvgProps) => (
  <svg viewBox="0 0 200 120" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
    <defs>
      <linearGradient id="gradClassic" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={primaryColor} />
        <stop offset="100%" stopColor={primaryColor} stopOpacity={0.8} />
      </linearGradient>
    </defs>
    <path
      d="M40 70 L40 45 Q40 35 50 35 L120 35 Q130 35 130 45 L130 55 L165 55 Q175 55 175 65 L175 80 L30 80 L30 70 Z"
      fill="url(#gradClassic)"
    />
    <rect x="48" y="42" width="30" height="20" rx="2" fill="white" fillOpacity="0.3" />
    <rect x="85" y="42" width="35" height="20" rx="2" fill="white" fillOpacity="0.3" />
    <circle cx="60" cy="85" r="18" fill="#334155" />
    <circle cx="145" cy="85" r="18" fill="#334155" />
    <path d="M25 80 Q25 65 50 65 L155 65 Q180 65 180 80" stroke="#334155" strokeWidth="3" />
  </svg>
);

export const HobbyLogo = ({
  primaryColor = "#FF6B00",
  className = "h-12",
}: HeaderLogoSvgProps) => (
  <svg viewBox="0 0 200 120" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
    <defs>
      <linearGradient id="gradHobby" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={primaryColor} />
        <stop offset="100%" stopColor={primaryColor} stopOpacity={0.8} />
      </linearGradient>
    </defs>
    <path
      d="M20 75 L20 68 Q20 60 35 58 L140 58 Q145 45 155 45 L175 45 Q185 45 185 55 L185 75 L20 75 Z"
      fill="url(#gradHobby)"
    />
    <path d="M138 58 L152 47" stroke="white" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.5" />
    <circle cx="55" cy="78" r="14" fill="#334155" />
    <circle cx="155" cy="78" r="14" fill="#334155" />
    <line x1="45" y1="68" x2="130" y2="68" stroke="white" strokeWidth="1" strokeOpacity="0.3" />
  </svg>
);

export const BubbleLogo = ({
  primaryColor = "#FF6B00",
  className = "h-12",
}: HeaderLogoSvgProps) => (
  <svg viewBox="0 0 200 120" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
    <defs>
      <linearGradient id="gradBubble" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={primaryColor} />
        <stop offset="100%" stopColor={primaryColor} stopOpacity={0.8} />
      </linearGradient>
    </defs>
    <path
      d="M45 80 Q30 80 30 65 Q30 35 100 25 Q170 35 170 65 Q170 80 155 80 Z"
      fill="url(#gradBubble)"
    />
    <circle cx="160" cy="50" r="6" fill="white" fillOpacity="0.5" />
    <path d="M60 55 Q60 40 95 35 L95 55 Z" fill="white" fillOpacity="0.3" />
    <path d="M105 35 Q140 40 140 55 L105 55 Z" fill="white" fillOpacity="0.3" />
    <circle cx="60" cy="85" r="16" fill="#334155" />
    <circle cx="140" cy="85" r="16" fill="#334155" />
  </svg>
);

export const RacingLogo = ({
  primaryColor = "#FF6B00",
  className = "h-12",
}: HeaderLogoSvgProps) => (
  <svg viewBox="0 0 200 120" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
    <defs>
      <linearGradient id="gradRacing" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={primaryColor} />
        <stop offset="100%" stopColor={primaryColor} stopOpacity={0.8} />
      </linearGradient>
    </defs>
    <path d="M25 62 L50 62 L48 56 L22 56 Z" fill="#334155" />
    <path
      d="M20 80 L20 72 Q20 65 35 65 L60 65 Q75 42 100 42 L140 42 Q175 45 185 68 Q190 75 190 80 Z"
      fill="url(#gradRacing)"
    />
    <path d="M95 45 Q135 45 145 62 L85 62 Q85 45 95 45 Z" fill="white" fillOpacity="0.3" />
    <circle cx="55" cy="80" r="15" fill="#1e293b" />
    <circle cx="155" cy="80" r="15" fill="#1e293b" />
  </svg>
);

export const TruckLogo = ({
  primaryColor = "#FF6B00",
  className = "h-12",
}: HeaderLogoSvgProps) => (
  <svg viewBox="0 0 200 120" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
    <defs>
      <linearGradient id="gradTruck" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={primaryColor} />
        <stop offset="100%" stopColor={primaryColor} stopOpacity={0.8} />
      </linearGradient>
    </defs>
    <path
      d="M20 75 L20 65 Q20 62 25 62 L75 62 L75 42 Q75 38 80 38 L130 38 Q135 38 138 42 L155 65 L185 65 Q190 65 190 68 L190 75 Z"
      fill="url(#gradTruck)"
    />
    <path d="M82 43 L105 43 L105 60 L82 60 Z" fill="white" fillOpacity="0.3" />
    <path d="M110 43 L128 43 L142 60 L110 60 Z" fill="white" fillOpacity="0.3" />
    <circle cx="55" cy="82" r="16" fill="#1e293b" />
    <circle cx="155" cy="82" r="16" fill="#1e293b" />
  </svg>
);

export const SUVLogo = ({
  primaryColor = "#FF6B00",
  className = "h-12",
}: HeaderLogoSvgProps) => (
  <svg viewBox="0 0 200 120" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
    <defs>
      <linearGradient id="gradSUV" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={primaryColor} />
        <stop offset="100%" stopColor={primaryColor} stopOpacity={0.8} />
      </linearGradient>
    </defs>
    <path d="M25 75 L25 45 L135 45 L155 60 L185 60 L185 75 Z" fill="url(#gradSUV)" />
    <path d="M25 55 Q15 55 15 65 Q15 75 25 75" fill="#1e293b" />
    <rect x="35" y="48" width="45" height="15" fill="white" fillOpacity="0.3" />
    <rect x="85" y="48" width="40" height="15" fill="white" fillOpacity="0.3" />
    <circle cx="60" cy="82" r="16" fill="#1e293b" />
    <circle cx="150" cy="82" r="16" fill="#1e293b" />
  </svg>
);

export const CrossoverLogo = ({
  primaryColor = "#FF6B00",
  className = "h-12",
}: HeaderLogoSvgProps) => (
  <svg viewBox="0 0 200 120" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
    <defs>
      <linearGradient id="gradCross" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={primaryColor} />
        <stop offset="100%" stopColor={primaryColor} stopOpacity={0.8} />
      </linearGradient>
    </defs>
    <path
      d="M25 75 L25 68 Q25 55 45 52 L110 50 Q135 48 150 62 L185 68 L185 75 Z"
      fill="url(#gradCross)"
    />
    <path d="M110 50 Q125 48 140 55" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
    <path d="M55 54 L100 52 L100 65 L55 65 Z" fill="white" fillOpacity="0.3" />
    <path d="M105 52 L135 52 Q145 55 145 65 L105 65 Z" fill="white" fillOpacity="0.3" />
    <circle cx="60" cy="80" r="15" fill="#1e293b" />
    <circle cx="150" cy="80" r="15" fill="#1e293b" />
  </svg>
);

export const headerLogoPresets = [
  {
    key: "classic" as const,
    label: "Classic",
    Logo: ClassicLogo,
  },
  {
    key: "hobby" as const,
    label: "Hobby",
    Logo: HobbyLogo,
  },
  {
    key: "bubble_car" as const,
    label: "Bubble Car",
    Logo: BubbleLogo,
  },
  {
    key: "racing" as const,
    label: "Racing",
    Logo: RacingLogo,
  },
  {
    key: "truck" as const,
    label: "Truck",
    Logo: TruckLogo,
  },
  {
    key: "suv" as const,
    label: "SUV",
    Logo: SUVLogo,
  },
  {
    key: "crossover" as const,
    label: "Crossover",
    Logo: CrossoverLogo,
  },
] as const;

export function isHeaderLogoPresetKey(value: string): value is HeaderLogoPresetKey {
  return headerLogoPresets.some((preset) => preset.key === value);
}

export function getHeaderLogoPreset(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  return headerLogoPresets.find((preset) => preset.key === value) ?? null;
}
