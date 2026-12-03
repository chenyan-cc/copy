interface UploadIconProps {
  size?: number;
}

export default function UploadIcon({ size = 34 }: UploadIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="4.5" y="6.5" width="27" height="23" rx="5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M18 23V12m0 0-4.2 4.2M18 12l4.2 4.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
