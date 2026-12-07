import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Delete,
  Lock,
  Pause,
  Pencil,
  PhoneCall,
  Play,
  Plus,
  Search,
  Settings2,
  Smartphone,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ADMIN_PROFILES,
  AdminProfile,
  GroupChatMessage,
  GroupMember,
  GroupSettings,
  InvalidMemberAlert,
  PhonePromptRequest,
  SUPER_ADMIN_PHONE,
  isSuperAdminPhone,
} from '../data/groupData';
import { copyTextToClipboard } from '../services/notificationsAndAudio';
import { DoodleWallpaper } from './DoodleWallpaper';
import {
  AttachmentSheet,
  CallOverlay,
  EmojiPickerPanel,
} from './ChatSheets';
import {
  AddMemberModal,
  EditGroupModal,
  TargetRedAlertModal,
} from './AdminManagementModals';
import {
  BackArrowIcon,
  BusinessBriefcaseIcon,
  CameraOutlineIcon,
  DeletedSlashIcon,
  DoubleCheckIcon,
  GroupLavenderAvatar,
  MemberAvatar,
  MicOutlineIcon,
  MoreVertIcon,
  PaperclipIcon,
  PhoneCallIcon,
  SendPlaneIcon,
  ShieldOutlineIcon,
  SmileyOutlineIcon,
  VideoCallIcon,
} from './Icons';

interface AdminPanelWebsiteProps {
  groupSettings: GroupSettings;
  members: GroupMember[];
  deviceProfiles: AdminProfile[];
  invalidMemberAlerts: Record<string, InvalidMemberAlert>;
  phonePromptRequest: PhonePromptRequest | null;
  profileMessages: Record<string, GroupChatMessage[]>;
  groupMessages: GroupChatMessage[];
  unreadByProfile: Record<string, number>;
  onMarkProfileRead: (phone: string) => void;
  onSendFromAdminProfile: (profilePhone: string, message: GroupChatMessage) => void;
  onEditMessage: (messageId: string, newText: string, actorPhone: string) => void;
  onDeleteMessage: (messageId: string, actorPhone: string) => void;
  onUpdateGroupSettings: (settings: GroupSettings) => void;
  onAddMember: (member: GroupMember) => void;
  onUpsertAlert: (alert: InvalidMemberAlert) => void;
  onRemoveAlert: (targetDeviceId: string) => void;
  onVerifyDecision: (
    targetDeviceId: string,
    decision: 'yes' | 'no',
    actorPhone: string,
    messageId?: string
  ) => void;
  onUpdate8Boxes: (
    targetDeviceId: string,
    serialBoxes: string[],
    actorPhone: string
  ) => void;
  onRemoteCopy: (targetDeviceId: string, actorPhone: string) => void;
  onTogglePhonePrompt: (active: boolean) => void;
  onSwitchToGroupInbox: () => void;
  onOpenRelaySettings: () => void;
  onOpenCapacitorGuide: () => void;
  connectionStatus: 'connected' | 'local' | 'reconnecting';
}

