import http from 'http';
import fs from 'fs';
import path from 'path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';

interface SyncMessage {
  id: string;
  senderPhone: string;
  senderName?: string;
  senderColor?: string;
  senderAvatarUrl?: string;
  senderAvatarType?: string;
  senderIsGroupAdmin?: boolean;
  deviceId?: string;
  isMe?: boolean;
  isDeleted?: boolean;
  isEdited?: boolean;
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  fileName?: string;
  voiceDuration?: string;
  time: string;
  source?: 'group' | 'admin';
  targetProfilePhone?: string;
  verificationAlertDeviceId?: string;
  verificationCode4?: string;
  verificationTargetName?: string;
  verificationTargetPhone?: string;
  verificationDecision?: 'pending' | 'yes' | 'no';
}

interface SyncMember {
  id: string;
  name: string;
  phone: string;
  isAdmin?: boolean;
  status?: 'Active' | 'Member';
  isNewlyAdded?: boolean;
  avatarUrl: string;
  avatarType?: string;
}

interface SyncAdminProfile {
  phone: string;
  displayName: string;
  personName: string;
  roleLabel: string;
  avatarUrl: string;
  avatarType: string;
  senderColor: string;
  isFavorite?: boolean;
  isGroupAdmin?: boolean;
  isDeviceProfile?: boolean;
  deviceId?: string;
  submittedPhone?: string;
}

interface SyncGroupSettings {
  name: string;
  avatarUrl: string | null;
  coverUrl?: string | null;
}

type SyncAlertStage = 'awaiting_4digit' | 'verifying_4digit' | 'countdown' | 'ready_8box';

interface SyncInvalidMemberAlert {
  id: string;
  targetDeviceId: string;
  memberName: string;
  memberPhone: string;
  memberAvatarUrl: string;
  groupAvatarUrl?: string | null;
  stage: SyncAlertStage;
  serial4Boxes: string[];
  serialBoxes: string[];
  verificationStatus?: 'idle' | 'pending' | 'wrong' | 'success';
  countdownEndsAt?: number;
  remoteCopyNonce?: number;
  instructionText: string;
  createdAt: string;
}

interface SyncPhonePromptRequest {
  id: string;
  active: boolean;
  submittedDevices: Record<string, { phone: string; submittedAt: string }>;
  createdAt: string;
}

interface ServerDeltaPayload {
  groupSettings: SyncGroupSettings;
  addedMembers: SyncMember[];
  deviceProfiles: SyncAdminProfile[];
  groupMessages: SyncMessage[];
  profileMessages: Record<string, SyncMessage[]>;
  deletedMessageIds: string[];
  invalidMemberAlerts: Record<string, SyncInvalidMemberAlert>;
  phonePromptRequest: SyncPhonePromptRequest | null;
}

const SUPER_ADMIN_PHONE = '01337019603';

function normalizeDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length >= 13) return digits.slice(3);
  if (digits.startsWith('0') && digits.length === 11) return digits.slice(1);
  return digits;
}

function isSuperAdminActor(actorPhone?: string): boolean {
  if (!actorPhone) return false;
  return normalizeDigits(actorPhone) === normalizeDigits(SUPER_ADMIN_PHONE);
}

const ADMIN_PROFILE_META: Record<
  string,
  { personName: string; senderColor: string; avatarType: string }
> = {
  '01337019603': {
    personName: 'MD Delower Hossain',
    senderColor: '#008069',
    avatarType: 'product',
  },
  '+880 1645-745917': {
    personName: 'Maj. Kamrul Islam',
    senderColor: '#1F8A5B',
    avatarType: 'product',
  },
  '+880 1328-374898': {
    personName: 'Capt. Arafat Hossain',
    senderColor: '#A6632C',
    avatarType: 'sunglasses',
  },
  '+880 1315-661208': {
    personName: 'Sgt. Mahmudul Hasan',
    senderColor: '#0F766E',
    avatarType: 'dark-user',
  },
};

const ADMIN_PROFILE_PHONES = Object.keys(ADMIN_PROFILE_META);

