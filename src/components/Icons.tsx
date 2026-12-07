import React from 'react';
import { GroupMember } from '../data/groupData';

export const BackArrowIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M19 12H5" />
    <path d="M12 19l-7-7 7-7" />
  </svg>
);

export const GroupLavenderAvatar: React.FC<{
  avatarUrl?: string | null;
  className?: string;
  iconClassName?: string;
}> = ({ avatarUrl, className = 'w-[40px] h-[40px]', iconClassName = 'w-[22px] h-[22px]' }) => {
  const [imgError, setImgError] = React.useState(false);
  React.useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  if (avatarUrl && !imgError) {
    return (
      <div className={`${className} rounded-full bg-[#DFDCFA] shrink-0 overflow-hidden border border-black/10`}>
        <img
          src={avatarUrl}
          alt="Group profile"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-full bg-[#DFDCFA] shrink-0 flex items-center justify-center overflow-hidden`}
    >
      <svg viewBox="0 0 28 24" fill="#5A55E6" className={iconClassName}>
        <circle cx="10.5" cy="7.5" r="4" />
        <path d="M2.5 20.5c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5v1h-16v-1z" />
        <circle cx="19" cy="8.5" r="3.2" opacity="0.88" />
        <path d="M17.5 14.3c3.9.4 7 2.6 7 6.2v1h-5.2v-1c0-2.6-1.1-4.8-2.8-6.2h1z" opacity="0.88" />
      </svg>
    </div>
  );
};

export const MemberAvatar: React.FC<{
  avatarUrl?: string;
  alt?: string;
  type?: GroupMember['avatarType'];
  bgColor?: string;
  fgColor?: string;
  sizeClass?: string;
}> = ({
  avatarUrl,
  alt = 'Member profile',
  type = 'color-user',
  bgColor = '#E3F2FD',
  fgColor = '#1E88E5',
  sizeClass = 'w-[42px] h-[42px]',
}) => {
  const [imgError, setImgError] = React.useState(false);
  React.useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  if (avatarUrl && !imgError) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-[#E9EDEF] shrink-0 overflow-hidden border border-black/10`}
      >
        <img
          src={avatarUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (type === 'product') {
    return (
      <div
        className={`${sizeClass} rounded-full bg-gradient-to-br from-[#2E6B24] via-[#4D8B31] to-[#1A3F14] shrink-0 overflow-hidden flex items-center justify-center border border-black/10`}
      >
        <svg viewBox="0 0 40 40" className="w-full h-full">
          <circle cx="20" cy="20" r="20" fill="#2A5B1F" />
          <ellipse cx="20" cy="34" rx="14" ry="5" fill="#183810" />
          <rect x="14" y="11" width="12" height="19" rx="2.5" fill="#F6F3E4" />
          <rect x="15" y="7.5" width="10" height="4" rx="1" fill="#1E293B" />
          <rect x="14" y="15" width="12" height="10" fill="#3B8236" />
          <circle cx="20" cy="20" r="3" fill="#FDE047" />
        </svg>
      </div>
    );
  }

  if (type === 'dark-user') {
    return (
      <div
        className={`${sizeClass} rounded-full bg-[#090B0E] shrink-0 overflow-hidden flex items-center justify-center`}
      >
        <svg viewBox="0 0 40 40" className="w-full h-full">
          <circle cx="20" cy="20" r="20" fill="#0B0D10" />
          <circle cx="20" cy="15.5" r="5.5" fill="none" stroke="#FFFFFF" strokeWidth="2.8" />
          <path
            d="M10.5 31.5c1.6-4.5 5-6.8 9.5-6.8s7.9 2.3 9.5 6.8"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      style={{ backgroundColor: bgColor }}
      className={`${sizeClass} rounded-full shrink-0 overflow-hidden flex items-center justify-center`}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full">
        <circle cx="20" cy="16" r="5" fill={fgColor} />
        <path d="M10.5 32.5c1.5-5 5-7.5 9.5-7.5s8 2.5 9.5 7.5" fill={fgColor} />
      </svg>
    </div>
  );
};

export const BusinessBriefcaseIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="#00A884"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="3" y="7" width="18" height="13" rx="2.5" />
    <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <path d="M3 12h18" />
  </svg>
);

export const MoreVertIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <circle cx="12" cy="5.5" r="1.75" />
    <circle cx="12" cy="12" r="1.75" />
    <circle cx="12" cy="18.5" r="1.75" />
  </svg>
);

export const DeletedSlashIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="12" cy="12" r="9.5" />
    <path d="M5.5 5.5l13 13" />
  </svg>
);

export const DoubleChevronDownIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M7 7l5 5 5-5" />
    <path d="M7 13l5 5 5-5" />
  </svg>
);

export const WarningTriangleIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13.5" />
    <circle cx="12" cy="17" r="0.8" fill="currentColor" stroke="none" />
  </svg>
);

export const SmileyOutlineIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="12" cy="12" r="9.5" />
    <circle cx="9" cy="10" r="1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="10" r="1" fill="currentColor" stroke="none" />
    <path d="M8.5 14.5c1 1.7 2.2 2.5 3.5 2.5s2.5-.8 3.5-2.5" />
  </svg>
);

export const PaperclipIcon: React.FC<{ className?: string }> = ({ className = 'w-[22px] h-[22px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
  </svg>
);

export const MicOutlineIcon: React.FC<{ className?: string }> = ({ className = 'w-[22px] h-[22px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="9" y="2.5" width="6" height="11.5" rx="3" />
    <path d="M5 10.5a7 7 0 0 0 14 0" />
    <path d="M12 17.5v4" />
    <path d="M9 21.5h6" />
  </svg>
);

export const SendPlaneIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);

export const DoubleCheckIcon: React.FC<{ read?: boolean; className?: string }> = ({
  read = true,
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 20 14"
    fill="none"
    stroke={read ? '#53BDEB' : '#667781'}
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M1.5 7.5l3.5 3.5L12 3.5" />
    <path d="M6.5 7.5l3.5 3.5L17 3.5" />
  </svg>
);

export const VideoCallIcon: React.FC<{ className?: string }> = ({ className = 'w-[23px] h-[23px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="2.5" y="6" width="13.5" height="12" rx="2.5" />
    <path d="M16 10.2l5-3.2v10l-5-3.2z" />
  </svg>
);

export const PhoneCallIcon: React.FC<{ className?: string }> = ({ className = 'w-[20px] h-[20px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

export const ShieldOutlineIcon: React.FC<{ className?: string }> = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 2.5l7.5 3.2v5.8c0 5-3.2 9.2-7.5 10.5-4.3-1.3-7.5-5.5-7.5-10.5V5.7L12 2.5z" />
  </svg>
);

export const CameraOutlineIcon: React.FC<{ className?: string }> = ({ className = 'w-[22px] h-[22px]' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

