import React from 'react';
import {
  Camera,
  Check,
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  MapPin,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Radio,
  ShieldCheck,
  Smartphone,
  Terminal,
  User,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { GROUP_NAME, GroupMember } from '../data/groupData';
import { getSavedWsUrl, saveWsUrl } from '../services/realtimeSync';
import { BusinessBriefcaseIcon, MemberAvatar } from './Icons';

const EMOJIS = [
  '😊', '😂', '❤️', '👍', '🙏', '😍', '🔥', '🎉',
  '👋', '✨', '😎', '🤝', '💯', '✅', '📦', '🚚',
  '👏', '👌', '📱', '💼', '💊', '🌿', '⭐', '🚀',
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

export const EmojiPickerPanel: React.FC<EmojiPickerProps> = ({ onSelect }) => (
  <div className="mx-2 mb-1.5 rounded-2xl bg-white p-3 shadow-[0_2px_12px_rgba(11,20,26,0.16)] border border-[#E9EDEF]">
    <div className="grid grid-cols-8 gap-1">
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSelect(emoji)}
          className="h-10 flex items-center justify-center rounded-xl text-xl hover:bg-[#F0F2F5] active:scale-90 transition-transform"
        >
          {emoji}
        </button>
      ))}
    </div>
  </div>
);

interface AttachmentSheetProps {
  onPickImage: () => void;
  onPickVideo?: () => void;
  onPickDocument: () => void;
  onSendQuickItem: (label: string) => void;
  onClose: () => void;
}