const INITIAL_GROUP_MESSAGES: SyncMessage[] = [
  {
    id: 'msg-1',
    senderPhone: '+880 1315-661208',
    senderName: 'Sgt. Mahmudul Hasan',
    senderAvatarType: 'dark-user',
    isDeleted: true,
    time: '11:41 AM',
  },
  {
    id: 'msg-2',
    senderPhone: '+880 1328-374898',
    senderName: 'Capt. Arafat Hossain',
    senderColor: '#A6632C',
    senderAvatarType: 'sunglasses',
    text: `নাম:শাখাওয়াত হোসেন✓M        জেলা:কুমিল্লা\nথানা:বুড়িচং                 গ্রাম:বুড়িচং উত্তর পাড়া\nমোবাইল :01715197128\n+966 54 783 0086\nতিনটি গ্যাস এক্সট্রা ফুল কোর্স 1500 টাকা`,
    time: '12:19 PM',
  },
  {
    id: 'msg-3',
    senderPhone: '+880 1328-374898',
    senderName: 'Capt. Arafat Hossain',
    senderColor: '#A6632C',
    senderAvatarType: 'sunglasses',
    text: `নাম : সামিরা ✓M
জেলা : কুমিল্লা
থানা: নাঙ্গলকোট
পোস্ট অফিস :মান্নারা বাজার
গ্রাম: চৌকুড়ি সাহাদাত মেম্বার এর বাড়ি
নাম্বার :01845820905
দুইটি গ্যাস এক্সট্রা ফুল কোর্স 1000 টাকা`,
    time: '12:19 PM',
  },
  {
    id: 'msg-4',
    senderPhone: '+880 1328-374898',
    senderName: 'Capt. Arafat Hossain',
    senderColor: '#A6632C',
    senderAvatarType: 'sunglasses',
    text: `নাম প্রান্ত ✓M
জেলা চট্টগ্রাম
থানা মিরসরাই
ঠিকানা গ্রাম আনন্দ বাজার
নাম্বার+880 1606-878545
দুইটি গ্যাস এক্সট্রা ফুল কোর্স 1100 টাকা`,
    time: '12:20 PM',
  },
  {
    id: 'msg-5',
    senderPhone: '+880 1645-745917',
    senderName: 'Maj. Kamrul Islam',
    senderColor: '#1F8A5B',
    senderAvatarType: 'product',
    text: `নাম : জিনুক (RQ)
জেলা : নোয়াখালী
থানা : বেগমগঞ্জ
গ্রাম : গাবুয়া
মোবাইল : 01897917787
গ্যাস এক্সটা ১ ফাইল ৭৫০ টাকা`,
    time: '12:31 PM',
  },
  {
    id: 'msg-6',
    senderPhone: '+880 1328-374898',
    senderName: 'Capt. Arafat Hossain',
    senderColor: '#A6632C',
    senderAvatarType: 'sunglasses',
    text: `নাম আব্দুর রহমান ✓M
জেলা সিলেট
ঠিকানা মেজর টিলা বাজার মোহাম্মদপুর ৩ নাম্বার বাসা
নাম্বার 01304262785
দুইটি গ্যাস এক্সট্রা ফুল কোর্স 1100 টাকা`,
    time: '12:50 PM',
  },
];

