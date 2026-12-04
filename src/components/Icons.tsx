import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const Icon = ({ children, ...props }: IconProps & { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.4}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    {children}
  </svg>
);

export const StarIcon = (p: IconProps) => (
  <Icon fill="currentColor" strokeWidth={1.6} {...p}>
    <path d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4L2.8 9.3l6.4-.8z" />
  </Icon>
);

export const FlameIcon = (p: IconProps) => (
  <Icon fill="currentColor" strokeWidth={1.4} {...p}>
    <path d="M12.6 2.2c.6 3.4-1 5-2.6 6.8C8.3 10.9 7 12.6 7 15a5 5 0 0010 0c0-1.5-.5-2.7-1.2-3.8-.5 1-1.2 1.7-2.2 2 .9-3.4.6-7.4-1-11z" />
  </Icon>
);

export const HomeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5M10 20v-5h4v5" />
  </Icon>
);

export const ChartIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
  </Icon>
);

export const MusicIcon = ({ off, ...p }: IconProps & { off?: boolean }) => (
  <Icon {...p}>
    <path d="M9 18V6l10-2v12" />
    <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
    <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
    {off && <path d="M3 3l18 18" />}
  </Icon>
);

export const SoundIcon = ({ off, ...p }: IconProps & { off?: boolean }) => (
  <Icon {...p}>
    <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor" />
    {off ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11" />}
  </Icon>
);

export const TargetIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.2" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </Icon>
);

export const ClockIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4.2l2.8 1.8M9.5 2.5h5" />
  </Icon>
);

export const LockIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" fill="currentColor" />
    <path d="M8 10.5V8a4 4 0 018 0v2.5" />
  </Icon>
);

export const BackspaceIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5" />
  </Icon>
);

export const CheckIcon = (p: IconProps) => (
  <Icon strokeWidth={3.2} {...p}>
    <path d="M4.5 12.5l5 5 10-11" />
  </Icon>
);

export const ArrowIcon = (p: IconProps) => (
  <Icon strokeWidth={3} {...p}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Icon>
);

export const MenuIcon = (p: IconProps) => (
  <Icon fill="currentColor" strokeWidth={0} {...p}>
    <circle cx="5" cy="12" r="2.2" />
    <circle cx="12" cy="12" r="2.2" />
    <circle cx="19" cy="12" r="2.2" />
  </Icon>
);

export const InstallIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.5v11M7.5 10.5l4.5 4.5 4.5-4.5M5 19.5h14" />
  </Icon>
);

export const ShareIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 14.5V3.5M8 7l4-4 4 4M7 10.5H5.5v10h13v-10H17" />
  </Icon>
);

export const CloseIcon = (p: IconProps) => (
  <Icon strokeWidth={3} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);
