import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Info,
  LogOut,
  Pause,
  PhoneCall,
  Play,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { AdminPanelWebsite } from './components/AdminPanelWebsite';
import { DoodleWallpaper } from './components/DoodleWallpaper';
import { GroupProfileView } from './components/GroupProfileView';
import {
  AttachmentSheet,
  CapacitorGuideModal,
  EmojiPickerPanel,
  MemberDetailModal,
  RelaySettingsModal,
} from './components/ChatSheets';
import {
  BackArrowIcon,
  BusinessBriefcaseIcon,
  DeletedSlashIcon,
  DoubleCheckIcon,
  DoubleChevronDownIcon,
  GroupLavenderAvatar,
  MemberAvatar,
  MicOutlineIcon,
  MoreVertIcon,
  PaperclipIcon,
  SendPlaneIcon,
  SmileyOutlineIcon,
} from './components/Icons';
import {
  ADMIN_PROFILES,
  GroupChatMessage,
  GroupMember,
  GroupSettings,
  InvalidMemberAlert,
  SUPER_ADMIN_PHONE,
  getOrCreateDeviceId,
  isSuperAdminPhone,
  normalizePhoneDigits,
} from './data/groupData';
import {
  RealtimeBridge,
  SyncState,
  applyAdminMessageLocally,
  applyCountdownCompleteLocally,
  applyDeleteMessageLocally,
  applyEditMessageLocally,
  applyGroupMessageLocally,
  applyRemoteCopyLocally,
  applyRemoveAlertLocally,
  applySubmit4DigitLocally,
  applySubmitPhonePromptLocally,
  applyTogglePhonePromptLocally,
  applyUpdate8BoxesLocally,
  applyUpsertAlertLocally,
  applyVerifyDecisionLocally,
  getAllMembers,
  loadLocalSyncState,
} from './services/realtimeSync';
import {
  copyTextToClipboard,
  initNotifications,
  speakBengaliVoicePrompt,
  triggerRealTimeNotification,
} from './services/notificationsAndAudio';