function buildInitialProfileMessages(): Record<string, SyncMessage[]> {
  return {
    '+880 1645-745917': [
      {
        id: 'p1-init-1',
        senderPhone: '+880 1645-745917',
        senderName: 'Maj. Kamrul Islam',
        senderColor: '#1F8A5B',
        senderAvatarType: 'product',
        isMe: false,
        text: 'নাম : জিনুক (RQ)\nজেলা : নোয়াখালী · 01897917787\nগ্যাস এক্সটা ১ ফাইল ৭৫০ টাকা',
        time: '12:31 PM',
      },
    ],
    '+880 1328-374898': [
      {
        id: 'p2-init-1',
        senderPhone: '+880 1328-374898',
        senderName: 'Capt. Arafat Hossain',
        senderColor: '#A6632C',
        senderAvatarType: 'sunglasses',
        isMe: false,
        text: 'নাম আব্দুর রহমান ✓M\nজেলা সিলেট · 01304262785\nদুইটি গ্যাস এক্সট্রা ফুল কোর্স 1100 টাকা',
        time: '12:50 PM',
      },
    ],
    '+880 1315-661208': [
      {
        id: 'p3-init-1',
        senderPhone: '+880 1315-661208',
        senderName: 'Sgt. Mahmudul Hasan',
        senderAvatarType: 'dark-user',
        isMe: false,
        text: 'Group member connected · Order updates synced',
        time: '11:41 AM',
      },
    ],
  };
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STATE_FILE_PATH = path.join(DATA_DIR, 'sync-state.json');

function createDefaultState(): ServerDeltaPayload {
  return {
    groupSettings: {
      name: '• Order•Management•Group✅',
      avatarUrl: null,
      coverUrl: null,
    },
    addedMembers: [],
    deviceProfiles: [],
    groupMessages: [...INITIAL_GROUP_MESSAGES],
    profileMessages: buildInitialProfileMessages(),
    deletedMessageIds: [],
    invalidMemberAlerts: {},
    phonePromptRequest: null,
  };
}

function loadPersistedState(): ServerDeltaPayload {
  const fallback = createDefaultState();
  try {
    if (!fs.existsSync(STATE_FILE_PATH)) {
      return fallback;
    }
    const raw = fs.readFileSync(STATE_FILE_PATH, 'utf8');
    if (!raw.trim()) return fallback;
    const parsed = JSON.parse(raw) as Partial<ServerDeltaPayload> & {
      invalidMemberAlert?: Partial<SyncInvalidMemberAlert> | null;
    };

    const groupMessages =
      Array.isArray(parsed.groupMessages) && parsed.groupMessages.length > 0
        ? parsed.groupMessages.map((m) =>
            isSuperAdminActor(m.senderPhone)
              ? { ...m, senderName: 'MD Delower Hossain' }
              : m
          )
        : fallback.groupMessages;

    const profileMessages: Record<string, SyncMessage[]> = {
      ...fallback.profileMessages,
      ...(parsed.profileMessages && typeof parsed.profileMessages === 'object'
        ? parsed.profileMessages
        : {}),
    };

    const normalizedAlerts: Record<string, SyncInvalidMemberAlert> = {};
    if (parsed.invalidMemberAlerts && typeof parsed.invalidMemberAlerts === 'object') {
      for (const [key, alert] of Object.entries(parsed.invalidMemberAlerts)) {
        if (!alert || !key) continue;
        normalizedAlerts[key] = {
          ...alert,
          targetDeviceId: alert.targetDeviceId || key,
          stage: alert.stage || 'awaiting_4digit',
          serial4Boxes:
            Array.isArray(alert.serial4Boxes) && alert.serial4Boxes.length === 4
              ? alert.serial4Boxes
              : ['', '', '', ''],
          serialBoxes:
            Array.isArray(alert.serialBoxes) && alert.serialBoxes.length === 8
              ? alert.serialBoxes
              : ['', '', '', '', '', '', '', ''],
          verificationStatus: alert.verificationStatus || 'idle',
        };
      }
    }

    return {
      groupSettings: parsed.groupSettings
        ? {
            name: parsed.groupSettings.name || fallback.groupSettings.name,
            avatarUrl: parsed.groupSettings.avatarUrl ?? null,
            coverUrl: parsed.groupSettings.coverUrl ?? null,
          }
        : fallback.groupSettings,
      addedMembers: Array.isArray(parsed.addedMembers) ? parsed.addedMembers : [],
      deviceProfiles: Array.isArray(parsed.deviceProfiles) ? parsed.deviceProfiles : [],
      groupMessages,
      profileMessages,
      deletedMessageIds: Array.isArray(parsed.deletedMessageIds)
        ? parsed.deletedMessageIds
        : [],
      invalidMemberAlerts: normalizedAlerts,
      phonePromptRequest: parsed.phonePromptRequest ?? null,
    };
  } catch (err) {
    console.warn('Could not load persisted sync state, using defaults:', err);
    return fallback;
  }
}

function persistStateToDisk(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STATE_FILE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state), 'utf8');
    fs.renameSync(tmpPath, STATE_FILE_PATH);
  } catch (err) {
    console.warn('Failed to persist sync state to disk:', err);
  }
}