export const AttachmentSheet: React.FC<AttachmentSheetProps> = ({
  onPickImage,
  onPickVideo,
  onPickDocument,
  onSendQuickItem,
  onClose,
}) => {
  const items = [
    { label: 'Document', icon: FileText, bg: 'bg-[#7F66FF]', action: onPickDocument },
    { label: 'Camera', icon: Camera, bg: 'bg-[#FF2E74]', action: onPickImage },
    { label: 'Gallery', icon: ImageIcon, bg: 'bg-[#BF59CF]', action: onPickImage },
    ...(onPickVideo
      ? [{ label: 'Video', icon: Film, bg: 'bg-[#F59E0B]', action: onPickVideo }]
      : []),
    {
      label: 'Location',
      icon: MapPin,
      bg: 'bg-[#1FA855]',
      action: () => onSendQuickItem('Shared location: Cumilla, Bangladesh'),
    },
    {
      label: 'Contact',
      icon: User,
      bg: 'bg-[#009DE2]',
      action: () => onSendQuickItem('Shared contact: +880 1645-745917'),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/25" onClick={onClose}>
      <div
        className="w-full max-w-xl mx-2 mb-16 rounded-2xl bg-white p-5 shadow-[0_4px_20px_rgba(11,20,26,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-3 gap-y-5 gap-x-4">
          {items.map(({ label, icon: Icon, bg, action }) => (
            <button
              key={label}
              type="button"
              onClick={action}
              className="flex flex-col items-center gap-2 group"
            >
              <span
                className={`w-14 h-14 rounded-full ${bg} text-white flex items-center justify-center shadow-sm group-active:scale-95 transition-transform`}
              >
                <Icon className="w-6 h-6" />
              </span>
              <span className="text-[12.5px] font-medium text-[#3B4A54]">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface MemberDetailModalProps {
  member: GroupMember;
  onClose: () => void;
}

export const MemberDetailModal: React.FC<MemberDetailModalProps> = ({ member, onClose }) => (
  <div
    className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center"
    onClick={onClose}
  >
    <div
      className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-xl p-5"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-[#667781]">Member info</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close member info"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#54656F] hover:bg-[#F0F2F5]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col items-center text-center pb-2">
        <MemberAvatar
          avatarUrl={member.avatarUrl}
          alt={member.name}
          type={member.avatarType}
          bgColor={member.bgColor}
          fgColor={member.fgColor}
          sizeClass="w-20 h-20"
        />
        <p className="mt-3 text-lg font-semibold text-[#111B21]">{member.name}</p>
        <p className="text-sm text-[#667781] tabular-nums mt-0.5">{member.phone}</p>
        <div className="flex items-center gap-1.5 mt-1.5">
          {member.isAdmin && (
            <span className="bg-[#E7FCEB] text-[#15803D] text-xs font-medium px-2.5 py-0.5 rounded-[5px]">
              Group Admin
            </span>
          )}
          {member.status === 'Active' && (
            <span className="bg-[#E0F2FE] text-[#0369A1] text-xs font-medium px-2.5 py-0.5 rounded-[5px]">
              Active
            </span>
          )}
        </div>
        <p className="mt-2 text-xs text-[#667781]">Member of {GROUP_NAME}</p>

        <a
          href="https://wa.me/8801337019603?text=Help%20me"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 w-full h-11 rounded-xl bg-[#00A884] text-white text-sm font-medium flex items-center justify-center gap-2"
        >
          <Phone className="w-4 h-4" />
          Call (WhatsApp 01337019603)
        </a>
      </div>
    </div>
  </div>
);

interface CallOverlayProps {
  title: string;
  avatarType: GroupMember['avatarType'];
  mode: 'voice' | 'video';
  onEnd: () => void;
}

export const CallOverlay: React.FC<CallOverlayProps> = ({ title, avatarType, mode, onEnd }) => {
  const [muted, setMuted] = React.useState(false);
  const [speaker, setSpeaker] = React.useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-[#0B141A] text-white flex flex-col justify-between py-12 px-6">
      <div className="flex flex-col items-center text-center mt-6">
        <div className="flex items-center gap-1.5 text-xs text-[#8696A0] mb-6">
          <ShieldCheck className="w-4 h-4 text-[#00A884]" />
          <span>End-to-end encrypted</span>
        </div>
        <MemberAvatar type={avatarType} sizeClass="w-24 h-24" />
        <div className="flex items-center gap-1.5 mt-4">
          <h2 className="text-2xl font-semibold tracking-tight tabular-nums">{title}</h2>
          <BusinessBriefcaseIcon className="w-5 h-5" />
        </div>
        <p className="text-sm text-[#8696A0] mt-1.5">
          {mode === 'video' ? 'Video calling...' : 'Calling...'}
        </p>
      </div>

      <div className="w-full max-w-xs mx-auto bg-[#1F2C34] rounded-3xl px-6 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setSpeaker((prev) => !prev)}
          aria-label="Toggle speaker"
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            speaker ? 'bg-white text-[#0B141A]' : 'bg-white/10 text-white'
          }`}
        >
          <Volume2 className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setMuted((prev) => !prev)}
          aria-label="Toggle microphone"
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            muted ? 'bg-white text-[#0B141A]' : 'bg-white/10 text-white'
          }`}
        >
          {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          type="button"
          aria-label="Video mode"
          className="w-12 h-12 rounded-full bg-white/10 text-white flex items-center justify-center opacity-80"
        >
          <Video className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onEnd}
          aria-label="End call"
          className="w-12 h-12 rounded-full bg-[#EF4444] text-white flex items-center justify-center active:scale-95 transition-transform"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

interface RelaySettingsModalProps {
  status: 'connected' | 'local' | 'reconnecting';
  onSaveAndReconnect: () => void;
  onClose: () => void;
}

export const RelaySettingsModal: React.FC<RelaySettingsModalProps> = ({
  status,
  onSaveAndReconnect,
  onClose,
}) => {
  const [wsInput, setWsInput] = React.useState(() => getSavedWsUrl());

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveWsUrl(wsInput);
    onSaveAndReconnect();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E9EDEF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Radio className="w-5 h-5 text-[#00A884]" />
            <h3 className="text-base font-semibold text-[#111B21]">Real-Time Sync Connection</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#54656F] hover:bg-[#F0F2F5]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-sm text-[#3B4A54]">
          <div className="rounded-xl bg-[#F0F2F5] p-3 text-xs space-y-1">
            <p>
              <strong className="text-[#111B21]">Status:</strong>{' '}
              {status === 'connected'
                ? 'Live WebSocket Server Connected'
                : status === 'reconnecting'
                ? 'Reconnecting WebSocket...'
                : 'Local Broadcast Sync Active'}
            </p>
            <p className="text-[#667781]">
              To sync between Android APK and GitHub Pages across devices, enter your hosted server WebSocket URL (e.g. wss://your-server/ws).
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111B21] mb-1.5">
              WebSocket Relay URL
            </label>
            <input
              type="text"
              value={wsInput}
              onChange={(e) => setWsInput(e.target.value)}
              placeholder="wss://your-app.run.app/ws"
              className="w-full h-11 px-3.5 rounded-xl border border-[#D1D7DB] text-sm text-[#111B21] outline-none focus:border-[#00A884]"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#00A884] text-white font-medium text-sm"
          >
            Save & Reconnect
          </button>
        </form>
      </div>
    </div>
  );
};

interface CapacitorGuideModalProps {
  onClose: () => void;
}

export const CapacitorGuideModal: React.FC<CapacitorGuideModalProps> = ({ onClose }) => {
  const [copied, setCopied] = React.useState(false);
  const commands = `npm install\nnpm run build\nnpx cap sync android\nnpx cap open android`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(commands);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E9EDEF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-[#00A884]" />
            <h3 className="text-base font-semibold text-[#111B21]">Capacitor & GitHub Pages</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#54656F] hover:bg-[#F0F2F5]"
            aria-label="Close guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-[#3B4A54]">
          <p className="leading-relaxed">
            Push to GitHub to automatically deploy the <span className="font-semibold text-[#111B21]">Admin Panel Website</span> to GitHub Pages (<code className="text-xs bg-[#F0F2F5] px-1.5 py-0.5 rounded">gh-pages</code>) and build the <span className="font-semibold text-[#111B21]">Capacitor Android APK</span> via GitHub Actions.
          </p>

          <div className="rounded-xl bg-[#111B21] text-[#E9EDEF] p-3.5 relative">
            <div className="flex items-center justify-between text-xs text-[#8696A0] mb-2">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" /> Local Android Build
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 text-[#00A884] font-medium"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="text-xs font-mono leading-6 overflow-x-auto">{commands}</pre>
          </div>

          <div className="rounded-xl bg-[#F0F2F5] p-3 text-xs text-[#54656F] space-y-1">
            <p><strong className="text-[#111B21]">Workflow:</strong> .github/workflows/deploy-and-build.yml</p>
            <p><strong className="text-[#111B21]">Admin Web URL:</strong> ?view=admin (or gh-pages root)</p>
            <p><strong className="text-[#111B21]">App ID:</strong> com.chatapp.ordermanagement</p>
          </div>
        </div>
      </div>
    </div>
  );
};
