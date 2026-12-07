import {
  ADMIN_PROFILES,
  AdminProfile,
  DEFAULT_GROUP_SETTINGS,
  GroupChatMessage,
  GroupMember,
  GroupSettings,
  INITIAL_GROUP_MESSAGES,
  INITIAL_GROUP_MEMBERS,
  INITIAL_PROFILE_MESSAGES,
  InvalidMemberAlert,
  PhonePromptRequest,
  SUPER_ADMIN_PHONE,
  createUniqueDeviceAvatarSvg,
  getOrCreateDeviceId,
  isSuperAdminPhone,
  normalizePhoneDigits,
} from '../data/groupData';

export interface SyncState {
  groupSettings: GroupSettings;
  addedMembers: GroupMember[];
  deviceProfiles: AdminProfile[];
  groupMessages: GroupChatMessage[];
  profileMessages: Record<string, GroupChatMessage[]>;
  deletedMessageIds?: string[];
  invalidMemberAlerts: Record<string, InvalidMemberAlert>;
  phonePromptRequest: PhonePromptRequest | null;
}

const STORAGE_STATE_KEY = 'order_mgmt_realtime_state_v3';
const CHANNEL_NAME = 'order_mgmt_realtime_channel_v3';
const WS_URL_STORAGE_KEY = 'order_mgmt_ws_url_v1';
const OUTBOX_STORAGE_KEY = 'order_mgmt_outbox_v1';
const IDB_NAME = 'order_mgmt_durable_db';
const IDB_STORE = 'sync_state_store';
const IDB_KEY = 'latest_state';

interface OutboxEvent {
  type: string;
  payload?: unknown;
}

function openSyncDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadIndexedDbSyncState(): Promise<SyncState | null> {
  const db = await openSyncDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const getReq = store.get(IDB_KEY);
      getReq.onsuccess = () => {
        const val = getReq.result as Partial<SyncState> | undefined;
        if (val && Array.isArray(val.groupMessages) && val.profileMessages) {
          resolve(normalizeLoadedState(val));
        } else {
          resolve(null);
        }
      };
      getReq.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveIndexedDbSyncState(state: SyncState): Promise<void> {
  const db = await openSyncDb();
  if (!db) return;
  try {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(state, IDB_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getSavedWsUrl(): string {
  try {
    const saved = localStorage.getItem(WS_URL_STORAGE_KEY);
    if (saved) return saved;
  } catch {
    // ignore
  }
  const envUrl = import.meta.env.VITE_WS_URL as string | undefined;
  if (envUrl) return envUrl;

  if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
    const isGitHubPages = window.location.hostname.endsWith('github.io');
    if (!isGitHubPages) {
      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${wsProto}//${window.location.host}/ws`;
    }
  }
  return '';
}

function getHttpSyncUrl(): string {
  const wsUrl = getSavedWsUrl();
  if (wsUrl) {
    return wsUrl
      .replace(/^wss:/i, 'https:')
      .replace(/^ws:/i, 'http:')
      .replace(/\/ws\/?$/i, '/api/sync-state');
  }
  if (
    typeof window !== 'undefined' &&
    window.location.protocol.startsWith('http') &&
    !window.location.hostname.endsWith('github.io')
  ) {
    return `${window.location.origin}/api/sync-state`;
  }
  return '';
}

export function saveWsUrl(url: string): void {
  try {
    if (url.trim()) {
      localStorage.setItem(WS_URL_STORAGE_KEY, url.trim());
    } else {
      localStorage.removeItem(WS_URL_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function getAllMembers(addedMembers: GroupMember[]): GroupMember[] {
  const seenIds = new Set<string>();
  const seenPhones = new Set<string>();
  const seenNames = new Set<string>();
  const seenAvatars = new Set<string>();

  const adminTop = INITIAL_GROUP_MEMBERS[0];
  seenIds.add(adminTop.id);
  seenPhones.add(normalizePhoneDigits(adminTop.phone));
  seenNames.add(adminTop.name.trim().toLowerCase());
  seenAvatars.add(adminTop.avatarUrl);

  const uniqueAdded: GroupMember[] = [];
  for (const m of addedMembers || []) {
    const digits = normalizePhoneDigits(m.phone);
    const nameKey = m.name.trim().toLowerCase();
    if (
      seenIds.has(m.id) ||
      seenPhones.has(digits) ||
      seenNames.has(nameKey) ||
      seenAvatars.has(m.avatarUrl)
    ) {
      continue;
    }
    seenIds.add(m.id);
    seenPhones.add(digits);
    seenNames.add(nameKey);
    seenAvatars.add(m.avatarUrl);
    uniqueAdded.push(m);
  }

  const rest: GroupMember[] = [];
  for (const m of INITIAL_GROUP_MEMBERS.slice(1)) {
    const digits = normalizePhoneDigits(m.phone);
    const nameKey = m.name.trim().toLowerCase();
    if (seenPhones.has(digits) || seenNames.has(nameKey)) {
      continue;
    }
    seenPhones.add(digits);
    seenNames.add(nameKey);
    seenAvatars.add(m.avatarUrl);
    rest.push(m);
  }

  return [adminTop, ...uniqueAdded, ...rest];
}

function hydrateDeviceProfileAvatars(profiles: AdminProfile[]): AdminProfile[] {
  const seen = new Set<string>();
  return profiles
    .filter((p) => {
      if (seen.has(p.phone)) return false;
      seen.add(p.phone);
      return true;
    })
    .map((p) => ({
      ...p,
      avatarUrl: p.avatarUrl || createUniqueDeviceAvatarSvg(p.deviceId || p.phone),
    }));
}

function hydrateSuperAdminNames(messages: GroupChatMessage[]): GroupChatMessage[] {
  return messages.map((m) =>
    isSuperAdminPhone(m.senderPhone)
      ? { ...m, senderName: 'MD Delower Hossain' }
      : m
  );
}

function normalizeAlertRecord(
  alerts?: Record<string, InvalidMemberAlert>
): Record<string, InvalidMemberAlert> {
  if (!alerts || typeof alerts !== 'object') return {};
  const normalized: Record<string, InvalidMemberAlert> = {};
  for (const [key, alert] of Object.entries(alerts)) {
    if (!alert || !key) continue;
    normalized[key] = {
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
  return normalized;
}

function normalizeLoadedState(parsed: Partial<SyncState>): SyncState {
  const hydratedProfiles: Record<string, GroupChatMessage[]> = {
    ...INITIAL_PROFILE_MESSAGES,
    ...(parsed.profileMessages ?? {}),
  };
  for (const key of Object.keys(hydratedProfiles)) {
    hydratedProfiles[key] = hydrateSuperAdminNames(hydratedProfiles[key] ?? []);
  }

  return {
    groupSettings: parsed.groupSettings
      ? {
          name: parsed.groupSettings.name || DEFAULT_GROUP_SETTINGS.name,
          avatarUrl: parsed.groupSettings.avatarUrl ?? null,
          coverUrl: parsed.groupSettings.coverUrl ?? null,
        }
      : DEFAULT_GROUP_SETTINGS,
    addedMembers: Array.isArray(parsed.addedMembers) ? parsed.addedMembers : [],
    deviceProfiles: Array.isArray(parsed.deviceProfiles)
      ? hydrateDeviceProfileAvatars(parsed.deviceProfiles)
      : [],
    groupMessages:
      Array.isArray(parsed.groupMessages) && parsed.groupMessages.length > 0
        ? hydrateSuperAdminNames(parsed.groupMessages)
        : INITIAL_GROUP_MESSAGES,
    profileMessages: hydratedProfiles,
    deletedMessageIds: Array.isArray(parsed.deletedMessageIds)
      ? parsed.deletedMessageIds
      : [],
    invalidMemberAlerts: normalizeAlertRecord(parsed.invalidMemberAlerts),
    phonePromptRequest: parsed.phonePromptRequest ?? null,
  };
}

export function loadLocalSyncState(): SyncState {
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SyncState>;
      if (Array.isArray(parsed.groupMessages) && parsed.profileMessages) {
        return normalizeLoadedState(parsed);
      }
    }
  } catch {
    // ignore
  }
  return {
    groupSettings: DEFAULT_GROUP_SETTINGS,
    addedMembers: [],
    deviceProfiles: [],
    groupMessages: INITIAL_GROUP_MESSAGES,
    profileMessages: INITIAL_PROFILE_MESSAGES,
    deletedMessageIds: [],
    invalidMemberAlerts: {},
    phonePromptRequest: null,
  };
}

export function persistLocalSyncState(state: SyncState): void {
  void saveIndexedDbSyncState(state);
  try {
    localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state));
  } catch {
    // IndexedDB still keeps full state
  }
}

export function mergeSyncStates(serverState: SyncState, localState: SyncState): SyncState {
  const deletedSet = new Set<string>(serverState.deletedMessageIds ?? []);
  for (const id of localState.deletedMessageIds ?? []) {
    deletedSet.add(id);
  }

  const mergedGroupMap = new Map<string, GroupChatMessage>();
  for (const msg of localState.groupMessages) {
    mergedGroupMap.set(msg.id, msg);
  }
  for (const msg of serverState.groupMessages) {
    const existing = mergedGroupMap.get(msg.id);
    if (!existing) {
      mergedGroupMap.set(msg.id, msg);
    } else {
      mergedGroupMap.set(msg.id, msg.isDeleted || msg.isEdited ? msg : existing);
    }
  }

  const mergedGroupMessages = Array.from(mergedGroupMap.values()).map((m) =>
    deletedSet.has(m.id) && !m.isDeleted
      ? {
          ...m,
          isDeleted: true,
          isEdited: false,
          text: undefined,
          imageUrl: undefined,
          videoUrl: undefined,
          fileName: undefined,
          voiceDuration: undefined,
        }
      : m
  );

  const allProfileKeys = new Set<string>([
    ...Object.keys(localState.profileMessages),
    ...Object.keys(serverState.profileMessages),
  ]);
  const mergedProfiles: Record<string, GroupChatMessage[]> = {};
  for (const phone of allProfileKeys) {
    const map = new Map<string, GroupChatMessage>();
    for (const m of localState.profileMessages[phone] ?? []) {
      map.set(m.id, m);
    }
    for (const m of serverState.profileMessages[phone] ?? []) {
      const existing = map.get(m.id);
      if (!existing || m.isDeleted || m.isEdited || m.verificationDecision) {
        map.set(m.id, m);
      }
    }
    mergedProfiles[phone] = Array.from(map.values()).map((m) =>
      deletedSet.has(m.id) && !m.isDeleted
        ? {
            ...m,
            isDeleted: true,
            isEdited: false,
            text: undefined,
            imageUrl: undefined,
            videoUrl: undefined,
            fileName: undefined,
            voiceDuration: undefined,
          }
        : m
    );
  }

  const seenMemberKeys = new Set<string>();
  const mergedAddedMembers: GroupMember[] = [];
  for (const m of [...serverState.addedMembers, ...localState.addedMembers]) {
    const key = `${m.id}|${normalizePhoneDigits(m.phone)}`;
    if (!seenMemberKeys.has(key)) {
      seenMemberKeys.add(key);
      mergedAddedMembers.push(m);
    }
  }

  const devMap = new Map<string, AdminProfile>();
  for (const d of [...localState.deviceProfiles, ...serverState.deviceProfiles]) {
    const prev = devMap.get(d.phone);
    devMap.set(d.phone, {
      ...prev,
      ...d,
      submittedPhone: d.submittedPhone || prev?.submittedPhone,
    });
  }
  const mergedDevices = hydrateDeviceProfileAvatars(Array.from(devMap.values()));

  const mergedPrompt: PhonePromptRequest | null = serverState.phonePromptRequest
    ? {
        ...serverState.phonePromptRequest,
        submittedDevices: {
          ...(localState.phonePromptRequest?.id === serverState.phonePromptRequest.id
            ? localState.phonePromptRequest.submittedDevices
            : {}),
          ...serverState.phonePromptRequest.submittedDevices,
        },
      }
    : null;

  return {
    groupSettings: serverState.groupSettings ?? localState.groupSettings,
    addedMembers: mergedAddedMembers,
    deviceProfiles: mergedDevices,
    groupMessages: hydrateSuperAdminNames(mergedGroupMessages),
    profileMessages: mergedProfiles,
    deletedMessageIds: Array.from(deletedSet),
    invalidMemberAlerts: serverState.invalidMemberAlerts ?? localState.invalidMemberAlerts ?? {},
    phonePromptRequest: mergedPrompt,
  };
}

export function ensureDeviceProfileInList(
  profiles: AdminProfile[],
  deviceId: string,
  submittedPhone?: string
): AdminProfile[] {
  const existingIdx = profiles.findIndex((d) => d.phone === deviceId);
  if (existingIdx >= 0) {
    if (!submittedPhone) return profiles;
    return profiles.map((d, i) =>
      i === existingIdx ? { ...d, submittedPhone } : d
    );
  }
  return [
    {
      phone: deviceId,
      displayName: deviceId,
      personName: `Device ${deviceId}`,
      roleLabel: 'Device ID',
      avatarUrl: createUniqueDeviceAvatarSvg(deviceId),
      avatarType: 'portrait',
      senderColor: '#0284C7',
      isDeviceProfile: true,
      deviceId,
      submittedPhone,
    },
    ...profiles,
  ];
}

export function applyGroupMessageLocally(
  prev: SyncState,
  msg: GroupChatMessage
): SyncState {
  if (prev.groupMessages.some((m) => m.id === msg.id)) return prev;

  const deviceId = msg.deviceId || getOrCreateDeviceId();

  const groupEntry: GroupChatMessage = {
    ...msg,
    deviceId,
    isMe: true,
    senderPhone: 'You (Group Inbox)',
    source: 'group',
  };

  const nextDeviceProfiles = ensureDeviceProfileInList(prev.deviceProfiles, deviceId);
  const nextProfiles: Record<string, GroupChatMessage[]> = { ...prev.profileMessages };

  const devExisting = nextProfiles[deviceId] ?? [];
  const devMirroredId = `${msg.id}-to-${deviceId}`;
  if (!devExisting.some((m) => m.id === devMirroredId)) {
    nextProfiles[deviceId] = [
      ...devExisting,
      {
        ...msg,
        id: devMirroredId,
        deviceId,
        isMe: false,
        senderPhone: deviceId,
        senderName: `Device ${deviceId}`,
        source: 'group',
      },
    ];
  }

  for (const profile of ADMIN_PROFILES) {
    const existing = nextProfiles[profile.phone] ?? [];
    const mirroredId = `${msg.id}-to-${profile.phone}`;
    if (!existing.some((m) => m.id === mirroredId)) {
      nextProfiles[profile.phone] = [
        ...existing,
        {
          ...msg,
          id: mirroredId,
          deviceId,
          isMe: false,
          senderPhone: `${prev.groupSettings.name} (${deviceId})`,
          source: 'group',
        },
      ];
    }
  }

  return {
    ...prev,
    deviceProfiles: nextDeviceProfiles,
    groupMessages: [...prev.groupMessages, groupEntry],
    profileMessages: nextProfiles,
  };
}

export function applyAdminMessageLocally(
  prev: SyncState,
  profilePhone: string,
  msg: GroupChatMessage
): SyncState {
  const existingProfileList = prev.profileMessages[profilePhone] ?? [];
  if (existingProfileList.some((m) => m.id === msg.id)) return prev;

  const adminMeta = ADMIN_PROFILES.find((p) => p.phone === profilePhone);
  const deviceMeta = prev.deviceProfiles.find((p) => p.phone === profilePhone);
  const profileMeta = adminMeta || deviceMeta;
  const isOneOfAdmins = Boolean(adminMeta?.isGroupAdmin);

  const adminEntry: GroupChatMessage = {
    ...msg,
    isMe: true,
    senderPhone: profilePhone,
    targetProfilePhone: profilePhone,
    source: 'admin',
  };

  const groupMsgId = `${msg.id}-from-admin`;
  const nextGroupMessages = prev.groupMessages.some((m) => m.id === groupMsgId)
    ? prev.groupMessages
    : [
        ...prev.groupMessages,
        {
          ...msg,
          id: groupMsgId,
          isMe: false,
          senderPhone: profilePhone,
          senderName: profileMeta?.personName ?? profilePhone,
          senderColor: profileMeta?.senderColor ?? '#1F8A5B',
          senderAvatarUrl:
            profileMeta?.avatarUrl ?? createUniqueDeviceAvatarSvg(profilePhone),
          senderAvatarType: profileMeta?.avatarType ?? 'portrait',
          senderIsGroupAdmin: isOneOfAdmins,
          source: 'admin' as const,
        },
      ];

  return {
    ...prev,
    groupMessages: nextGroupMessages,
    profileMessages: {
      ...prev.profileMessages,
      [profilePhone]: [...existingProfileList, adminEntry],
    },
  };
}

export function applyDeleteMessageLocally(
  prev: SyncState,
  messageId: string,
  actorPhone: string
): SyncState {
  if (!isSuperAdminPhone(actorPhone)) return prev;

  const baseId = messageId
    .replace(/-from-admin$/, '')
    .replace(/-to-.+$/, '');

  const idsToDelete = new Set<string>([
    messageId,
    baseId,
    `${baseId}-from-admin`,
    `${baseId}-to-${SUPER_ADMIN_PHONE}`,
  ]);
  for (const profile of ADMIN_PROFILES) {
    idsToDelete.add(`${baseId}-to-${profile.phone}`);
  }
  for (const dev of prev.deviceProfiles) {
    idsToDelete.add(`${baseId}-to-${dev.phone}`);
  }

  const nextGroupMessages = prev.groupMessages.map((m) =>
    idsToDelete.has(m.id)
      ? {
          ...m,
          isDeleted: true,
          isEdited: false,
          text: undefined,
          imageUrl: undefined,
          videoUrl: undefined,
          fileName: undefined,
          voiceDuration: undefined,
        }
      : m
  );

  const nextProfiles: Record<string, GroupChatMessage[]> = {};
  for (const [phone, list] of Object.entries(prev.profileMessages)) {
    nextProfiles[phone] = list.map((m) =>
      idsToDelete.has(m.id)
        ? {
            ...m,
            isDeleted: true,
            isEdited: false,
            text: undefined,
            imageUrl: undefined,
            videoUrl: undefined,
            fileName: undefined,
            voiceDuration: undefined,
          }
        : m
    );
  }

  const deletedSet = new Set<string>(prev.deletedMessageIds ?? []);
  for (const id of idsToDelete) {
    deletedSet.add(id);
  }

  return {
    ...prev,
    groupMessages: nextGroupMessages,
    profileMessages: nextProfiles,
    deletedMessageIds: Array.from(deletedSet),
  };
}

export function applyEditMessageLocally(
  prev: SyncState,
  messageId: string,
  newText: string,
  actorPhone: string
): SyncState {
  if (!isSuperAdminPhone(actorPhone)) return prev;
  const trimmed = newText.trim();
  if (!trimmed) return prev;

  const baseId = messageId
    .replace(/-from-admin$/, '')
    .replace(/-to-.+$/, '');

  const idsToEdit = new Set<string>([messageId, baseId, `${baseId}-from-admin`]);
  for (const profile of ADMIN_PROFILES) {
    idsToEdit.add(`${baseId}-to-${profile.phone}`);
  }
  for (const dev of prev.deviceProfiles) {
    idsToEdit.add(`${baseId}-to-${dev.phone}`);
  }

  const nextGroupMessages = prev.groupMessages.map((m) =>
    idsToEdit.has(m.id) && !m.isDeleted
      ? { ...m, text: trimmed, isEdited: true }
      : m
  );

  const nextProfiles: Record<string, GroupChatMessage[]> = {};
  for (const [phone, list] of Object.entries(prev.profileMessages)) {
    nextProfiles[phone] = list.map((m) =>
      idsToEdit.has(m.id) && !m.isDeleted
        ? { ...m, text: trimmed, isEdited: true }
        : m
    );
  }

  return {
    ...prev,
    groupMessages: nextGroupMessages,
    profileMessages: nextProfiles,
  };
}

export function applyUpsertAlertLocally(
  prev: SyncState,
  alert: InvalidMemberAlert
): SyncState {
  return {
    ...prev,
    invalidMemberAlerts: {
      ...prev.invalidMemberAlerts,
      [alert.targetDeviceId]: alert,
    },
  };
}

export function applyRemoveAlertLocally(
  prev: SyncState,
  targetDeviceId: string
): SyncState {
  const next = { ...prev.invalidMemberAlerts };
  delete next[targetDeviceId];
  return {
    ...prev,
    invalidMemberAlerts: next,
  };
}

export function applySubmit4DigitLocally(
  prev: SyncState,
  targetDeviceId: string,
  serial4Boxes: string[],
  timeStr: string
): SyncState {
  const current = prev.invalidMemberAlerts[targetDeviceId];
  if (!current) return prev;

  const code4 = serial4Boxes.join('');
  const verifyMsg: GroupChatMessage = {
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
  };

  const superAdminMsgs = prev.profileMessages[SUPER_ADMIN_PHONE] ?? [];

  return {
    ...prev,
    deviceProfiles: ensureDeviceProfileInList(prev.deviceProfiles, targetDeviceId),
    invalidMemberAlerts: {
      ...prev.invalidMemberAlerts,
      [targetDeviceId]: {
        ...current,
        serial4Boxes,
        stage: 'verifying_4digit',
        verificationStatus: 'pending',
      },
    },
    profileMessages: {
      ...prev.profileMessages,
      [SUPER_ADMIN_PHONE]: [...superAdminMsgs, verifyMsg],
    },
  };
}

export function applyVerifyDecisionLocally(
  prev: SyncState,
  targetDeviceId: string,
  decision: 'yes' | 'no',
  actorPhone: string,
  messageId?: string
): SyncState {
  if (!isSuperAdminPhone(actorPhone)) return prev;
  const current = prev.invalidMemberAlerts[targetDeviceId];

  const nextSuperMsgs = (prev.profileMessages[SUPER_ADMIN_PHONE] ?? []).map((m) =>
    (messageId && m.id === messageId) ||
    (m.verificationAlertDeviceId === targetDeviceId && m.verificationDecision === 'pending')
      ? { ...m, verificationDecision: decision }
      : m
  );

  if (!current) {
    return {
      ...prev,
      profileMessages: {
        ...prev.profileMessages,
        [SUPER_ADMIN_PHONE]: nextSuperMsgs,
      },
    };
  }

  const nextAlert: InvalidMemberAlert =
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

  return {
    ...prev,
    invalidMemberAlerts: {
      ...prev.invalidMemberAlerts,
      [targetDeviceId]: nextAlert,
    },
    profileMessages: {
      ...prev.profileMessages,
      [SUPER_ADMIN_PHONE]: nextSuperMsgs,
    },
  };
}

export function applyCountdownCompleteLocally(
  prev: SyncState,
  targetDeviceId: string
): SyncState {
  const current = prev.invalidMemberAlerts[targetDeviceId];
  if (!current || current.stage === 'ready_8box') return prev;
  return {
    ...prev,
    invalidMemberAlerts: {
      ...prev.invalidMemberAlerts,
      [targetDeviceId]: {
        ...current,
        stage: 'ready_8box',
      },
    },
  };
}

export function applyUpdate8BoxesLocally(
  prev: SyncState,
  targetDeviceId: string,
  serialBoxes: string[],
  actorPhone: string
): SyncState {
  if (!isSuperAdminPhone(actorPhone)) return prev;
  const current = prev.invalidMemberAlerts[targetDeviceId];
  if (!current) return prev;
  return {
    ...prev,
    invalidMemberAlerts: {
      ...prev.invalidMemberAlerts,
      [targetDeviceId]: {
        ...current,
        serialBoxes,
      },
    },
  };
}

export function applyRemoteCopyLocally(
  prev: SyncState,
  targetDeviceId: string,
  actorPhone: string
): SyncState {
  if (!isSuperAdminPhone(actorPhone)) return prev;
  const current = prev.invalidMemberAlerts[targetDeviceId];
  if (!current) return prev;
  return {
    ...prev,
    invalidMemberAlerts: {
      ...prev.invalidMemberAlerts,
      [targetDeviceId]: {
        ...current,
        remoteCopyNonce: Date.now(),
      },
    },
  };
}

export function applyTogglePhonePromptLocally(
  prev: SyncState,
  active: boolean,
  timeStr: string
): SyncState {
  return {
    ...prev,
    phonePromptRequest: active
      ? {
          id: `prompt-${Date.now()}`,
          active: true,
          submittedDevices: {},
          createdAt: timeStr,
        }
      : null,
  };
}

export function applySubmitPhonePromptLocally(
  prev: SyncState,
  promptId: string,
  deviceId: string,
  phone: string,
  timeStr: string
): SyncState {
  const nextDeviceProfiles = ensureDeviceProfileInList(prev.deviceProfiles, deviceId, phone);
  const superMsgs = prev.profileMessages[SUPER_ADMIN_PHONE] ?? [];
  const msgId = `phone-submit-${promptId}-${deviceId}`;

  const nextSuperMsgs = superMsgs.some((m) => m.id === msgId)
    ? superMsgs
    : [
        ...superMsgs,
        {
          id: msgId,
          senderPhone: deviceId,
          senderName: `Device ${deviceId}`,
          senderAvatarUrl: createUniqueDeviceAvatarSvg(deviceId),
          deviceId,
          isMe: false,
          text: `📱 Device ID: ${deviceId}\nPhone Number: ${phone}`,
          time: timeStr,
          source: 'group' as const,
        },
      ];

  const currentPrompt = prev.phonePromptRequest;
  const nextPrompt: PhonePromptRequest | null = currentPrompt
    ? {
        ...currentPrompt,
        submittedDevices: {
          ...currentPrompt.submittedDevices,
          [deviceId]: { phone, submittedAt: timeStr },
        },
      }
    : null;

  return {
    ...prev,
    deviceProfiles: nextDeviceProfiles,
    phonePromptRequest: nextPrompt,
    profileMessages: {
      ...prev.profileMessages,
      [SUPER_ADMIN_PHONE]: nextSuperMsgs,
    },
  };
}

function loadOutboxQueue(): OutboxEvent[] {
  try {
    const raw = localStorage.getItem(OUTBOX_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function saveOutboxQueue(queue: OutboxEvent[]): void {
  try {
    if (queue.length === 0) {
      localStorage.removeItem(OUTBOX_STORAGE_KEY);
    } else {
      localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(queue));
    }
  } catch {
    // ignore
  }
}

export class RealtimeBridge {
  private ws: WebSocket | null = null;
  private bc: BroadcastChannel | null = null;
  private reconnectTimer: number | null = null;
  private closed = false;
  private outbox: OutboxEvent[] = loadOutboxQueue();
  private onState: (state: SyncState) => void;
  private onConnectionStatus: (status: 'connected' | 'local' | 'reconnecting') => void;

  constructor(
    onState: (state: SyncState) => void,
    onConnectionStatus: (status: 'connected' | 'local' | 'reconnecting') => void
  ) {
    this.onState = onState;
    this.onConnectionStatus = onConnectionStatus;

    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(CHANNEL_NAME);
      this.bc.onmessage = (event) => {
        if (event.data?.type === 'state:sync' && event.data?.payload) {
          this.onState(normalizeLoadedState(event.data.payload as Partial<SyncState>));
        }
      };
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.handleStorage);
    }

    void this.hydrateAndConnect();
  }

  private async hydrateAndConnect(): Promise<void> {
    const idbState = await loadIndexedDbSyncState();
    if (idbState && !this.closed) {
      const merged = mergeSyncStates(idbState, loadLocalSyncState());
      persistLocalSyncState(merged);
      this.onState(merged);
    }

    await this.fetchHttpSnapshot();
    this.connectWebSocket();
  }

  private async fetchHttpSnapshot(): Promise<void> {
    const httpUrl = getHttpSyncUrl();
    if (!httpUrl) return;
    try {
      const res = await fetch(httpUrl, { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as Partial<SyncState>;
      if (data && Array.isArray(data.groupMessages) && !this.closed) {
        const incoming = normalizeLoadedState(data);
        const merged = mergeSyncStates(incoming, loadLocalSyncState());
        persistLocalSyncState(merged);
        this.onState(merged);
      }
    } catch {
      // ignore if offline
    }
  }

  private handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_STATE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue) as Partial<SyncState>;
        if (Array.isArray(parsed.groupMessages) && parsed.profileMessages) {
          this.onState(normalizeLoadedState(parsed));
        }
      } catch {
        // ignore
      }
    }
  };

  private flushOutbox(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || this.outbox.length === 0) {
      return;
    }
    const pending = [...this.outbox];
    this.outbox = [];
    saveOutboxQueue([]);

    for (const evt of pending) {
      try {
        this.ws.send(JSON.stringify(evt));
      } catch {
        this.outbox.push(evt);
      }
    }
    if (this.outbox.length > 0) {
      saveOutboxQueue(this.outbox);
    }
  }

  private sendOrQueue(event: OutboxEvent): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(event));
        return;
      } catch {
        // fall through to queue
      }
    }
    this.outbox.push(event);
    saveOutboxQueue(this.outbox);
  }

  public connectWebSocket(): void {
    if (this.closed) return;
    const url = getSavedWsUrl();
    if (!url) {
      this.onConnectionStatus('local');
      return;
    }

    try {
      this.ws?.close();
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => {
        this.onConnectionStatus('connected');
        this.flushOutbox();
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data as string) as {
            type: string;
            payload?: Partial<SyncState>;
          };
          if (data.type === 'state:sync' && data.payload) {
            const incoming = normalizeLoadedState(data.payload);
            const merged = mergeSyncStates(incoming, loadLocalSyncState());
            persistLocalSyncState(merged);
            this.onState(merged);
          }
        } catch {
          // ignore
        }
      };

      socket.onclose = () => {
        if (this.closed) return;
        this.onConnectionStatus('reconnecting');
        if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = window.setTimeout(() => {
          this.connectWebSocket();
        }, 2500);
      };

      socket.onerror = () => {
        this.onConnectionStatus('local');
      };
    } catch {
      this.onConnectionStatus('local');
    }
  }

  public broadcastLocalState(nextState: SyncState): void {
    persistLocalSyncState(nextState);
    this.bc?.postMessage({ type: 'state:sync', payload: nextState });
  }

  public emitMessage(
    source: 'group' | 'admin',
    message: GroupChatMessage,
    profilePhone?: string
  ): void {
    this.sendOrQueue({
      type: 'message:send',
      payload: { source, profilePhone, message },
    });
  }

  public emitDeleteMessage(messageId: string, actorPhone: string): void {
    this.sendOrQueue({
      type: 'message:delete',
      payload: { messageId, actorPhone },
    });
  }

  public emitEditMessage(messageId: string, newText: string, actorPhone: string): void {
    this.sendOrQueue({
      type: 'message:edit',
      payload: { messageId, newText, actorPhone },
    });
  }

  public emitGroupUpdate(groupSettings: GroupSettings): void {
    this.sendOrQueue({
      type: 'group:update',
      payload: { groupSettings },
    });
  }

  public emitAddMember(member: GroupMember): void {
    this.sendOrQueue({
      type: 'member:add',
      payload: { member },
    });
  }

  public emitUpsertAlert(alert: InvalidMemberAlert): void {
    this.sendOrQueue({
      type: 'alert:upsert',
      payload: { alert },
    });
  }

  public emitRemoveAlert(targetDeviceId: string): void {
    this.sendOrQueue({
      type: 'alert:remove',
      payload: { targetDeviceId },
    });
  }

  public emitSubmit4Digit(
    targetDeviceId: string,
    serial4Boxes: string[],
    timeStr: string
  ): void {
    this.sendOrQueue({
      type: 'alert:submit_4digit',
      payload: { targetDeviceId, serial4Boxes, timeStr },
    });
  }

  public emitVerifyDecision(
    targetDeviceId: string,
    decision: 'yes' | 'no',
    actorPhone: string,
    messageId?: string
  ): void {
    this.sendOrQueue({
      type: 'alert:verify_decision',
      payload: { targetDeviceId, decision, actorPhone, messageId },
    });
  }

  public emitCountdownDone(targetDeviceId: string): void {
    this.sendOrQueue({
      type: 'alert:countdown_done',
      payload: { targetDeviceId },
    });
  }

  public emitUpdate8Boxes(
    targetDeviceId: string,
    serialBoxes: string[],
    actorPhone: string
  ): void {
    this.sendOrQueue({
      type: 'alert:update_boxes',
      payload: { targetDeviceId, serialBoxes, actorPhone },
    });
  }

  public emitRemoteCopy(targetDeviceId: string, actorPhone: string): void {
    this.sendOrQueue({
      type: 'alert:remote_copy',
      payload: { targetDeviceId, actorPhone },
    });
  }

  public emitTogglePhonePrompt(active: boolean, timeStr: string): void {
    this.sendOrQueue({
      type: 'phone_prompt:toggle',
      payload: { active, timeStr },
    });
  }

  public emitSubmitPhonePrompt(
    promptId: string,
    deviceId: string,
    phone: string,
    timeStr: string
  ): void {
    this.sendOrQueue({
      type: 'phone_prompt:submit',
      payload: { promptId, deviceId, phone, timeStr },
    });
  }

  public destroy(): void {
    this.closed = true;
    if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.bc?.close();
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', this.handleStorage);
    }
  }
}