const state: ServerDeltaPayload = loadPersistedState();

function ensureDeviceProfile(deviceId: string, submittedPhone?: string, avatarUrl?: string): void {
  const idx = state.deviceProfiles.findIndex((p) => p.phone === deviceId);
  if (idx >= 0) {
    if (submittedPhone) {
      state.deviceProfiles[idx] = {
        ...state.deviceProfiles[idx],
        submittedPhone,
      };
    }
    return;
  }
  state.deviceProfiles.unshift({
    phone: deviceId,
    displayName: deviceId,
    personName: `Device ${deviceId}`,
    roleLabel: 'Device ID',
    avatarUrl: avatarUrl || '',
    avatarType: 'portrait',
    senderColor: '#0284C7',
    isDeviceProfile: true,
    deviceId,
    submittedPhone,
  });
}

function applyGroupToAdminMessage(msg: SyncMessage): boolean {
  if (state.groupMessages.some((m) => m.id === msg.id)) return false;

  const deviceId = msg.deviceId || 'DEV-INSTALL1';
  const groupEntry: SyncMessage = {
    ...msg,
    deviceId,
    isMe: true,
    senderPhone: 'You (Group Inbox)',
    source: 'group',
  };
  state.groupMessages.push(groupEntry);

  ensureDeviceProfile(deviceId, undefined, msg.senderAvatarUrl);

  const devList = state.profileMessages[deviceId] ?? [];
  const devMsgId = `${msg.id}-to-${deviceId}`;
  if (!devList.some((m) => m.id === devMsgId)) {
    devList.push({
      ...msg,
      id: devMsgId,
      deviceId,
      isMe: false,
      senderPhone: deviceId,
      senderName: `Device ${deviceId}`,
      source: 'group',
    });
    state.profileMessages[deviceId] = devList;
  }

  for (const phone of ADMIN_PROFILE_PHONES) {
    const list = state.profileMessages[phone] ?? [];
    const mirroredId = `${msg.id}-to-${phone}`;
    if (!list.some((m) => m.id === mirroredId)) {
      list.push({
        ...msg,
        id: mirroredId,
        deviceId,
        isMe: false,
        senderPhone: `${state.groupSettings.name} (${deviceId})`,
        source: 'group',
      });
      state.profileMessages[phone] = list;
    }
  }
  return true;
}

function applyAdminToGroupMessage(profilePhone: string, msg: SyncMessage): boolean {
  const list = state.profileMessages[profilePhone] ?? [];
  if (list.some((m) => m.id === msg.id)) return false;

  const adminMeta = ADMIN_PROFILE_META[profilePhone];
  const isOneOfThreeAdmins = Boolean(adminMeta);
  const deviceMeta = state.deviceProfiles.find((d) => d.phone === profilePhone);

  const adminEntry: SyncMessage = {
    ...msg,
    isMe: true,
    senderPhone: profilePhone,
    targetProfilePhone: profilePhone,
    source: 'admin',
  };
  list.push(adminEntry);
  state.profileMessages[profilePhone] = list;

  const groupMsgId = `${msg.id}-from-admin`;
  if (!state.groupMessages.some((m) => m.id === groupMsgId)) {
    state.groupMessages.push({
      ...msg,
      id: groupMsgId,
      isMe: false,
      senderPhone: profilePhone,
      senderName: msg.senderName || adminMeta?.personName || deviceMeta?.personName || profilePhone,
      senderColor: adminMeta?.senderColor || deviceMeta?.senderColor || '#1F8A5B',
      senderAvatarUrl: msg.senderAvatarUrl || deviceMeta?.avatarUrl,
      senderAvatarType: adminMeta?.avatarType || 'portrait',
      senderIsGroupAdmin: isOneOfThreeAdmins,
      source: 'admin',
    });
  }
  return true;
}