const formatNow = (): string => {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const PHONE_REGEX = /(\+880\s?\d{4}-\d{6}|\+966\s?\d{2}\s?\d{3}\s?\d{4}|\b01\d{9}\b)/g;

const renderTextWithPhoneLinks = (text: string) => {
  const parts = text.split(PHONE_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (PHONE_REGEX.test(part)) {
      PHONE_REGEX.lastIndex = 0;
      const tel = part.replace(/[^\d+]/g, '');
      return (
        <a
          key={idx}
          href={`tel:${tel}`}
          onClick={(e) => e.stopPropagation()}
          className="text-[#008069] underline font-medium tabular-nums"
        >
          {part}
        </a>
      );
    }
    PHONE_REGEX.lastIndex = 0;
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

function getInitialViewMode(): 'group' | 'admin' {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    if (viewParam === 'admin') return 'admin';
    if (viewParam === 'group') return 'group';
    if (window.location.hash.includes('admin')) return 'admin';
  }
  const envDefault = import.meta.env.VITE_DEFAULT_VIEW as string | undefined;
  return envDefault === 'admin' ? 'admin' : 'group';
}

export default function App() {
  const [viewMode, setViewMode] = useState<'group' | 'admin'>(getInitialViewMode);
  const [deviceId] = useState<string>(() => getOrCreateDeviceId());
  const [syncState, setSyncState] = useState<SyncState>(() => loadLocalSyncState());
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'local' | 'reconnecting'>('local');
  const [unreadByProfile, setUnreadByProfile] = useState<Record<string, number>>({
    [SUPER_ADMIN_PHONE]: 0,
    '+880 1645-745917': 0,
    '+880 1328-374898': 0,
    '+880 1315-661208': 0,
  });

  const [draft, setDraft] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [canSendMessages, setCanSendMessages] = useState(true);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAttachments, setShowAttachments] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCapacitorGuide, setShowCapacitorGuide] = useState(false);
  const [showRelaySettings, setShowRelaySettings] = useState(false);
  const [selectedMember, setSelectedMember] = useState<GroupMember | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Per-Device-ID Red Alert 4-box -> 5s countdown -> 8-box states
  const [local4Boxes, setLocal4Boxes] = useState<string[]>(['', '', '', '']);
  const [shakeBoxes, setShakeBoxes] = useState(false);
  const [countdownLeftSec, setCountdownLeftSec] = useState<number>(0);
  const [remoteCopiedBanner, setRemoteCopiedBanner] = useState<string | null>(null);
  const [phonePromptInput, setPhonePromptInput] = useState('');

  const bridgeRef = useRef<RealtimeBridge | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const box4Refs = useRef<(HTMLInputElement | null)[]>([]);
  const prevProfileCountsRef = useRef<Record<string, number>>({});
  const prevGroupMsgCountRef = useRef<number | null>(null);
  const prevAlertSigRef = useRef<string>('');
  const prevPhonePromptIdRef = useRef<string | null>(null);
  const prevRemoteCopyNonceRef = useRef<number | undefined>(undefined);

  const allMembers = useMemo(
    () => getAllMembers(syncState.addedMembers),
    [syncState.addedMembers]
  );

  const myAlert: InvalidMemberAlert | null =
    syncState.invalidMemberAlerts?.[deviceId] ?? null;

  const activePhonePrompt = syncState.phonePromptRequest;
  const showPhonePromptCard = Boolean(
    activePhonePrompt?.active && !activePhonePrompt.submittedDevices?.[deviceId]
  );

  useEffect(() => {
    void initNotifications();
    if (Capacitor.isNativePlatform()) {
      StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
      StatusBar.setStyle({ style: Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#FFFFFF' }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const bridge = new RealtimeBridge(
      (incomingState) => {
        setSyncState(incomingState);
      },
      (status) => {
        setConnectionStatus(status);
      }
    );
    bridgeRef.current = bridge;
    return () => {
      bridge.destroy();
      bridgeRef.current = null;
    };
  }, []);

  // Reset 4-box inputs when alert resets to awaiting_4digit or Wrong serial
  useEffect(() => {
    if (!myAlert) {
      setLocal4Boxes(['', '', '', '']);
      return;
    }
    if (myAlert.stage === 'awaiting_4digit' && myAlert.verificationStatus === 'wrong') {
      setLocal4Boxes(['', '', '', '']);
      box4Refs.current[0]?.focus();
    } else if (myAlert.stage === 'awaiting_4digit' && myAlert.verificationStatus === 'idle') {
      setLocal4Boxes(
        myAlert.serial4Boxes?.length === 4 ? myAlert.serial4Boxes : ['', '', '', '']
      );
    }
  }, [myAlert?.id, myAlert?.stage, myAlert?.verificationStatus]);

  // 5-second countdown timer when MD Delower Hossain clicks "Yes"
  useEffect(() => {
    if (!myAlert || myAlert.stage !== 'countdown') {
      setCountdownLeftSec(0);
      return;
    }
    const targetEnd = myAlert.countdownEndsAt || Date.now() + 5000;
    const tick = () => {
      const remainingMs = Math.max(0, targetEnd - Date.now());
      const sec = Math.ceil(remainingMs / 1000);
      setCountdownLeftSec(sec);
      if (remainingMs <= 0) {
        setSyncState((prev) => {
          const next = applyCountdownCompleteLocally(prev, deviceId);
          bridgeRef.current?.broadcastLocalState(next);
          return next;
        });
        bridgeRef.current?.emitCountdownDone(deviceId);
      }
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [myAlert?.stage, myAlert?.countdownEndsAt, deviceId]);

  // Listen for Remote Copy trigger from MD Delower Hossain's Admin Inbox
  useEffect(() => {
    if (!myAlert?.remoteCopyNonce) return;
    if (prevRemoteCopyNonceRef.current === myAlert.remoteCopyNonce) return;
    prevRemoteCopyNonceRef.current = myAlert.remoteCopyNonce;

    const code8 = (myAlert.serialBoxes || []).join('');
    if (!code8) return;

    void copyTextToClipboard(code8).then((ok) => {
      setRemoteCopiedBanner(code8);
      showNotice(ok ? `8-Digit Serial Copied: ${code8}` : `Tap to copy: ${code8}`);
      window.setTimeout(() => {
        setRemoteCopiedBanner((cur) => (cur === code8 ? null : cur));
      }, 6000);
    });
  }, [myAlert?.remoteCopyNonce, myAlert?.serialBoxes]);

  // Real-time OS Notifications & SMS Tone on incoming updates
  useEffect(() => {
    const groupMsgs = syncState.groupMessages;
    if (prevGroupMsgCountRef.current === null) {
      prevGroupMsgCountRef.current = groupMsgs.length;
    } else if (groupMsgs.length > prevGroupMsgCountRef.current) {
      const added = groupMsgs.slice(prevGroupMsgCountRef.current);
      prevGroupMsgCountRef.current = groupMsgs.length;
      const incoming = added.filter((m) => !m.isMe && m.deviceId !== deviceId);
      if (incoming.length > 0) {
        const last = incoming[incoming.length - 1];
        void triggerRealTimeNotification(
          syncState.groupSettings.name,
          last.text || (last.imageUrl ? 'Sent a photo' : 'New group message')
        );
      }
    }

    const alertSig = myAlert
      ? `${myAlert.id}|${myAlert.stage}|${myAlert.verificationStatus}`
      : '';
    if (alertSig && alertSig !== prevAlertSigRef.current) {
      if (prevAlertSigRef.current !== '' || myAlert) {
        if (myAlert?.stage === 'countdown') {
          void triggerRealTimeNotification('Verification Approved', 'Success! 8-Box opening in 5s');
        } else if (myAlert?.verificationStatus === 'wrong') {
          void triggerRealTimeNotification('Serial Rejected', 'Wrong group সিরিয়াল নাম্বার');
        } else if (myAlert?.stage === 'awaiting_4digit' && prevAlertSigRef.current === '') {
          void triggerRealTimeNotification('RED ALERT Notice', `${myAlert.memberName} (${myAlert.memberPhone})`);
        }
      }
    }
    prevAlertSigRef.current = alertSig;

    const promptId = syncState.phonePromptRequest?.active
      ? syncState.phonePromptRequest.id
      : null;
    if (promptId && promptId !== prevPhonePromptIdRef.current) {
      void triggerRealTimeNotification(
        syncState.groupSettings.name,
        'অ্যাডমিন আপনার মোবাইল নাম্বার চেয়েছেন'
      );
    }
    prevPhonePromptIdRef.current = promptId;
  }, [
    syncState.groupMessages,
    syncState.groupSettings.name,
    myAlert,
    syncState.phonePromptRequest,
    deviceId,
  ]);

  useEffect(() => {
    const prevCounts = prevProfileCountsRef.current;
    const nextCounts: Record<string, number> = {};
    const unreadDeltas: Record<string, number> = {};

    const trackedProfiles = [...ADMIN_PROFILES, ...syncState.deviceProfiles];
    for (const p of trackedProfiles) {
      const list = syncState.profileMessages[p.phone] ?? [];
      nextCounts[p.phone] = list.length;
      if (prevCounts[p.phone] !== undefined && list.length > prevCounts[p.phone]) {
        const added = list.slice(prevCounts[p.phone]);
        const incomingCount = added.filter((m) => !m.isMe).length;
        if (incomingCount > 0) {
          unreadDeltas[p.phone] = incomingCount;
          if (isSuperAdminPhone(p.phone) && viewMode === 'admin') {
            const latest = added[added.length - 1];
            void triggerRealTimeNotification(
              'MD Delower Hossain · Admin Inbox',
              latest.text || 'New verification or device message'
            );
          }
        }
      } else if (prevCounts[p.phone] === undefined && p.isDeviceProfile && list.length > 0) {
        unreadDeltas[p.phone] = list.filter((m) => !m.isMe).length;
      }
    }

    prevProfileCountsRef.current = nextCounts;

    if (Object.keys(unreadDeltas).length > 0) {
      setUnreadByProfile((prev) => {
        const updated = { ...prev };
        for (const [phone, delta] of Object.entries(unreadDeltas)) {
          updated[phone] = (updated[phone] ?? 0) + delta;
        }
        return updated;
      });
    }
  }, [syncState.profileMessages, syncState.deviceProfiles, viewMode]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const showNotice = (text: string) => {
    setToast(text);
    window.setTimeout(() => {
      setToast((prev) => (prev === text ? null : prev));
    }, 2200);
  };

  const scrollToBottom = (smooth = true) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottomBtn(distanceFromBottom > 40);
  };

  const messages = syncState.groupMessages;

  const displayedMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.text?.toLowerCase().includes(q) ||
        m.senderPhone.toLowerCase().includes(q) ||
        m.senderName?.toLowerCase().includes(q) ||
        m.fileName?.toLowerCase().includes(q)
    );
  }, [messages, searchQuery]);

  const sendFromGroupInbox = (msg: GroupChatMessage) => {
    const withDevice: GroupChatMessage = {
      ...msg,
      deviceId,
    };
    setSyncState((prev) => {
      const next = applyGroupMessageLocally(prev, withDevice);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitMessage('group', withDevice);
    window.setTimeout(() => scrollToBottom(true), 40);
  };

  const sendFromAdminProfile = (profilePhone: string, msg: GroupChatMessage) => {
    setSyncState((prev) => {
      const next = applyAdminMessageLocally(prev, profilePhone, msg);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitMessage('admin', msg, profilePhone);
  };

  const handleDeleteMessage = (messageId: string, actorPhone: string) => {
    if (!isSuperAdminPhone(actorPhone)) {
      showNotice('Only Admin 01337019603 can delete messages');
      return;
    }
    setSyncState((prev) => {
      const next = applyDeleteMessageLocally(prev, messageId, actorPhone);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitDeleteMessage(messageId, actorPhone);
    showNotice('Message deleted for everyone');
  };

  const handleEditMessage = (messageId: string, newText: string, actorPhone: string) => {
    if (!isSuperAdminPhone(actorPhone)) {
      showNotice('Only Admin 01337019603 can edit messages');
      return;
    }
    const trimmed = newText.trim();
    if (!trimmed) return;
    setSyncState((prev) => {
      const next = applyEditMessageLocally(prev, messageId, trimmed, actorPhone);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitEditMessage(messageId, trimmed, actorPhone);
    showNotice('Message updated in Group Inbox');
  };

  const handleUpdateGroupSettings = (groupSettings: GroupSettings) => {
    setSyncState((prev) => {
      const next = { ...prev, groupSettings };
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitGroupUpdate(groupSettings);
    showNotice('Group profile updated');
  };

  const handleAddMember = (member: GroupMember) => {
    setSyncState((prev) => {
      const next = { ...prev, addedMembers: [member, ...prev.addedMembers] };
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitAddMember(member);
    showNotice(`${member.name} added to top of list`);
  };

  const handleUpsertAlert = (alert: InvalidMemberAlert) => {
    setSyncState((prev) => {
      const next = applyUpsertAlertLocally(prev, alert);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitUpsertAlert(alert);
    showNotice(`Red Alert fixed for ${alert.targetDeviceId}`);
  };

  const handleRemoveAlert = (targetDeviceId: string) => {
    setSyncState((prev) => {
      const next = applyRemoveAlertLocally(prev, targetDeviceId);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitRemoveAlert(targetDeviceId);
    showNotice(`Red Alert removed for ${targetDeviceId}`);
  };

  const handleSubmit4Digit = (boxesToSubmit: string[]) => {
    const timeStr = formatNow();
    setSyncState((prev) => {
      const next = applySubmit4DigitLocally(prev, deviceId, boxesToSubmit, timeStr);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitSubmit4Digit(deviceId, boxesToSubmit, timeStr);
    showNotice('4-digit serial sent to MD Delower Hossain');
  };

  const handleVerifyDecision = (
    targetDeviceId: string,
    decision: 'yes' | 'no',
    actorPhone: string,
    messageId?: string
  ) => {
    if (!isSuperAdminPhone(actorPhone)) return;
    setSyncState((prev) => {
      const next = applyVerifyDecisionLocally(
        prev,
        targetDeviceId,
        decision,
        actorPhone,
        messageId
      );
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitVerifyDecision(targetDeviceId, decision, actorPhone, messageId);
  };

  const handleUpdate8Boxes = (
    targetDeviceId: string,
    serialBoxes: string[],
    actorPhone: string
  ) => {
    if (!isSuperAdminPhone(actorPhone)) return;
    setSyncState((prev) => {
      const next = applyUpdate8BoxesLocally(prev, targetDeviceId, serialBoxes, actorPhone);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitUpdate8Boxes(targetDeviceId, serialBoxes, actorPhone);
  };

  const handleRemoteCopy = (targetDeviceId: string, actorPhone: string) => {
    if (!isSuperAdminPhone(actorPhone)) return;
    setSyncState((prev) => {
      const next = applyRemoteCopyLocally(prev, targetDeviceId, actorPhone);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitRemoteCopy(targetDeviceId, actorPhone);
  };

  const handleTogglePhonePrompt = (active: boolean) => {
    const timeStr = formatNow();
    setSyncState((prev) => {
      const next = applyTogglePhonePromptLocally(prev, active, timeStr);
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitTogglePhonePrompt(active, timeStr);
    showNotice(active ? 'Phone Input sent to all devices' : 'Phone Input stopped');
  };

  const handleSubmitPhonePrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePhonePrompt) return;
    const raw = phonePromptInput.trim();
    if (!raw) return;
    const formatted = raw.startsWith('+')
      ? raw
      : `+880 ${raw.replace(/^\+?880\s?/, '')}`;
    const timeStr = formatNow();
    setSyncState((prev) => {
      const next = applySubmitPhonePromptLocally(
        prev,
        activePhonePrompt.id,
        deviceId,
        formatted,
        timeStr
      );
      bridgeRef.current?.broadcastLocalState(next);
      return next;
    });
    bridgeRef.current?.emitSubmitPhonePrompt(
      activePhonePrompt.id,
      deviceId,
      formatted,
      timeStr
    );
    setPhonePromptInput('');
    showNotice('Phone number sent to MD Delower Hossain');
  };

  const triggerShakeAndVoice = () => {
    setShakeBoxes(true);
    speakBengaliVoicePrompt('আপনার ৪ সংখ্যার গ্রুপ সিরিয়াল নাম্বার লিখুন');
    window.setTimeout(() => setShakeBoxes(false), 600);
  };

  const handle4BoxChange = (idx: number, val: string) => {
    const cleaned = val.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const next = [...local4Boxes];

    if (!cleaned) {
      next[idx] = '';
      setLocal4Boxes(next);
      return;
    }

    if (cleaned.length > 1) {
      for (let i = 0; i < cleaned.length && idx + i < 4; i++) {
        next[idx + i] = cleaned[i];
      }
      setLocal4Boxes(next);
      const focusIdx = Math.min(3, idx + cleaned.length);
      box4Refs.current[focusIdx]?.focus();
      if (next.every((c) => c.trim().length > 0)) {
        handleSubmit4Digit(next);
      }
      return;
    }

    next[idx] = cleaned;
    setLocal4Boxes(next);
    if (idx < 3) {
      box4Refs.current[idx + 1]?.focus();
    }
    if (next.every((c) => c.trim().length > 0)) {
      handleSubmit4Digit(next);
    }
  };

  const handle4BoxKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !local4Boxes[idx] && idx > 0) {
      box4Refs.current[idx - 1]?.focus();
    }
  };

  // Auto-scroll Group Inbox whenever messages, targeted alert, or phone prompt change
  useEffect(() => {
    if (viewMode === 'group') {
      const timer = window.setTimeout(() => scrollToBottom(true), 60);
      return () => window.clearTimeout(timer);
    }
  }, [
    viewMode,
    displayedMessages.length,
    myAlert?.id,
    myAlert?.stage,
    myAlert?.verificationStatus,
    showPhonePromptCard,
  ]);

  const handleSendText = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    sendFromGroupInbox({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderPhone: 'You (Group Inbox)',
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
    if (!file) return;

    if (kind === 'doc') {
      sendFromGroupInbox({
        id: `${Date.now()}-doc`,
        senderPhone: 'You (Group Inbox)',
        isMe: true,
        fileName: file.name,
        time: formatNow(),
      });
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : undefined;
        sendFromGroupInbox({
          id: `${Date.now()}-${kind}`,
          senderPhone: 'You (Group Inbox)',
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
    const duration = formatDuration(Math.max(1, recordSeconds));
    sendFromGroupInbox({
      id: `${Date.now()}-voice`,
      senderPhone: 'You (Group Inbox)',
      isMe: true,
      voiceDuration: duration,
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

  const openMemberByPhone = (phone: string) => {
    const normalized = normalizePhoneDigits(phone);
    const found = allMembers.find((m) => normalizePhoneDigits(m.phone) === normalized);
    if (found) {
      setSelectedMember(found);
    }
  };

  const getMemberAvatarForMessage = (msg: GroupChatMessage): string | undefined => {
    if (msg.senderAvatarUrl) return msg.senderAvatarUrl;
    const normalized = normalizePhoneDigits(msg.senderPhone);
    return allMembers.find((m) => normalizePhoneDigits(m.phone) === normalized)?.avatarUrl;
  };

  const switchViewMode = (mode: 'group' | 'admin') => {
    setViewMode(mode);
    setShowMenu(false);
    setShowProfile(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('view', mode);
      window.history.replaceState({}, '', url.toString());
    }
  };

  if (viewMode === 'admin') {
    return (
      <>
        <AdminPanelWebsite
          groupSettings={syncState.groupSettings}
          members={allMembers}
          deviceProfiles={syncState.deviceProfiles}
          invalidMemberAlerts={syncState.invalidMemberAlerts}
          phonePromptRequest={syncState.phonePromptRequest}
          profileMessages={syncState.profileMessages}
          groupMessages={syncState.groupMessages}
          unreadByProfile={unreadByProfile}
          onMarkProfileRead={(phone) =>
            setUnreadByProfile((prev) => ({ ...prev, [phone]: 0 }))
          }
          onSendFromAdminProfile={sendFromAdminProfile}
          onEditMessage={handleEditMessage}
          onDeleteMessage={handleDeleteMessage}
          onUpdateGroupSettings={handleUpdateGroupSettings}
          onAddMember={handleAddMember}
          onUpsertAlert={handleUpsertAlert}
          onRemoveAlert={handleRemoveAlert}
          onVerifyDecision={handleVerifyDecision}
          onUpdate8Boxes={handleUpdate8Boxes}
          onRemoteCopy={handleRemoteCopy}
          onTogglePhonePrompt={handleTogglePhonePrompt}
          onSwitchToGroupInbox={() => switchViewMode('group')}
          onOpenRelaySettings={() => setShowRelaySettings(true)}
          onOpenCapacitorGuide={() => setShowCapacitorGuide(true)}
          connectionStatus={connectionStatus}
        />

        {showRelaySettings && (
          <RelaySettingsModal
            status={connectionStatus}
            onSaveAndReconnect={() => bridgeRef.current?.connectWebSocket()}
            onClose={() => setShowRelaySettings(false)}
          />
        )}

        {showCapacitorGuide && (
          <CapacitorGuideModal onClose={() => setShowCapacitorGuide(false)} />
        )}
      </>
    );
  }

  return (
    <div className="relative flex flex-col w-full h-[100dvh] bg-[#EFEAE2] overflow-hidden select-none">
      {/* Top Group App Bar */}
      <header className="relative z-30 shrink-0 bg-white border-b border-[#E9EDEF] pt-[env(safe-area-inset-top)]">
        {showSearchBar ? (
          <div className="h-[58px] px-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowSearchBar(false);
                setSearchQuery('');
              }}
              aria-label="Close search"
              className="w-[42px] h-[44px] flex items-center justify-center rounded-full text-[#3B4A54]"
            >
              <BackArrowIcon className="w-[22px] h-[22px]" />
            </button>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders or phone numbers..."
              autoFocus
              className="flex-1 bg-transparent text-[15.5px] text-[#111B21] placeholder:text-[#667781] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="w-10 h-10 flex items-center justify-center text-[#667781]"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        ) : (
          <div className="h-[58px] px-3 flex items-center justify-between">
            <div className="flex items-center min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setShowProfile(true)}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left py-1 pr-2 rounded-lg active:bg-[#F0F2F5]/60"
              >
                <GroupLavenderAvatar
                  avatarUrl={syncState.groupSettings.avatarUrl}
                  className="w-[40px] h-[40px]"
                  iconClassName="w-[22px] h-[22px]"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[16.5px] font-medium text-[#111B21] leading-[1.2] tracking-[-0.01em] truncate">
                    {syncState.groupSettings.name}
                  </div>
                  <p className="text-[12.5px] text-[#667781] leading-[1.25] mt-[1.5px] truncate tabular-nums">
                    01337019603, +880 1315-661208, +880 1328-374898...
                  </p>
                </div>
              </button>
            </div>

            <div className="relative shrink-0 pr-0.5">
              <button
                type="button"
                onClick={() => setShowMenu((prev) => !prev)}
                aria-label="More options"
                className="w-[42px] h-[44px] flex items-center justify-center rounded-full text-[#111B21] active:bg-[#F0F2F5]"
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
                        setShowProfile(true);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                    >
                      Group info ({allMembers.length} members)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        setShowSearchBar(true);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                    >
                      Search
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        void copyTextToClipboard(deviceId).then(() => {
                          showNotice(`Device ID Copied: ${deviceId}`);
                        });
                      }}
                      className="w-full text-left px-4 py-2 border-t border-[#E9EDEF] text-[11.5px] text-[#667781] tabular-nums hover:bg-[#F5F6F6]"
                    >
                      Device ID: <strong className="text-[#111B21]">{deviceId}</strong>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Group Chat Body */}
      <main className="relative flex-1 overflow-hidden">
        <DoodleWallpaper />

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="relative z-10 h-full overflow-y-auto chat-scrollbar px-2.5 pt-2 pb-4 space-y-[6px]"
        >
          {displayedMessages.map((msg, idx) => {
            const prevMsg = idx > 0 ? displayedMessages[idx - 1] : null;
            const isFirstInSenderGroup =
              !prevMsg ||
              prevMsg.isMe !== msg.isMe ||
              prevMsg.senderPhone !== msg.senderPhone ||
              prevMsg.isDeleted;

            if (msg.isMe) {
              if (msg.isDeleted) {
                return (
                  <div key={msg.id} className="flex justify-end pl-12 pr-1">
                    <div className="rounded-[12px] bg-[#D9FDD3] px-3 py-2 shadow-[0_1px_1px_rgba(11,20,26,0.1)] flex items-center gap-2">
                      <DeletedSlashIcon className="w-4 h-4 text-[#667781] shrink-0" />
                      <span className="text-[14px] italic text-[#54656F]">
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
                <div key={msg.id} className="flex justify-end items-end pl-10 pr-1">
                  <div className="max-w-[85%] rounded-[12px] rounded-tr-[3px] bg-[#D9FDD3] px-3 py-1.5 shadow-[0_1px_1px_rgba(11,20,26,0.12)] select-text">
                    {msg.imageUrl && (
                      <img
                        src={msg.imageUrl}
                        alt="Shared attachment"
                        referrerPolicy="no-referrer"
                        className="rounded-lg max-h-60 w-auto object-cover mb-1"
                      />
                    )}
                    {msg.videoUrl && (
                      <video
                        src={msg.videoUrl}
                        controls
                        playsInline
                        className="rounded-lg max-h-60 w-full bg-black mb-1"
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
                    {msg.text && (
                      <p className="text-[14.5px] leading-[1.38] text-[#111B21] whitespace-pre-wrap break-words">
                        {renderTextWithPhoneLinks(msg.text)}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-1 mt-0.5">
                      {msg.isEdited && (
                        <span className="text-[10.5px] italic text-[#667781] mr-0.5">
                          Edited
                        </span>
                      )}
                      <span className="text-[11px] text-[#667781] tabular-nums">{msg.time}</span>
                      <DoubleCheckIcon read className="w-[15px] h-[12px]" />
                    </div>
                  </div>
                </div>
              );
            }

            if (msg.isDeleted) {
              return (
                <div key={msg.id} className="flex items-start gap-2 pl-[38px] pr-6">
                  <div className="bg-white rounded-[12px] px-3 py-2 shadow-[0_1px_1px_rgba(11,20,26,0.1)] flex items-end gap-3">
                    <div className="flex items-center gap-1.5 text-[14.5px] italic text-[#667781]">
                      <DeletedSlashIcon className="w-4 h-4 text-[#8696A0] shrink-0" />
                      <span>This message was deleted</span>
                    </div>
                    <span className="text-[11px] text-[#667781] tabular-nums shrink-0 leading-none pb-0.5">
                      {msg.time}
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2 pr-2 ${
                  isFirstInSenderGroup ? 'mt-2' : 'pl-[38px]'
                }`}
              >
                {isFirstInSenderGroup && (
                  <button
                    type="button"
                    onClick={() => openMemberByPhone(msg.senderPhone)}
                    aria-label={`View ${msg.senderPhone}`}
                    className="shrink-0 mt-0.5"
                  >
                    <MemberAvatar
                      avatarUrl={getMemberAvatarForMessage(msg)}
                      alt={msg.senderName || msg.senderPhone}
                      type={msg.senderAvatarType}
                      sizeClass="w-[30px] h-[30px]"
                    />
                  </button>
                )}

                <div
                  className={`relative bg-white rounded-[12px] ${
                    isFirstInSenderGroup ? 'rounded-tl-[3px]' : ''
                  } px-3 py-1.5 shadow-[0_1px_1px_rgba(11,20,26,0.1)] max-w-full select-text`}
                >
                  {isFirstInSenderGroup && (
                    <button
                      type="button"
                      onClick={() => openMemberByPhone(msg.senderPhone)}
                      className="flex items-center gap-1.5 mb-0.5 text-left flex-wrap"
                    >
                      <span
                        style={{ color: msg.senderColor || '#A6632C' }}
                        className="text-[13px] font-medium leading-[1.3] tabular-nums"
                      >
                        {msg.senderIsGroupAdmin && msg.senderName
                          ? msg.senderName
                          : msg.senderPhone}
                      </span>
                      {msg.senderIsGroupAdmin && (
                        <span className="bg-[#E7FCEB] text-[#15803D] text-[10.5px] font-semibold px-1.5 py-[1px] rounded leading-tight">
                          Group Admin
                        </span>
                      )}
                    </button>
                  )}

                  {msg.imageUrl && (
                    <img
                      src={msg.imageUrl}
                      alt="Shared attachment"
                      referrerPolicy="no-referrer"
                      className="rounded-lg max-h-60 w-auto object-cover mb-1"
                    />
                  )}

                  {msg.videoUrl && (
                    <video
                      src={msg.videoUrl}
                      controls
                      playsInline
                      className="rounded-lg max-h-60 w-full bg-black mb-1"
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

                  {msg.text && (
                    <div className="text-[14.5px] leading-[1.38] text-[#111B21] whitespace-pre-wrap break-words">
                      {renderTextWithPhoneLinks(msg.text)}
                      <span className="inline-block w-[58px]" aria-hidden="true" />
                    </div>
                  )}

                  <span className="float-right -mt-4 text-[11px] text-[#667781] tabular-nums leading-none">
                    {msg.isEdited ? `Edited · ${msg.time}` : msg.time}
                  </span>
                </div>
              </div>
            );
          })}

          {displayedMessages.length === 0 && (
            <div className="mt-10 flex justify-center">
              <span className="bg-white/95 text-[#54656F] text-xs px-3.5 py-2 rounded-lg shadow-sm">
                No messages match "{searchQuery}"
              </span>
            </div>
          )}

          {/* Pinned Phone Number Input Request Card (broadcasted from Admin Panel) */}
          {showPhonePromptCard && (
            <div className="sticky bottom-1 z-20 mx-auto w-full max-w-[380px] pt-2">
              <form
                onSubmit={handleSubmitPhonePrompt}
                className="rounded-2xl overflow-hidden bg-white border-2 border-[#0284C7] shadow-[0_6px_22px_rgba(2,132,199,0.22)]"
              >
                <div className="bg-[#0284C7] text-white px-3.5 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PhoneCall className="w-4 h-4 shrink-0" />
                    <span className="text-[13px] font-bold">
                      আপনার মোবাইল নাম্বার লিখুন
                    </span>
                  </div>
                  <span className="text-[10.5px] font-semibold bg-white/20 px-2 py-0.5 rounded tabular-nums">
                    {deviceId}
                  </span>
                </div>
                <div className="p-3 space-y-2.5 bg-[#F8FAFC]">
                  <p className="text-[12px] text-[#334155]">
                    অ্যাডমিন ({SUPER_ADMIN_PHONE}) আপনার নম্বর চেয়েছেন। নম্বর লিখে পাঠান:
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="h-10 px-2.5 rounded-xl border border-[#CBD5E1] bg-white flex items-center gap-1 text-xs font-semibold text-[#111B21] shrink-0">
                      🇧🇩 +880
                    </span>
                    <input
                      type="tel"
                      required
                      value={phonePromptInput}
                      onChange={(e) => setPhonePromptInput(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[#CBD5E1] bg-white text-[14.5px] text-[#111B21] tabular-nums outline-none focus:border-[#0284C7]"
                    />
                    <button
                      type="submit"
                      className="h-10 px-3.5 rounded-xl bg-[#008069] text-white text-xs font-semibold flex items-center gap-1 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Fixed Targeted Red Alert Invalid Member Card (ONLY visible to matching Device ID) */}
          {myAlert && (
            <div className="sticky bottom-1 z-20 mx-auto w-full max-w-[380px] pt-2">
              <div className="rounded-2xl overflow-hidden bg-white border-2 border-[#DC2626] shadow-[0_6px_24px_rgba(220,38,38,0.28)]">
                {/* Red Alert Top Strip */}
                <div className="bg-[#DC2626] text-white px-3.5 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span className="text-[13px] font-bold tracking-tight">
                      অবৈধ গ্রুপ সদস্য · RED ALERT
                    </span>
                  </div>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wide bg-white/20 px-2 py-0.5 rounded tabular-nums">
                    {myAlert.targetDeviceId}
                  </span>
                </div>

                {/* Target Profile + Group Profile Photo Row */}
                <div className="p-3 bg-white flex items-center gap-2.5 border-b border-[#F1F5F9]">
                  <GroupLavenderAvatar
                    avatarUrl={myAlert.groupAvatarUrl ?? syncState.groupSettings.avatarUrl}
                    className="w-[38px] h-[38px] shrink-0"
                    iconClassName="w-5 h-5"
                  />
                  <div className="w-[46px] h-[46px] rounded-full border-2 border-[#DC2626] p-[1.5px] bg-white shrink-0">
                    <MemberAvatar
                      avatarUrl={myAlert.memberAvatarUrl}
                      alt={myAlert.memberName}
                      sizeClass="w-full h-full"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[15px] font-semibold text-[#111B21] truncate">
                        {myAlert.memberName}
                      </span>
                      <BusinessBriefcaseIcon className="w-4 h-4 shrink-0" />
                    </div>
                    <p className="text-[12.5px] text-[#DC2626] font-medium tabular-nums truncate">
                      {myAlert.memberPhone}
                    </p>
                  </div>
                  <span className="text-[10.5px] font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] px-2 py-0.5 rounded shrink-0">
                    Invalid
                  </span>
                </div>

                {/* Stage-Driven Box Area: 4-Box -> Verifying -> 5s Countdown -> Live 8-Box */}
                <div className="bg-[#F4EFEA] px-3 py-3 border-b border-[#E2DDD4]">
                  <div className="flex items-center justify-center gap-1.5 mb-2.5">
                    <span className="w-5 h-5 rounded-full border-[1.6px] border-[#1B7A6E] text-[#1B7A6E] flex items-center justify-center">
                      <Info className="w-3 h-3" />
                    </span>
                    <span className="text-[13px] font-semibold text-[#1E293B]">
                      {myAlert.stage === 'ready_8box'
                        ? 'WhatsApp Channel Instructions (8-Box)'
                        : '৪ সংখ্যার গুপ্ত গ্রুপ সিরিয়াল নাম্বার'}
                    </span>
                  </div>

                  {myAlert.stage === 'awaiting_4digit' && (
                    <div className="space-y-2">
                      <div
                        className={`grid grid-cols-4 gap-2 max-w-[220px] mx-auto ${
                          shakeBoxes ? 'animate-box-shake' : ''
                        }`}
                      >
                        {local4Boxes.map((val, idx) => (
                          <input
                            key={idx}
                            ref={(el) => {
                              box4Refs.current[idx] = el;
                            }}
                            type="text"
                            maxLength={4}
                            value={val}
                            onChange={(e) => handle4BoxChange(idx, e.target.value)}
                            onKeyDown={(e) => handle4BoxKeyDown(idx, e)}
                            aria-label={`4-digit box ${idx + 1}`}
                            className={`h-11 rounded-[8px] border-2 ${
                              myAlert.verificationStatus === 'wrong'
                                ? 'border-[#DC2626] bg-[#FEF2F2]'
                                : 'border-[#1B7A6E] bg-white'
                            } text-center text-[18px] font-bold text-[#111B21] tabular-nums outline-none focus:ring-2 focus:ring-[#1B7A6E]/30`}
                          />
                        ))}
                      </div>
                      {myAlert.verificationStatus === 'wrong' && (
                        <p className="text-center text-[12px] font-bold text-[#DC2626]">
                          Wrong group সিরিয়াল নাম্বার
                        </p>
                      )}
                    </div>
                  )}

                  {myAlert.stage === 'verifying_4digit' && (
                    <div className="space-y-2 text-center">
                      <div className="grid grid-cols-4 gap-2 max-w-[220px] mx-auto">
                        {(myAlert.serial4Boxes || ['', '', '', '']).map((val, idx) => (
                          <div
                            key={idx}
                            className="h-11 rounded-[8px] border-2 border-[#0284C7] bg-[#EFF6FF] flex items-center justify-center text-[18px] font-bold text-[#0369A1] tabular-nums"
                          >
                            {val}
                          </div>
                        ))}
                      </div>
                      <p className="text-[12px] font-medium text-[#0369A1]">
                        যাচাই করা হচ্ছে · MD Delower Hossain অনুমোদনের অপেক্ষায়...
                      </p>
                    </div>
                  )}

                  {myAlert.stage === 'countdown' && (
                    <div className="py-2 text-center space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-sm font-bold">
                        <Check className="w-4 h-4" />
                        <span>Success!</span>
                      </div>
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#1E293B] tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#008069]" />
                        <span>{countdownLeftSec} সেকেন্ড পর ৮টি বক্স চালু হবে...</span>
                      </div>
                    </div>
                  )}

                  {myAlert.stage === 'ready_8box' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-8 gap-1">
                        {myAlert.serialBoxes.map((char, idx) => (
                          <div
                            key={idx}
                            className="h-10 rounded-[7px] border-[1.8px] border-[#1B7A6E] bg-white flex items-center justify-center text-[15px] font-bold text-[#111B21] tabular-nums shadow-xs"
                          >
                            {char}
                          </div>
                        ))}
                      </div>
                      {remoteCopiedBanner && (
                        <button
                          type="button"
                          onClick={() => void copyTextToClipboard(remoteCopiedBanner)}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] text-[11.5px] font-semibold flex items-center justify-center gap-1.5 tabular-nums"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>8-Digit Copied: {remoteCopiedBanner}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Urgent Leave / Copy Action Bar */}
                <div className="p-3 bg-[#FEF2F2] space-y-2">
                  <p className="text-[12.5px] leading-[1.4] text-[#991B1B] font-medium text-center">
                    {myAlert.instructionText}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (myAlert.stage === 'awaiting_4digit') {
                        const filledCount = local4Boxes.filter((b) => b.trim().length > 0).length;
                        if (filledCount < 4) {
                          triggerShakeAndVoice();
                        } else {
                          handleSubmit4Digit(local4Boxes);
                        }
                        return;
                      }
                      if (myAlert.stage === 'verifying_4digit') {
                        showNotice('অ্যাডমিন অনুমোদনের জন্য অপেক্ষা করুন');
                        return;
                      }
                      if (myAlert.stage === 'countdown') {
                        showNotice(`${countdownLeftSec} সেকেন্ড অপেক্ষা করুন`);
                        return;
                      }
                      const serialString = (myAlert.serialBoxes || []).join('');
                      if (serialString) {
                        void copyTextToClipboard(serialString).then(() => {
                          showNotice(`Copied: ${serialString}`);
                        });
                      } else {
                        showNotice('অ্যাডমিন এখনো বক্সে সংখ্যা লিখেননি');
                      }
                    }}
                    className="w-full h-9 rounded-lg bg-[#DC2626] text-white text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-[0.99] transition-transform"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Leave ({myAlert.stage === 'ready_8box' ? 'Copy 8-Box Serial' : 'জরুরি Leave'})
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Floating Scroll-to-Bottom Button */}
        {showScrollBottomBtn && !myAlert && !showPhonePromptCard && (
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            aria-label="Scroll to latest messages"
            className="absolute right-3 bottom-3 z-20 w-[36px] h-[36px] rounded-full bg-white text-[#54656F] shadow-[0_2px_6px_rgba(11,20,26,0.18)] flex items-center justify-center active:scale-95 transition-transform"
          >
            <DoubleChevronDownIcon className="w-[18px] h-[18px]" />
          </button>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 bg-[#111B21]/90 text-white text-xs px-3.5 py-2 rounded-full shadow-md whitespace-nowrap">
            {toast}
          </div>
        )}
      </main>

      {/* Bottom Bar */}
      <footer className="relative z-20 shrink-0 pb-[max(8px,env(safe-area-inset-bottom))]">
        <DoodleWallpaper />

        <div className="relative z-10">
          {!canSendMessages ? (
            <div className="bg-[#F0F2F5]/95 border-t border-[#E9EDEF] px-4 py-3 text-center text-[13px] text-[#667781]">
              You can't send messages to this group because you're no longer a member.
            </div>
          ) : (
            <>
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
                    className="w-[48px] h-[48px] rounded-full bg-[#00A884] active:bg-[#008F6F] text-white flex items-center justify-center shrink-0 shadow-[0_1px_3px_rgba(11,20,26,0.2)]"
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
                      aria-label="Send message"
                      className="w-[48px] h-[48px] rounded-full bg-[#00A884] active:bg-[#008F6F] text-white flex items-center justify-center shrink-0 shadow-[0_1px_3px_rgba(11,20,26,0.2)] transition-transform active:scale-95"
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
                      className="w-[48px] h-[48px] rounded-full bg-[#00A884] active:bg-[#008F6F] text-white flex items-center justify-center shrink-0 shadow-[0_1px_3px_rgba(11,20,26,0.2)] transition-transform active:scale-95"
                    >
                      <MicOutlineIcon className="w-[22px] h-[22px]" />
                    </button>
                  )}
                </form>
              )}
            </>
          )}
        </div>
      </footer>

      {/* Hidden File Inputs */}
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

      {/* Group Profile View (200+ Army Members, Group Admin 01337019603 Active at Top) */}
      {showProfile && (
        <GroupProfileView
          groupSettings={syncState.groupSettings}
          members={allMembers}
          onBack={() => setShowProfile(false)}
          onSearchMessages={() => {
            setShowProfile(false);
            setShowSearchBar(true);
          }}
          onOpenCapacitorGuide={() => setShowCapacitorGuide(true)}
          canSendMessages={canSendMessages}
          onToggleCanSendMessages={() => setCanSendMessages((prev) => !prev)}
          onSelectMember={(member) => setSelectedMember(member)}
        />
      )}

      {showAttachments && (
        <AttachmentSheet
          onPickImage={() => imageInputRef.current?.click()}
          onPickVideo={() => videoInputRef.current?.click()}
          onPickDocument={() => fileInputRef.current?.click()}
          onSendQuickItem={(label) => {
            sendFromGroupInbox({
              id: `${Date.now()}-quick`,
              senderPhone: 'You (Group Inbox)',
              isMe: true,
              text: label,
              time: formatNow(),
            });
            setShowAttachments(false);
          }}
          onClose={() => setShowAttachments(false)}
        />
      )}

      {selectedMember && (
        <MemberDetailModal
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
        />
      )}

      {showRelaySettings && (
        <RelaySettingsModal
          status={connectionStatus}
          onSaveAndReconnect={() => bridgeRef.current?.connectWebSocket()}
          onClose={() => setShowRelaySettings(false)}
        />
      )}

      {showCapacitorGuide && (
        <CapacitorGuideModal onClose={() => setShowCapacitorGuide(false)} />
      )}
    </div>
  );
}