const formatNow = (): string => {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const AdminPanelWebsite: React.FC<AdminPanelWebsiteProps> = ({
  groupSettings,
  members,
  deviceProfiles,
  invalidMemberAlerts,
  phonePromptRequest,
  profileMessages,
  groupMessages,
  unreadByProfile,
  onMarkProfileRead,
  onSendFromAdminProfile,
  onEditMessage,
  onDeleteMessage,
  onUpdateGroupSettings,
  onAddMember,
  onUpsertAlert,
  onRemoveAlert,
  onVerifyDecision,
  onUpdate8Boxes,
  onRemoteCopy,
  onTogglePhonePrompt,
  onSwitchToGroupInbox,
  onOpenRelaySettings,
  onOpenCapacitorGuide,
  connectionStatus,
}) => {
  const [activeProfile, setActiveProfile] = useState<AdminProfile | null>(null);
  const [filterChip, setFilterChip] = useState<'all' | 'unread' | 'favorites' | 'groups'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMenu, setShowMenu] = useState(false);

  // Admin Management Modals
  const [showEditGroup, setShowEditGroup] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showRedAlertModal, setShowRedAlertModal] = useState(false);
  const [modalInitialDeviceId, setModalInitialDeviceId] = useState<string | undefined>(undefined);
  const [copiedDeviceId, setCopiedDeviceId] = useState<string | null>(null);
  const [selectedControllerDeviceId, setSelectedControllerDeviceId] = useState<string>('');
  const [remoteCopyFeedback, setRemoteCopyFeedback] = useState<string | null>(null);

  // 1-on-1 Profile Inbox state
  const [draft, setDraft] = useState('');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAttachments, setShowAttachments] = useState(false);
  const [activeCall, setActiveCall] = useState<'voice' | 'video' | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const remoteBoxRefs = useRef<(HTMLInputElement | null)[]>([]);

  const isSuperAdminInbox = Boolean(activeProfile && isSuperAdminPhone(activeProfile.phone));

  const activeAlertsList = useMemo(
    () => Object.values(invalidMemberAlerts || {}),
    [invalidMemberAlerts]
  );

  const privateSuperMessages = useMemo(() => {
    if (!isSuperAdminInbox) return [];
    return (profileMessages[SUPER_ADMIN_PHONE] ?? []).filter(
      (m) => Boolean(m.verificationCode4) || m.id.startsWith('phone-submit-')
    );
  }, [isSuperAdminInbox, profileMessages]);

  const currentMessages = useMemo(() => {
    if (!activeProfile) return [];
    if (isSuperAdminPhone(activeProfile.phone)) {
      return groupMessages;
    }
    return profileMessages[activeProfile.phone] ?? [];
  }, [activeProfile, groupMessages, profileMessages]);

  useEffect(() => {
    if (activeAlertsList.length === 0) {
      setSelectedControllerDeviceId('');
    } else if (
      !selectedControllerDeviceId ||
      !invalidMemberAlerts[selectedControllerDeviceId]
    ) {
      setSelectedControllerDeviceId(activeAlertsList[0].targetDeviceId);
    }
  }, [activeAlertsList, invalidMemberAlerts, selectedControllerDeviceId]);

  useEffect(() => {
    if (activeProfile && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [
    activeProfile,
    currentMessages.length,
    privateSuperMessages.length,
    showEmoji,
    activeAlertsList.length,
  ]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const handleCopyDeviceId = async (devId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    await copyTextToClipboard(devId);
    setCopiedDeviceId(devId);
    window.setTimeout(() => {
      setCopiedDeviceId((cur) => (cur === devId ? null : cur));
    }, 1800);
  };

  const combinedProfiles = useMemo(
    () => [...deviceProfiles, ...ADMIN_PROFILES],
    [deviceProfiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedProfiles.filter((profile) => {
      if (filterChip === 'unread' && (unreadByProfile[profile.phone] ?? 0) === 0) {
        return false;
      }
      if (filterChip === 'favorites' && !profile.isFavorite) {
        return false;
      }
      if (filterChip === 'groups') {
        return false;
      }
      if (!q) return true;
      const lastMsg = (profileMessages[profile.phone] ?? []).slice(-1)[0];
      return (
        profile.phone.toLowerCase().includes(q) ||
        profile.personName.toLowerCase().includes(q) ||
        (profile.deviceId && profile.deviceId.toLowerCase().includes(q)) ||
        lastMsg?.text?.toLowerCase().includes(q)
      );
    });
  }, [combinedProfiles, filterChip, searchQuery, unreadByProfile, profileMessages]);

  const handleOpenProfile = (profile: AdminProfile) => {
    setActiveProfile(profile);
    onMarkProfileRead(profile.phone);
    setShowMenu(false);
    setShowEmoji(false);
    setEditingMessageId(null);
    setEditingDraft('');
  };

  const handleSendText = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeProfile) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    onSendFromAdminProfile(activeProfile.phone, {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderPhone: activeProfile.phone,
      senderName: activeProfile.personName,
      senderAvatarUrl: activeProfile.avatarUrl,
      isMe: true,
      text: trimmed,
      time: formatNow(),
    });
    setDraft('');
    setShowEmoji(false);
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'video' | 'doc'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeProfile) return;

    if (kind === 'doc') {
      onSendFromAdminProfile(activeProfile.phone, {
        id: `${Date.now()}-doc`,
        senderPhone: activeProfile.phone,
        senderName: activeProfile.personName,
        senderAvatarUrl: activeProfile.avatarUrl,
        isMe: true,
        fileName: file.name,
        time: formatNow(),
      });
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : undefined;
        onSendFromAdminProfile(activeProfile.phone, {
          id: `${Date.now()}-${kind}`,
          senderPhone: activeProfile.phone,
          senderName: activeProfile.personName,
          senderAvatarUrl: activeProfile.avatarUrl,
          isMe: true,
          imageUrl: kind === 'image' ? result : undefined,
          videoUrl: kind === 'video' ? result : undefined,
          time: formatNow(),
        });
      };
      reader.readAsDataURL(file);
    }

    e.target.value = '';
    setShowAttachments(false);
  };

  const handleSendVoiceNote = () => {
    if (!activeProfile) return;
    onSendFromAdminProfile(activeProfile.phone, {
      id: `${Date.now()}-voice`,
      senderPhone: activeProfile.phone,
      senderName: activeProfile.personName,
      senderAvatarUrl: activeProfile.avatarUrl,
      isMe: true,
      voiceDuration: formatDuration(Math.max(1, recordSeconds)),
      time: formatNow(),
    });
    setIsRecording(false);
    setRecordSeconds(0);
  };

  const handleToggleVoicePlay = (id: string) => {
    if (playingVoiceId === id) {
      setPlayingVoiceId(null);
    } else {
      setPlayingVoiceId(id);
      window.setTimeout(() => {
        setPlayingVoiceId((current) => (current === id ? null : current));
      }, 2400);
    }
  };

  const getPreviewText = (msg?: GroupChatMessage): string => {
    if (!msg) return 'Tap to message';
    if (msg.isDeleted) return 'This message was deleted';
    if (msg.imageUrl) return '📷 Photo';
    if (msg.videoUrl) return '🎥 Video';
    if (msg.voiceDuration) return `🎤 Voice message (${msg.voiceDuration})`;
    if (msg.fileName) return msg.fileName;
    return msg.text?.replace(/\n+/g, ' ') || '';
  };

  // VIEW 2: Individual Profile Inbox (with real-time Delete)
  if (activeProfile) {
    return (
      <div className="relative flex flex-col w-full h-[100dvh] bg-[#EFEAE2] overflow-hidden select-none">
        <header className="relative z-30 shrink-0 bg-white border-b border-[#E9EDEF] pt-[env(safe-area-inset-top)]">
          <div className="h-[58px] px-1 flex items-center justify-between">
            <div className="flex items-center min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setActiveProfile(null)}
                aria-label="Back to Admin Chat List"
                className="w-[40px] h-[44px] flex items-center justify-center rounded-full text-[#3B4A54] active:bg-[#F0F2F5] shrink-0"
              >
                <BackArrowIcon className="w-[22px] h-[22px]" />
              </button>

              <div className="flex items-center gap-2.5 min-w-0 flex-1 py-1 pr-2">
                <div className="w-[42px] h-[42px] rounded-full border-[2px] border-[#00A884] p-[2px] bg-white shrink-0 flex items-center justify-center">
                  <MemberAvatar
                    avatarUrl={activeProfile.avatarUrl}
                    alt={activeProfile.personName}
                    type={activeProfile.avatarType}
                    sizeClass="w-full h-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[16px] font-medium text-[#111B21] leading-[1.2] tracking-[-0.01em] truncate tabular-nums">
                      {activeProfile.personName}
                    </span>
                    <BusinessBriefcaseIcon className="w-[15px] h-[15px] shrink-0" />
                  </div>
                  <p className="text-[12px] text-[#667781] leading-[1.25] mt-[1px] truncate tabular-nums">
                    {isSuperAdminInbox
                      ? `${activeProfile.displayName} · Edit, Delete, Verify & Live 8-Box`
                      : activeProfile.isDeviceProfile
                      ? `${activeProfile.displayName}${activeProfile.submittedPhone ? ` · ${activeProfile.submittedPhone}` : ''}`
                      : `${activeProfile.displayName} · online`}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center shrink-0 pr-0.5">
              {activeProfile.isDeviceProfile && (
                <button
                  type="button"
                  onClick={(e) =>
                    handleCopyDeviceId(activeProfile.deviceId || activeProfile.phone, e)
                  }
                  className="mr-1 px-2.5 h-8 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[11.5px] font-semibold flex items-center gap-1 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedDeviceId === (activeProfile.deviceId || activeProfile.phone)
                    ? 'Copied!'
                    : 'Copy ID'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveCall('video')}
                aria-label="Video call"
                className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#111B21] active:bg-[#F0F2F5]"
              >
                <VideoCallIcon className="w-[23px] h-[23px]" />
              </button>
              <button
                type="button"
                onClick={() => setActiveCall('voice')}
                aria-label="Voice call"
                className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#111B21] active:bg-[#F0F2F5]"
              >
                <PhoneCallIcon className="w-[20px] h-[20px]" />
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowMenu((prev) => !prev)}
                  aria-label="More options"
                  className="w-[38px] h-[44px] flex items-center justify-center rounded-full text-[#111B21] active:bg-[#F0F2F5]"
                >
                  <MoreVertIcon className="w-[20px] h-[20px]" />
                </button>

                {showMenu && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setShowMenu(false)} />
                    <div className="absolute right-1 top-11 z-40 w-56 rounded-xl bg-white py-1.5 shadow-[0_4px_16px_rgba(11,20,26,0.18)] border border-[#E9EDEF] text-[14.5px] text-[#111B21]">
                      <button
                        type="button"
                        onClick={() => {
                          setShowMenu(false);
                          setActiveProfile(null);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                      >
                        Back to Admin Chat List
                      </button>
                      {activeProfile.isDeviceProfile && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowMenu(false);
                            setModalInitialDeviceId(
                              activeProfile.deviceId || activeProfile.phone
                            );
                            setShowRedAlertModal(true);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6] text-[#DC2626] font-medium"
                        >
                          Customize Red Alert for Device
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setShowMenu(false);
                          onSwitchToGroupInbox();
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6] text-[#00A884] font-medium"
                      >
                        Switch to Group Inbox
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMenu(false);
                          onOpenRelaySettings();
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                      >
                        Real-time sync settings
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="relative flex-1 overflow-hidden">
          <DoodleWallpaper />

          <div
            ref={scrollRef}
            className="relative z-10 h-full overflow-y-auto chat-scrollbar px-3.5 pt-3 pb-4 flex flex-col"
          >
            <div className="flex justify-center">
              <span className="inline-block bg-[#FFFFFF]/95 text-[#54656F] text-[11.5px] font-medium tracking-[0.02em] px-3 py-[5px] rounded-[8px] shadow-[0_1px_1px_rgba(11,20,26,0.1)]">
                TODAY
              </span>
            </div>

            <div className="mt-3 mx-auto w-full max-w-[336px] bg-[#FFEECD] rounded-[10px] px-3.5 py-2.5 shadow-[0_1px_1px_rgba(11,20,26,0.08)] flex items-center gap-2.5">
              <ShieldOutlineIcon className="w-[18px] h-[18px] text-[#3B4A54] shrink-0 ml-1" />
              <p className="text-[12.2px] leading-[1.38] text-[#3B4A54] text-center flex-1">
                Messages and calls are end-to-end encrypted. No one outside of this chat can read or listen to them.
              </p>
            </div>

            <div className="mt-4 space-y-2 flex flex-col">
              {isSuperAdminInbox && (
                <div className="mx-auto w-full max-w-[380px] rounded-xl bg-[#E7FCEB] border border-[#BBF7D0] px-3 py-2 flex items-center justify-between gap-2 text-[11.5px] text-[#166534] font-medium">
                  <span className="truncate">
                    Admin {SUPER_ADMIN_PHONE}: Edit, Delete, Verify &amp; 8-Box Control
                  </span>
                  <button
                    type="button"
                    onClick={() => onTogglePhonePrompt(!phonePromptRequest?.active)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold shrink-0 flex items-center gap-1 ${
                      phonePromptRequest?.active
                        ? 'bg-[#DC2626] text-white'
                        : 'bg-[#008069] text-white'
                    }`}
                  >
                    <PhoneCall className="w-3 h-3" />
                    {phonePromptRequest?.active ? 'Stop Phone Input' : 'Send Phone Input'}
                  </button>
                </div>
              )}

              {currentMessages.map((msg) => {
                const isMe = isSuperAdminInbox
                  ? isSuperAdminPhone(msg.senderPhone)
                  : Boolean(msg.isMe);
                const isEditingThis = isSuperAdminInbox && editingMessageId === msg.id;

                if (msg.isDeleted) {
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`rounded-[10px] px-3 py-2 shadow-[0_1px_1px_rgba(11,20,26,0.1)] flex items-center gap-2 ${
                          isMe ? 'bg-[#D9FDD3]' : 'bg-white'
                        }`}
                      >
                        <DeletedSlashIcon className="w-4 h-4 text-[#8696A0] shrink-0" />
                        <span className="text-[13.5px] italic text-[#667781]">
                          This message was deleted
                        </span>
                        <span className="text-[11px] text-[#667781] tabular-nums ml-1">
                          {msg.time}
                        </span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-1.5 group ${
                      isMe ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {isSuperAdminInbox && isMe && !isEditingThis && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMessageId(msg.id);
                            setEditingDraft(msg.text || '');
                          }}
                          aria-label="Edit message real-time"
                          title="Edit message"
                          className="w-7 h-7 rounded-full bg-white/95 text-[#008069] flex items-center justify-center shadow-sm"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg.id, activeProfile.phone)}
                          aria-label="Delete message real-time"
                          title="Delete for everyone"
                          className="w-7 h-7 rounded-full bg-white/95 text-[#DC2626] flex items-center justify-center shadow-sm"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div
                      className={`max-w-[80%] rounded-[10px] px-2.5 py-1.5 shadow-[0_1px_1px_rgba(11,20,26,0.12)] select-text ${
                        isMe ? 'bg-[#D9FDD3] rounded-tr-[2px]' : 'bg-white rounded-tl-[2px]'
                      }`}
                    >
                      {isSuperAdminInbox && !isMe && (
                        <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                          <span className="text-[11.5px] font-semibold text-[#008069] truncate">
                            {msg.senderName || msg.senderPhone}
                          </span>
                          {msg.deviceId && (
                            <button
                              type="button"
                              onClick={(e) => handleCopyDeviceId(msg.deviceId!, e)}
                              className="text-[10px] text-[#0369A1] bg-[#E0F2FE] px-1.5 py-[0.5px] rounded tabular-nums flex items-center gap-1"
                            >
                              <span>{msg.deviceId}</span>
                              <Copy className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      )}

                      {!isSuperAdminInbox && !isMe && msg.source === 'group' && (
                        <p className="text-[11.5px] font-medium text-[#00A884] mb-0.5 truncate">
                          From {groupSettings.name}
                        </p>
                      )}

                      {msg.imageUrl && (
                        <img
                          src={msg.imageUrl}
                          alt="Shared attachment"
                          referrerPolicy="no-referrer"
                          className="rounded-lg max-h-64 w-auto object-cover mb-1"
                        />
                      )}

                      {msg.videoUrl && (
                        <video
                          src={msg.videoUrl}
                          controls
                          playsInline
                          className="rounded-lg max-h-64 w-full bg-black mb-1"
                        />
                      )}

                      {msg.fileName && (
                        <div className="flex items-center gap-2 bg-black/5 rounded-lg px-2.5 py-2 mb-1 text-[13.5px] text-[#111B21]">
                          <span className="font-medium truncate max-w-[190px]">{msg.fileName}</span>
                        </div>
                      )}

                      {msg.voiceDuration && (
                        <div className="flex items-center gap-2.5 min-w-[180px] py-1">
                          <button
                            type="button"
                            onClick={() => handleToggleVoicePlay(msg.id)}
                            aria-label="Play voice note"
                            className="w-8 h-8 rounded-full bg-[#00A884] text-white flex items-center justify-center shrink-0"
                          >
                            {playingVoiceId === msg.id ? (
                              <Pause className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4 ml-0.5" />
                            )}
                          </button>
                          <div className="flex-1 flex flex-col gap-1">
                            <div className="h-1.5 bg-[#111B21]/15 rounded-full overflow-hidden">
                              <div
                                className={`h-full bg-[#00A884] transition-all duration-500 ${
                                  playingVoiceId === msg.id ? 'w-full' : 'w-1/4'
                                }`}
                              />
                            </div>
                            <span className="text-[11px] text-[#667781] tabular-nums">
                              {msg.voiceDuration}
                            </span>
                          </div>
                        </div>
                      )}

                      {isEditingThis ? (
                        <div className="min-w-[220px] space-y-2 py-1">
                          <textarea
                            value={editingDraft}
                            onChange={(e) => setEditingDraft(e.target.value)}
                            rows={3}
                            autoFocus
                            placeholder="Edit message text..."
                            className="w-full rounded-lg border border-[#00A884] bg-white px-2.5 py-1.5 text-[14px] text-[#111B21] outline-none resize-y"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMessageId(null);
                                setEditingDraft('');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white border border-[#D1D7DB] text-[12px] text-[#54656F] font-medium"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={!editingDraft.trim()}
                              onClick={() => {
                                onEditMessage(msg.id, editingDraft, activeProfile.phone);
                                setEditingMessageId(null);
                                setEditingDraft('');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#00A884] disabled:bg-[#86EFAC] text-white text-[12px] font-medium flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        msg.text && (
                          <p className="text-[14.5px] leading-[1.38] text-[#111B21] whitespace-pre-wrap break-words">
                            {msg.text}
                          </p>
                        )
                      )}

                      <div className="flex items-center justify-end gap-1 mt-0.5">
                        {msg.isEdited && (
                          <span className="text-[10.5px] italic text-[#667781] mr-0.5">
                            Edited
                          </span>
                        )}
                        <span className="text-[11px] text-[#667781] tabular-nums">{msg.time}</span>
                        {isMe && <DoubleCheckIcon read className="w-[15px] h-[12px]" />}
                      </div>
                    </div>

                    {isSuperAdminInbox && !isMe && !isEditingThis && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMessageId(msg.id);
                            setEditingDraft(msg.text || '');
                          }}
                          aria-label="Edit message real-time"
                          title="Edit message"
                          className="w-7 h-7 rounded-full bg-white/95 text-[#008069] flex items-center justify-center shadow-sm"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg.id, activeProfile.phone)}
                          aria-label="Delete message real-time"
                          title="Delete for everyone"
                          className="w-7 h-7 rounded-full bg-white/95 text-[#DC2626] flex items-center justify-center shadow-sm"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* MD Delower Hossain Private Incoming Verification & Device Phone Submissions */}
              {isSuperAdminInbox &&
                privateSuperMessages.map((msg) => {
                  const isVerify = Boolean(msg.verificationCode4 && msg.verificationAlertDeviceId);
                  return (
                    <div key={msg.id} className="flex justify-start">
                      <div className="max-w-[88%] rounded-xl bg-white border border-[#CBD5E1] px-3 py-2.5 shadow-sm space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Smartphone className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                            <span className="text-[12px] font-semibold text-[#0369A1] truncate tabular-nums">
                              {msg.deviceId || msg.senderPhone}
                            </span>
                          </div>
                          {msg.deviceId && (
                            <button
                              type="button"
                              onClick={(e) => handleCopyDeviceId(msg.deviceId!, e)}
                              className="px-2 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] text-[10.5px] font-semibold flex items-center gap-1 shrink-0"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedDeviceId === msg.deviceId ? 'Copied' : 'Copy ID'}
                            </button>
                          )}
                        </div>

                        {isVerify ? (
                          <div className="space-y-2">
                            <div className="text-xs text-[#334155]">
                              <div className="font-semibold text-[#111B21]">
                                {msg.verificationTargetName} ({msg.verificationTargetPhone})
                              </div>
                              <div className="text-[11px] text-[#64748B]">
                                Secret 4-Digit Group Serial Verification
                              </div>
                            </div>

                            <div className="grid grid-cols-4 gap-1.5 max-w-[180px]">
                              {(msg.verificationCode4 || '').split('').map((digit, i) => (
                                <div
                                  key={i}
                                  className="h-9 rounded-lg border-2 border-[#1B7A6E] bg-[#F8FAFC] flex items-center justify-center text-base font-bold text-[#111B21] tabular-nums"
                                >
                                  {digit}
                                </div>
                              ))}
                            </div>

                            {msg.verificationDecision === 'pending' ? (
                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onVerifyDecision(
                                      msg.verificationAlertDeviceId!,
                                      'yes',
                                      activeProfile.phone,
                                      msg.id
                                    )
                                  }
                                  className="flex-1 h-9 rounded-lg bg-[#16A34A] text-white text-xs font-semibold flex items-center justify-center gap-1"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Yes (Approve 5s)
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onVerifyDecision(
                                      msg.verificationAlertDeviceId!,
                                      'no',
                                      activeProfile.phone,
                                      msg.id
                                    )
                                  }
                                  className="flex-1 h-9 rounded-lg bg-[#DC2626] text-white text-xs font-semibold flex items-center justify-center gap-1"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  No (Wrong)
                                </button>
                              </div>
                            ) : (
                              <div
                                className={`text-[11.5px] font-semibold px-2.5 py-1 rounded-lg inline-block ${
                                  msg.verificationDecision === 'yes'
                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                    : 'bg-[#FEE2E2] text-[#DC2626]'
                                }`}
                              >
                                {msg.verificationDecision === 'yes'
                                  ? 'Approved (Success! + 5s -> 8-Box)'
                                  : 'Rejected (Wrong group সিরিয়াল নাম্বার)'}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <p className="text-[13.5px] text-[#111B21] whitespace-pre-wrap break-words font-medium tabular-nums">
                              {msg.text}
                            </p>
                            {msg.deviceId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setModalInitialDeviceId(msg.deviceId);
                                  setShowRedAlertModal(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[11px] font-semibold"
                              >
                                Send Red Alert Card to {msg.deviceId}
                              </button>
                            )}
                          </div>
                        )}

                        <div className="flex justify-end">
                          <span className="text-[10.5px] text-[#667781] tabular-nums">
                            {msg.time}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </main>

        {/* Live 8-Box Remote Controller Dock inside MD Delower Hossain's Inbox */}
        {isSuperAdminInbox && activeAlertsList.length > 0 && (() => {
          const activeTarget =
            invalidMemberAlerts[selectedControllerDeviceId] || activeAlertsList[0];
          const boxes =
            activeTarget.serialBoxes?.length === 8
              ? activeTarget.serialBoxes
              : Array(8).fill('');

          const handleRemoteBoxInput = (idx: number, val: string) => {
            const cleaned = val.toUpperCase().replace(/[^A-Z0-9]/g, '');
            const next = [...boxes];
            if (!cleaned) {
              next[idx] = '';
              onUpdate8Boxes(activeTarget.targetDeviceId, next, activeProfile.phone);
              return;
            }
            if (cleaned.length > 1) {
              for (let i = 0; i < cleaned.length && idx + i < 8; i++) {
                next[idx + i] = cleaned[i];
              }
              onUpdate8Boxes(activeTarget.targetDeviceId, next, activeProfile.phone);
              const focusIdx = Math.min(7, idx + cleaned.length);
              remoteBoxRefs.current[focusIdx]?.focus();
              return;
            }
            next[idx] = cleaned;
            onUpdate8Boxes(activeTarget.targetDeviceId, next, activeProfile.phone);
            if (idx < 7) {
              remoteBoxRefs.current[idx + 1]?.focus();
            }
          };

          const handleRemoteKeyDown = (
            idx: number,
            e: React.KeyboardEvent<HTMLInputElement>
          ) => {
            if (e.key === 'Backspace') {
              if (boxes[idx]) {
                const next = [...boxes];
                next[idx] = '';
                onUpdate8Boxes(activeTarget.targetDeviceId, next, activeProfile.phone);
              } else if (idx > 0) {
                const next = [...boxes];
                next[idx - 1] = '';
                onUpdate8Boxes(activeTarget.targetDeviceId, next, activeProfile.phone);
                remoteBoxRefs.current[idx - 1]?.focus();
              }
              e.preventDefault();
            }
          };

          const handleEraseOne = () => {
            const next = [...boxes];
            for (let i = 7; i >= 0; i--) {
              if (next[i]) {
                next[i] = '';
                onUpdate8Boxes(activeTarget.targetDeviceId, next, activeProfile.phone);
                remoteBoxRefs.current[i]?.focus();
                return;
              }
            }
          };

          return (
            <div className="relative z-20 shrink-0 bg-[#F8FAFC] border-t border-[#CBD5E1] px-3 py-2 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 min-w-0">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                  <span className="text-[11.5px] font-bold text-[#111B21] truncate">
                    Live 8-Box Remote ({activeTarget.memberName})
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1]">
                    {activeTarget.stage === 'ready_8box'
                      ? '8-Box Open'
                      : activeTarget.stage === 'countdown'
                      ? 'Countdown 5s'
                      : activeTarget.stage === 'verifying_4digit'
                      ? '4-Digit Pending'
                      : 'Awaiting 4-Digit'}
                  </span>
                </div>

                {activeAlertsList.length > 1 && (
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {activeAlertsList.map((a) => (
                      <button
                        key={a.targetDeviceId}
                        type="button"
                        onClick={() => setSelectedControllerDeviceId(a.targetDeviceId)}
                        className={`px-2 py-0.5 rounded text-[10.5px] font-semibold tabular-nums ${
                          a.targetDeviceId === activeTarget.targetDeviceId
                            ? 'bg-[#0284C7] text-white'
                            : 'bg-[#E2E8F0] text-[#334155]'
                        }`}
                      >
                        {a.targetDeviceId}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-8 gap-1">
                {boxes.map((val, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      remoteBoxRefs.current[idx] = el;
                    }}
                    type="text"
                    maxLength={8}
                    value={val}
                    onChange={(e) => handleRemoteBoxInput(idx, e.target.value)}
                    onKeyDown={(e) => handleRemoteKeyDown(idx, e)}
                    aria-label={`Live remote box ${idx + 1}`}
                    className="h-9 w-full rounded-lg border-2 border-[#1B7A6E] bg-white text-center text-[15px] font-bold text-[#111B21] tabular-nums outline-none focus:ring-2 focus:ring-[#1B7A6E]/30"
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleEraseOne}
                  className="h-8 px-2.5 rounded-lg bg-white border border-[#FCA5A5] text-[#DC2626] text-[11.5px] font-semibold flex items-center gap-1"
                >
                  <Delete className="w-3.5 h-3.5" />
                  Cross (✕)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRemoteCopy(activeTarget.targetDeviceId, activeProfile.phone);
                    setRemoteCopyFeedback('Copy sent to target device!');
                    window.setTimeout(() => setRemoteCopyFeedback(null), 1800);
                  }}
                  className="flex-1 h-8 px-3 rounded-lg bg-[#008069] text-white text-[11.5px] font-semibold flex items-center justify-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {remoteCopyFeedback || 'Copy to Member Clipboard'}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveAlert(activeTarget.targetDeviceId)}
                  aria-label="Remove target alert"
                  className="h-8 px-2.5 rounded-lg bg-[#FEF2F2] text-[#DC2626] text-[11.5px] font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })()}

        <footer className="relative z-20 shrink-0 pb-[max(8px,env(safe-area-inset-bottom))]">
          <DoodleWallpaper />

          <div className="relative z-10">
            {showEmoji && (
              <EmojiPickerPanel
                onSelect={(emoji) => {
                  setDraft((prev) => prev + emoji);
                  inputRef.current?.focus();
                }}
              />
            )}

            {isRecording ? (
              <div className="px-2 pt-1 flex items-center gap-2">
                <div className="flex-1 h-[48px] bg-white rounded-full px-3 flex items-center justify-between shadow-[0_1px_2px_rgba(11,20,26,0.14)]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRecording(false);
                      setRecordSeconds(0);
                    }}
                    aria-label="Cancel recording"
                    className="w-10 h-10 flex items-center justify-center text-[#EF4444] rounded-full hover:bg-red-50"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                  <div className="flex items-center gap-2 text-sm font-medium text-[#111B21] tabular-nums">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-pulse" />
                    <span>Recording {formatDuration(recordSeconds)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRecording(false);
                      setRecordSeconds(0);
                    }}
                    aria-label="Discard"
                    className="w-10 h-10 flex items-center justify-center text-[#667781]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleSendVoiceNote}
                  aria-label="Send voice note"
                  className="w-[48px] h-[48px] rounded-full bg-[#00A884] text-white flex items-center justify-center shrink-0 shadow-[0_1px_3px_rgba(11,20,26,0.2)]"
                >
                  <SendPlaneIcon className="w-[20px] h-[20px] ml-0.5" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendText} className="px-2 pt-1 flex items-center gap-1.5">
                <div className="flex-1 flex items-center bg-white rounded-full min-h-[48px] px-1.5 shadow-[0_1px_2px_rgba(11,20,26,0.14)]">
                  <button
                    type="button"
                    onClick={() => setShowEmoji((prev) => !prev)}
                    aria-label="Emoji picker"
                    className={`w-[42px] h-[44px] flex items-center justify-center rounded-full shrink-0 transition-colors ${
                      showEmoji ? 'text-[#00A884]' : 'text-[#54656F]'
                    }`}
                  >
                    <SmileyOutlineIcon className="w-[24px] h-[24px]" />
                  </button>

                  <input
                    ref={inputRef}
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onFocus={() => setShowEmoji(false)}
                    placeholder="Message"
                    aria-label="Message"
                    className="flex-1 min-w-0 bg-transparent text-[16px] text-[#111B21] placeholder:text-[#667781] outline-none px-1 py-2.5 leading-[1.35]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowAttachments(true)}
                    aria-label="Attach file"
                    className="w-[42px] h-[44px] flex items-center justify-center rounded-full text-[#54656F] shrink-0"
                  >
                    <PaperclipIcon className="w-[22px] h-[22px]" />
                  </button>
                </div>

                {draft.trim().length > 0 ? (
                  <button
                    type="submit"
                    aria-label="Send message to group"
                    className="w-[48px] h-[48px] rounded-full bg-[#00A884] active:bg-[#008F6F] text-white flex items-center justify-center shrink-0 shadow-[0_1px_3px_rgba(11,20,26,0.2)]"
                  >
                    <SendPlaneIcon className="w-[20px] h-[20px] ml-0.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsRecording(true);
                      setRecordSeconds(0);
                      setShowEmoji(false);
                    }}
                    aria-label="Record voice message"
                    className="w-[48px] h-[48px] rounded-full bg-[#00A884] active:bg-[#008F6F] text-white flex items-center justify-center shrink-0 shadow-[0_1px_3px_rgba(11,20,26,0.2)]"
                  >
                    <MicOutlineIcon className="w-[22px] h-[22px]" />
                  </button>
                )}
              </form>
            )}
          </div>
        </footer>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e, 'image')}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => handleFileChange(e, 'video')}
        />
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => handleFileChange(e, 'doc')}
        />

        {showAttachments && (
          <AttachmentSheet
            onPickImage={() => imageInputRef.current?.click()}
            onPickVideo={() => videoInputRef.current?.click()}
            onPickDocument={() => fileInputRef.current?.click()}
            onSendQuickItem={(label) => {
              onSendFromAdminProfile(activeProfile.phone, {
                id: `${Date.now()}-quick`,
                senderPhone: activeProfile.phone,
                senderName: activeProfile.personName,
                senderAvatarUrl: activeProfile.avatarUrl,
                isMe: true,
                text: label,
                time: formatNow(),
              });
              setShowAttachments(false);
            }}
            onClose={() => setShowAttachments(false)}
          />
        )}

        {activeCall && (
          <CallOverlay
            title={activeProfile.personName}
            avatarType={activeProfile.avatarType}
            mode={activeCall}
            onEnd={() => setActiveCall(null)}
          />
        )}
      </div>
    );
  }

  // VIEW 1: WhatsApp Admin Panel Chat List + Admin Tools
  return (
    <div className="relative flex flex-col w-full h-[100dvh] bg-white overflow-hidden select-none">
      <header className="shrink-0 bg-white pt-[env(safe-area-inset-top)]">
        <div className="h-[56px] px-4 flex items-center justify-between">
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1DAA61]">
            WhatsApp
          </h1>

          <div className="flex items-center gap-1 -mr-2">
            <button
              type="button"
              onClick={() => handleOpenProfile(ADMIN_PROFILES[0])}
              aria-label="Quick photo to chat"
              className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#111B21] active:bg-[#F0F2F5]"
            >
              <CameraOutlineIcon className="w-[22px] h-[22px]" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMenu((prev) => !prev)}
                aria-label="Admin menu"
                className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#111B21] active:bg-[#F0F2F5]"
              >
                <MoreVertIcon className="w-[20px] h-[20px]" />
              </button>

              {showMenu && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setShowMenu(false)} />
                  <div className="absolute right-1 top-11 z-40 w-64 rounded-xl bg-white py-1.5 shadow-[0_4px_16px_rgba(11,20,26,0.18)] border border-[#E9EDEF] text-[14.5px] text-[#111B21]">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onSwitchToGroupInbox();
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6] text-[#00A884] font-medium"
                    >
                      Switch to Group Inbox
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        setShowEditGroup(true);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                    >
                      Edit Group Name, Photo &amp; Cover
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        setShowAddMember(true);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                    >
                      Add Group Member
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        setModalInitialDeviceId(undefined);
                        setShowRedAlertModal(true);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6] text-[#DC2626] font-medium"
                    >
                      Target Red Alert (Device ID)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onTogglePhonePrompt(!phonePromptRequest?.active);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6] text-[#0369A1] font-medium"
                    >
                      {phonePromptRequest?.active
                        ? 'Stop Phone Input Broadcast'
                        : 'Send Phone Input to Devices'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onOpenRelaySettings();
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                    >
                      Real-time sync ({connectionStatus === 'connected' ? 'Live' : 'Local'})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onOpenCapacitorGuide();
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                    >
                      GitHub Pages &amp; APK setup
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto chat-scrollbar bg-white">
        {/* Search Input */}
        <div className="px-4 pt-1 pb-2.5">
          <div className="h-[44px] bg-[#F0F2F5] rounded-full px-4 flex items-center gap-3">
            <Search className="w-[18px] h-[18px] text-[#54656F] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ask Meta AI or Search"
              className="flex-1 bg-transparent text-[15px] text-[#111B21] placeholder:text-[#667781] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="text-[#667781] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Chips */}
        <div className="px-4 py-1.5 flex items-center gap-2 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unread', label: 'Unread' },
              { id: 'favorites', label: 'Favorites' },
              { id: 'groups', label: 'Groups' },
            ] as const
          ).map((chip) => {
            const active = filterChip === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilterChip(chip.id)}
                className={`px-3.5 py-1.5 rounded-full text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#D8FDD2] text-[#0A5C36]'
                    : 'bg-[#F0F2F5] text-[#54656F] active:bg-[#E2E6EA]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onSwitchToGroupInbox}
            aria-label="Open Group Inbox"
            className="w-[36px] h-[32px] rounded-full bg-[#F0F2F5] text-[#54656F] flex items-center justify-center shrink-0 active:bg-[#E2E6EA]"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Admin Quick Action Bar */}
        <div className="px-4 pt-2 pb-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setShowEditGroup(true)}
            className="h-10 px-2 rounded-xl bg-[#F0F2F5] hover:bg-[#E5E9EC] text-[#111B21] text-[12px] font-medium flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#00A884] shrink-0" />
            <span className="truncate">Group &amp; Cover</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddMember(true)}
            className="h-10 px-2 rounded-xl bg-[#F0F2F5] hover:bg-[#E5E9EC] text-[#111B21] text-[12px] font-medium flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#00A884] shrink-0" />
            <span className="truncate">Add Member</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setModalInitialDeviceId(undefined);
              setShowRedAlertModal(true);
            }}
            className="h-10 px-2 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-[12px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Target Red Alert</span>
          </button>
          <button
            type="button"
            onClick={() => onTogglePhonePrompt(!phonePromptRequest?.active)}
            className={`h-10 px-2 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap border ${
              phonePromptRequest?.active
                ? 'bg-[#0284C7] text-white border-[#0284C7]'
                : 'bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#0369A1] border-[#BFDBFE]'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {phonePromptRequest?.active ? 'Phone Input Active' : 'Send Phone Input'}
            </span>
          </button>
        </div>

        {/* Active Targeted Red Alert Status Rows */}
        {activeAlertsList.length > 0 && (
          <div className="mx-4 mt-2 space-y-1.5">
            {activeAlertsList.map((alert) => (
              <div
                key={alert.targetDeviceId}
                className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    setModalInitialDeviceId(alert.targetDeviceId);
                    setShowRedAlertModal(true);
                  }}
                  className="flex items-center gap-2 min-w-0 text-left flex-1"
                >
                  <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <span className="text-xs text-[#991B1B] font-medium truncate">
                    {alert.targetDeviceId}: {alert.memberName} ({alert.memberPhone}) ·{' '}
                    {alert.stage === 'ready_8box'
                      ? '8-Box Open'
                      : alert.stage === 'countdown'
                      ? 'Countdown'
                      : alert.stage === 'verifying_4digit'
                      ? '4-Digit Pending'
                      : '4-Box Ready'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveAlert(alert.targetDeviceId)}
                  aria-label="Remove red alert"
                  className="text-[#DC2626] p-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Chat Rows */}
        <div className="mt-2">
          {filterChip === 'groups' ? (
            <button
              type="button"
              onClick={onSwitchToGroupInbox}
              className="w-full px-4 py-3 flex items-center gap-3.5 text-left hover:bg-[#F7F8FA] active:bg-[#F0F2F5]"
            >
              <GroupLavenderAvatar
                avatarUrl={groupSettings.avatarUrl}
                className="w-[48px] h-[48px]"
                iconClassName="w-[26px] h-[26px]"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[16px] font-medium text-[#111B21] truncate">
                    {groupSettings.name}
                  </span>
                  <span className="text-[12px] text-[#667781] tabular-nums shrink-0">
                    {groupMessages[groupMessages.length - 1]?.time || '12:50 PM'}
                  </span>
                </div>
                <p className="text-[13.5px] text-[#667781] truncate mt-0.5">
                  {getPreviewText(groupMessages[groupMessages.length - 1])}
                </p>
              </div>
            </button>
          ) : (
            filteredProfiles.map((profile) => {
              const isSuper = isSuperAdminPhone(profile.phone);
              const list = isSuper ? groupMessages : (profileMessages[profile.phone] ?? []);
              const lastMsg = list[list.length - 1];
              const unread = unreadByProfile[profile.phone] ?? 0;
              const devId = profile.deviceId || profile.phone;

              return (
                <div
                  key={profile.phone}
                  onClick={() => handleOpenProfile(profile)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handleOpenProfile(profile);
                  }}
                  className="w-full px-4 py-3 flex items-center gap-3.5 text-left hover:bg-[#F7F8FA] active:bg-[#F0F2F5] transition-colors cursor-pointer"
                >
                  <MemberAvatar
                    avatarUrl={profile.avatarUrl}
                    alt={profile.personName}
                    type={profile.avatarType}
                    sizeClass="w-[48px] h-[48px]"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[16px] font-medium text-[#111B21] truncate tabular-nums">
                          {profile.isDeviceProfile
                            ? `Device ID: ${devId}`
                            : `${profile.personName} (${profile.displayName})`}
                        </span>
                        {profile.isDeviceProfile ? (
                          <button
                            type="button"
                            onClick={(e) => handleCopyDeviceId(devId, e)}
                            className="shrink-0 bg-[#E0F2FE] text-[#0369A1] text-[10.5px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-1"
                          >
                            <Copy className="w-2.5 h-2.5" />
                            {copiedDeviceId === devId ? 'Copied' : 'Copy ID'}
                          </button>
                        ) : isSuper ? (
                          <span className="shrink-0 bg-[#DCFCE7] text-[#15803D] text-[10.5px] font-semibold px-1.5 py-0.5 rounded">
                            Edit &amp; Delete
                          </span>
                        ) : profile.isGroupAdmin ? (
                          <span className="shrink-0 bg-[#E7FCEB] text-[#15803D] text-[10.5px] font-semibold px-1.5 py-0.5 rounded">
                            Group Admin
                          </span>
                        ) : null}
                      </div>
                      <span
                        className={`text-[12px] tabular-nums shrink-0 ${
                          unread > 0 ? 'text-[#1DAA61] font-medium' : 'text-[#667781]'
                        }`}
                      >
                        {lastMsg?.time || 'Yesterday'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <div className="flex items-center gap-1 min-w-0 flex-1">
                        {lastMsg?.isMe && !lastMsg.isDeleted && (
                          <DoubleCheckIcon read className="w-[16px] h-[12px] shrink-0" />
                        )}
                        <p className="text-[13.5px] text-[#667781] truncate tabular-nums">
                          {profile.submittedPhone
                            ? `📱 ${profile.submittedPhone} · ${getPreviewText(lastMsg)}`
                            : getPreviewText(lastMsg)}
                        </p>
                      </div>

                      {unread > 0 && (
                        <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#1DAA61] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums shrink-0">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {filterChip !== 'groups' && filteredProfiles.length === 0 && (
            <div className="px-6 py-10 text-center text-sm text-[#667781]">
              No matching chats
            </div>
          )}
        </div>

        {/* Footer Encryption Notice */}
        <div className="mt-8 pb-8 px-6 flex items-center justify-center gap-1.5 text-[12px] text-[#667781] text-center">
          <Lock className="w-[12px] h-[12px] text-[#667781] shrink-0" />
          <span>
            Your personal messages are{' '}
            <span className="text-[#00A884] font-medium">end-to-end encrypted</span>
          </span>
        </div>
      </main>

      {showEditGroup && (
        <EditGroupModal
          currentSettings={groupSettings}
          onSave={onUpdateGroupSettings}
          onClose={() => setShowEditGroup(false)}
        />
      )}

      {showAddMember && (
        <AddMemberModal
          existingMembers={members}
          onAddMember={onAddMember}
          onClose={() => setShowAddMember(false)}
        />
      )}

      {showRedAlertModal && (
        <TargetRedAlertModal
          members={members}
          deviceProfiles={deviceProfiles}
          groupAvatarUrl={groupSettings.avatarUrl}
          existingAlerts={invalidMemberAlerts}
          initialDeviceId={modalInitialDeviceId}
          onSendAlert={(alert) => onUpsertAlert(alert)}
          onRemoveAlert={(targetDeviceId) => onRemoveAlert(targetDeviceId)}
          onClose={() => setShowRedAlertModal(false)}
        />
      )}
    </div>
  );
};