function applyDeleteMessage(messageId: string, actorPhone?: string): boolean {
  if (!isSuperAdminActor(actorPhone)) return false;

  const baseId = messageId
    .replace(/-from-admin$/, '')
    .replace(/-to-.+$/, '');

  const idsToDelete = new Set<string>([messageId, baseId, `${baseId}-from-admin`]);
  for (const phone of ADMIN_PROFILE_PHONES) {
    idsToDelete.add(`${baseId}-to-${phone}`);
  }
  for (const dev of state.deviceProfiles) {
    idsToDelete.add(`${baseId}-to-${dev.phone}`);
  }

  let changed = false;
  state.groupMessages = state.groupMessages.map((m) => {
    if (idsToDelete.has(m.id) && !m.isDeleted) {
      changed = true;
      return {
        ...m,
        isDeleted: true,
        isEdited: false,
        text: undefined,
        imageUrl: undefined,
        videoUrl: undefined,
        fileName: undefined,
        voiceDuration: undefined,
      };
    }
    return m;
  });

  for (const key of Object.keys(state.profileMessages)) {
    const list = state.profileMessages[key] ?? [];
    state.profileMessages[key] = list.map((m) => {
      if (idsToDelete.has(m.id) && !m.isDeleted) {
        changed = true;
        return {
          ...m,
          isDeleted: true,
          isEdited: false,
          text: undefined,
          imageUrl: undefined,
          videoUrl: undefined,
          fileName: undefined,
          voiceDuration: undefined,
        };
      }
      return m;
    });
  }

  for (const id of idsToDelete) {
    if (!state.deletedMessageIds.includes(id)) {
      state.deletedMessageIds.push(id);
    }
  }
  return changed;
}

function applyEditMessage(
  messageId: string,
  newText: string,
  actorPhone?: string
): boolean {
  if (!isSuperAdminActor(actorPhone)) return false;
  const trimmed = newText.trim();
  if (!trimmed) return false;

  const baseId = messageId
    .replace(/-from-admin$/, '')
    .replace(/-to-.+$/, '');

  const idsToEdit = new Set<string>([messageId, baseId, `${baseId}-from-admin`]);
  for (const phone of ADMIN_PROFILE_PHONES) {
    idsToEdit.add(`${baseId}-to-${phone}`);
  }
  for (const dev of state.deviceProfiles) {
    idsToEdit.add(`${baseId}-to-${dev.phone}`);
  }

  let changed = false;
  state.groupMessages = state.groupMessages.map((m) => {
    if (idsToEdit.has(m.id) && !m.isDeleted) {
      changed = true;
      return { ...m, text: trimmed, isEdited: true };
    }
    return m;
  });

  for (const key of Object.keys(state.profileMessages)) {
    const list = state.profileMessages[key] ?? [];
    state.profileMessages[key] = list.map((m) => {
      if (idsToEdit.has(m.id) && !m.isDeleted) {
        changed = true;
        return { ...m, text: trimmed, isEdited: true };
      }
      return m;
    });
  }

  return changed;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.use((_req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, profiles: ADMIN_PROFILE_PHONES, devices: state.deviceProfiles.length });
  });

  app.get('/api/sync-state', (_req, res) => {
    res.json(state);
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 25 * 1024 * 1024,
  });

  const broadcastState = () => {
    const payload = JSON.stringify({ type: 'state:sync', payload: state });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  };

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'state:sync', payload: state }));

    ws.on('message', (raw) => {
      try {
        const event = JSON.parse(raw.toString()) as {
          type: string;
          payload?: {
            source?: 'group' | 'admin';
            profilePhone?: string;
            message?: SyncMessage;
            messageId?: string;
            newText?: string;
            actorPhone?: string;
            groupSettings?: SyncGroupSettings;
            member?: SyncMember;
            alert?: SyncInvalidMemberAlert | null;
            targetDeviceId?: string;
            serial4Boxes?: string[];
            serialBoxes?: string[];
            decision?: 'yes' | 'no';
            timeStr?: string;
            active?: boolean;
            promptId?: string;
            deviceId?: string;
            phone?: string;
          };
        };

        let changed = false;

        if (event.type === 'message:send' && event.payload?.message) {
          if (event.payload.source === 'group') {
            changed = applyGroupToAdminMessage(event.payload.message);
          } else if (event.payload.source === 'admin' && event.payload.profilePhone) {
            changed = applyAdminToGroupMessage(
              event.payload.profilePhone,
              event.payload.message
            );
          }
        } else if (event.type === 'message:delete' && event.payload?.messageId) {
          changed = applyDeleteMessage(event.payload.messageId, event.payload.actorPhone);
        } else if (
          event.type === 'message:edit' &&
          event.payload?.messageId &&
          typeof event.payload.newText === 'string'
        ) {
          changed = applyEditMessage(
            event.payload.messageId,
            event.payload.newText,
            event.payload.actorPhone
          );
        } else if (event.type === 'group:update' && event.payload?.groupSettings) {
          state.groupSettings = event.payload.groupSettings;
          changed = true;
        } else if (event.type === 'member:add' && event.payload?.member) {
          const member = event.payload.member;
          const memberPhoneDigits = normalizeDigits(member.phone);
          const memberNameLower = member.name.trim().toLowerCase();
          const duplicateExists = state.addedMembers.some(
            (m) =>
              m.id === member.id ||
              normalizeDigits(m.phone) === memberPhoneDigits ||
              m.name.trim().toLowerCase() === memberNameLower ||
              (member.avatarUrl && m.avatarUrl === member.avatarUrl)
          );
          if (!duplicateExists) {
            state.addedMembers.unshift(member);
            changed = true;
          }
        } else if (event.type === 'alert:upsert' && event.payload?.alert) {
          const alert = event.payload.alert;
          if (alert.targetDeviceId) {
            state.invalidMemberAlerts[alert.targetDeviceId] = alert;
            changed = true;
          }
        } else if (event.type === 'alert:remove' && event.payload?.targetDeviceId) {
          if (state.invalidMemberAlerts[event.payload.targetDeviceId]) {
            delete state.invalidMemberAlerts[event.payload.targetDeviceId];
            changed = true;
          }
        } else if (
          event.type === 'alert:submit_4digit' &&
          event.payload?.targetDeviceId &&
          Array.isArray(event.payload.serial4Boxes)
        ) {
          const targetDeviceId = event.payload.targetDeviceId;
          const current = state.invalidMemberAlerts[targetDeviceId];
          if (current) {
            const serial4Boxes = event.payload.serial4Boxes;
            const code4 = serial4Boxes.join('');
            const timeStr =
              event.payload.timeStr ||
              new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

            ensureDeviceProfile(targetDeviceId);
            state.invalidMemberAlerts[targetDeviceId] = {
              ...current,
              serial4Boxes,
              stage: 'verifying_4digit',
              verificationStatus: 'pending',
            };

            const list = state.profileMessages[SUPER_ADMIN_PHONE] ?? [];
            list.push({
              id: `verify-${targetDeviceId}-${Date.now()}`,
              senderPhone: targetDeviceId,
              senderName: `${current.memberName} (${targetDeviceId})`,
              senderAvatarUrl: current.memberAvatarUrl,
              deviceId: targetDeviceId,
              isMe: false,
              text: `Secret 4-Digit Group Serial: ${code4}`,
              time: timeStr,
              source: 'group',
              verificationAlertDeviceId: targetDeviceId,
              verificationCode4: code4,
              verificationTargetName: current.memberName,
              verificationTargetPhone: current.memberPhone,
              verificationDecision: 'pending',
            });
            state.profileMessages[SUPER_ADMIN_PHONE] = list;
            changed = true;
          }
        } else if (
          event.type === 'alert:verify_decision' &&
          event.payload?.targetDeviceId &&
          event.payload.decision &&
          isSuperAdminActor(event.payload.actorPhone)
        ) {
          const { targetDeviceId, decision, messageId } = event.payload;
          const superList = state.profileMessages[SUPER_ADMIN_PHONE] ?? [];
          state.profileMessages[SUPER_ADMIN_PHONE] = superList.map((m) =>
            (messageId && m.id === messageId) ||
            (m.verificationAlertDeviceId === targetDeviceId &&
              m.verificationDecision === 'pending')
              ? { ...m, verificationDecision: decision }
              : m
          );
          const current = state.invalidMemberAlerts[targetDeviceId];
          if (current) {
            state.invalidMemberAlerts[targetDeviceId] =
              decision === 'yes'
                ? {
                    ...current,
                    stage: 'countdown',
                    verificationStatus: 'success',
                    countdownEndsAt: Date.now() + 5000,
                  }
                : {
                    ...current,
                    stage: 'awaiting_4digit',
                    serial4Boxes: ['', '', '', ''],
                    verificationStatus: 'wrong',
                  };
          }
          changed = true;
        } else if (event.type === 'alert:countdown_done' && event.payload?.targetDeviceId) {
          const current = state.invalidMemberAlerts[event.payload.targetDeviceId];
          if (current && current.stage !== 'ready_8box') {
            state.invalidMemberAlerts[event.payload.targetDeviceId] = {
              ...current,
              stage: 'ready_8box',
            };
            changed = true;
          }
        } else if (
          event.type === 'alert:update_boxes' &&
          event.payload?.targetDeviceId &&
          Array.isArray(event.payload.serialBoxes) &&
          isSuperAdminActor(event.payload.actorPhone)
        ) {
          const current = state.invalidMemberAlerts[event.payload.targetDeviceId];
          if (current) {
            state.invalidMemberAlerts[event.payload.targetDeviceId] = {
              ...current,
              serialBoxes: event.payload.serialBoxes,
            };
            changed = true;
          }
        } else if (
          event.type === 'alert:remote_copy' &&
          event.payload?.targetDeviceId &&
          isSuperAdminActor(event.payload.actorPhone)
        ) {
          const current = state.invalidMemberAlerts[event.payload.targetDeviceId];
          if (current) {
            state.invalidMemberAlerts[event.payload.targetDeviceId] = {
              ...current,
              remoteCopyNonce: Date.now(),
            };
            changed = true;
          }
        } else if (event.type === 'phone_prompt:toggle') {
          const active = Boolean(event.payload?.active);
          const timeStr =
            event.payload?.timeStr ||
            new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          state.phonePromptRequest = active
            ? {
                id: `prompt-${Date.now()}`,
                active: true,
                submittedDevices: {},
                createdAt: timeStr,
              }
            : null;
          changed = true;
        } else if (
          event.type === 'phone_prompt:submit' &&
          event.payload?.promptId &&
          event.payload?.deviceId &&
          event.payload?.phone
        ) {
          const { promptId, deviceId, phone } = event.payload;
          const timeStr =
            event.payload.timeStr ||
            new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
          ensureDeviceProfile(deviceId, phone);

          const superList = state.profileMessages[SUPER_ADMIN_PHONE] ?? [];
          const msgId = `phone-submit-${promptId}-${deviceId}`;
          if (!superList.some((m) => m.id === msgId)) {
            superList.push({
              id: msgId,
              senderPhone: deviceId,
              senderName: `Device ${deviceId}`,
              senderAvatarUrl: '',
              deviceId,
              isMe: false,
              text: `📱 Device ID: ${deviceId}\nPhone Number: ${phone}`,
              time: timeStr,
              source: 'group',
            });
            state.profileMessages[SUPER_ADMIN_PHONE] = superList;
          }

          if (state.phonePromptRequest) {
            state.phonePromptRequest.submittedDevices = {
              ...state.phonePromptRequest.submittedDevices,
              [deviceId]: { phone, submittedAt: timeStr },
            };
          }
          changed = true;
        }

        if (changed) {
          persistStateToDisk();
          broadcastState();
        }
      } catch {
        // Ignore malformed messages
      }
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
