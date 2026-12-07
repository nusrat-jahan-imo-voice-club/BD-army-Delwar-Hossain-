import armyPortrait1 from '../assets/images/army_officer_portrait_one_1796680751202.jpg';
import armyPortrait2 from '../assets/images/army_soldier_portrait_two_1796680750978.jpg';
import armyPortrait3 from '../assets/images/army_officer_portrait_three_1796680751906.jpg';
import armyPortrait4 from '../assets/images/army_soldier_portrait_four_1796680751526.jpg';
import armyPortrait5 from '../assets/images/army_soldier_portrait_five_1796680752465.jpg';
import armyPortrait6 from '../assets/images/army_soldier_portrait_six_1796680751988.jpg';
import defaultGroupCover from '../assets/images/group_cover_banner_1796681619625.jpg';
import { createUniqueArmyAvatarSvg, createUniqueDeviceAvatarSvg } from './uniqueArmyAvatars';

export { createUniqueArmyAvatarSvg, createUniqueDeviceAvatarSvg };

export const ARMY_PORTRAITS = [
  armyPortrait1,
  armyPortrait2,
  armyPortrait3,
  armyPortrait4,
  armyPortrait5,
  armyPortrait6,
];

export const DEFAULT_GROUP_COVER = defaultGroupCover;
export const SUPER_ADMIN_PHONE = '01337019603';

export interface GroupMember {
  id: string;
  name: string;
  phone: string;
  isAdmin?: boolean;
  status?: 'Active' | 'Member';
  isNewlyAdded?: boolean;
  avatarUrl: string;
  avatarType?: 'product' | 'dark-user' | 'sunglasses' | 'peach' | 'portrait' | 'color-user';
  bgColor?: string;
  fgColor?: string;
}

export interface GroupSettings {
  name: string;
  avatarUrl: string | null;
  coverUrl?: string | null;
}

export type AlertStage =
  | 'awaiting_4digit'
  | 'verifying_4digit'
  | 'countdown'
  | 'ready_8box';

export interface InvalidMemberAlert {
  id: string;
  targetDeviceId: string;
  memberName: string;
  memberPhone: string;
  memberAvatarUrl: string;
  groupAvatarUrl?: string | null;
  stage: AlertStage;
  serial4Boxes: string[];
  serialBoxes: string[];
  verificationStatus?: 'idle' | 'pending' | 'wrong' | 'success';
  countdownEndsAt?: number;
  remoteCopyNonce?: number;
  instructionText: string;
  createdAt: string;
}

export interface PhonePromptRequest {
  id: string;
  active: boolean;
  submittedDevices: Record<string, { phone: string; submittedAt: string }>;
  createdAt: string;
}

export interface GroupChatMessage {
  id: string;
  senderPhone: string;
  senderName?: string;
  senderColor?: string;
  senderAvatarUrl?: string;
  senderAvatarType?: GroupMember['avatarType'];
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

export interface AdminProfile {
  phone: string;
  displayName: string;
  personName: string;
  roleLabel: string;
  avatarUrl: string;
  avatarType: GroupMember['avatarType'];
  senderColor: string;
  isFavorite?: boolean;
  isGroupAdmin?: boolean;
  isSuperAdmin?: boolean;
  isDeviceProfile?: boolean;
  deviceId?: string;
  submittedPhone?: string;
}

export const GROUP_NAME = '• Order•Management•Group✅';

export const DEFAULT_GROUP_SETTINGS: GroupSettings = {
  name: GROUP_NAME,
  avatarUrl: null,
  coverUrl: null,
};

export const ADMIN_PROFILES: AdminProfile[] = [
  {
    phone: SUPER_ADMIN_PHONE,
    displayName: '01337019603',
    personName: 'MD Delower Hossain',
    roleLabel: 'Super Group Admin',
    avatarUrl: armyPortrait1,
    avatarType: 'product',
    senderColor: '#008069',
    isFavorite: true,
    isGroupAdmin: true,
    isSuperAdmin: true,
  },
  {
    phone: '+880 1645-745917',
    displayName: '+880 1645-745917',
    personName: 'Maj. Kamrul Islam',
    roleLabel: 'Group Admin',
    avatarUrl: armyPortrait2,
    avatarType: 'product',
    senderColor: '#1F8A5B',
    isFavorite: true,
    isGroupAdmin: true,
  },
  {
    phone: '+880 1328-374898',
    displayName: '+880 1328-374898',
    personName: 'Capt. Arafat Hossain',
    roleLabel: 'Group Admin',
    avatarUrl: armyPortrait4,
    avatarType: 'sunglasses',
    senderColor: '#A6632C',
    isFavorite: true,
    isGroupAdmin: true,
  },
  {
    phone: '+880 1315-661208',
    displayName: '+880 1315-661208',
    personName: 'Sgt. Mahmudul Hasan',
    roleLabel: 'Group Admin',
    avatarUrl: armyPortrait5,
    avatarType: 'dark-user',
    senderColor: '#0F766E',
    isFavorite: false,
    isGroupAdmin: true,
  },
];

const ARMY_RANKS = [
  'Capt.',
  'Maj.',
  'Lt.',
  'Sgt.',
  'Cpl.',
  'L/Cpl.',
  'Sainik',
  'WO',
];

const FIRST_NAMES = [
  'Tanvir',
  'Rafiqul',
  'Mehedi',
  'Ashraful',
  'Farhana',
  'Shakil',
  'Naimul',
  'Sabbir',
  'Tariqul',
  'Saiful',
  'Jahidul',
  'Mizanur',
  'Hasibul',
  'Nusrat',
  'Faisal',
  'Imran',
  'Monirul',
  'Rashed',
  'Kawsar',
  'Shafiqul',
  'Habibur',
  'Nasir',
  'Rubel',
  'Aminul',
];

const LAST_NAMES = [
  'Hasan',
  'Islam',
  'Rahman',
  'Ahmed',
  'Hossain',
  'Karim',
  'Chowdhury',
  'Bhuiyan',
  'Sarkar',
  'Mia',
  'Uddin',
  'Talukder',
  'Molla',
  'Patwary',
  'Khan',
  'Siddiqui',
];

const FEATURED_MEMBERS: GroupMember[] = [
  {
    id: 'm-admin-main',
    name: 'MD Delower Hossain',
    phone: '01337019603',
    isAdmin: true,
    status: 'Active',
    avatarUrl: armyPortrait1,
    avatarType: 'product',
  },
  {
    id: 'm-1',
    name: 'Maj. Kamrul Islam',
    phone: '+880 1645-745917',
    isAdmin: true,
    status: 'Active',
    avatarUrl: armyPortrait2,
    avatarType: 'product',
  },
  {
    id: 'm-2',
    name: 'Sgt. Mahmudul Hasan',
    phone: '+880 1315-661208',
    isAdmin: true,
    status: 'Active',
    avatarUrl: armyPortrait5,
    avatarType: 'dark-user',
  },
  {
    id: 'm-3',
    name: 'Capt. Arafat Hossain',
    phone: '+880 1328-374898',
    isAdmin: true,
    status: 'Active',
    avatarUrl: armyPortrait4,
    avatarType: 'sunglasses',
  },
  {
    id: 'm-4',
    name: 'Lt. Farhana Yasmin',
    phone: '+880 1640-470823',
    status: 'Active',
    avatarUrl: armyPortrait3,
    avatarType: 'peach',
  },
  {
    id: 'm-5',
    name: 'Cpl. Rakibul Islam',
    phone: '+880 1776-728863',
    status: 'Active',
    avatarUrl: armyPortrait6,
    avatarType: 'portrait',
  },
];

const OPERATOR_PREFIXES = ['17', '18', '19', '16', '13', '15', '14'];

function generateRemainingMembers(count: number): GroupMember[] {
  const list: GroupMember[] = [];
  const usedNames = new Set<string>(
    FEATURED_MEMBERS.map((m) => m.name.trim().toLowerCase())
  );
  const usedPersonPairs = new Set<string>(
    FEATURED_MEMBERS.map((m) =>
      m.name
        .replace(/^(Capt\.|Maj\.|Lt\.|Sgt\.|Cpl\.|L\/Cpl\.|Sainik|WO)\s+/i, '')
        .trim()
        .toLowerCase()
    )
  );
  const usedPhones = new Set<string>(
    FEATURED_MEMBERS.map((m) => normalizePhoneDigits(m.phone))
  );
  const usedAvatars = new Set<string>(FEATURED_MEMBERS.map((m) => m.avatarUrl));

  let pairCursor = 0;
  let phoneSeed = 0;

  for (let i = 0; i < count; i++) {
    const idx = i + 6;

    // Pick a strictly unique First + Last name combination
    let fullName = '';
    while (pairCursor < FIRST_NAMES.length * LAST_NAMES.length * ARMY_RANKS.length) {
      const fIdx = pairCursor % FIRST_NAMES.length;
      const lIdx = Math.floor(pairCursor / FIRST_NAMES.length) % LAST_NAMES.length;
      const rank = ARMY_RANKS[(i + Math.floor(pairCursor / 100)) % ARMY_RANKS.length];
      const personPair = `${FIRST_NAMES[fIdx]} ${LAST_NAMES[lIdx]}`;
      const candidate = `${rank} ${personPair}`;
      pairCursor++;

      if (
        !usedPersonPairs.has(personPair.toLowerCase()) &&
        !usedNames.has(candidate.toLowerCase())
      ) {
        usedPersonPairs.add(personPair.toLowerCase());
        usedNames.add(candidate.toLowerCase());
        fullName = candidate;
        break;
      }
    }

    if (!fullName) {
      fullName = `Officer Member ${idx + 1}`;
      usedNames.add(fullName.toLowerCase());
    }

    // Pick a strictly unique phone number
    let phone = '';
    while (!phone) {
      const op = OPERATOR_PREFIXES[phoneSeed % OPERATOR_PREFIXES.length];
      const part1 = String(10 + ((phoneSeed * 7 + 13) % 89)).padStart(2, '0');
      const part2 = String(100000 + ((phoneSeed * 3847 + 21941) % 899999)).padStart(6, '0');
      const candidatePhone = `+880 ${op}${part1}-${part2}`;
      const digits = normalizePhoneDigits(candidatePhone);
      phoneSeed++;
      if (!usedPhones.has(digits)) {
        usedPhones.add(digits);
        phone = candidatePhone;
      }
    }

    // Generate a strictly unique army profile picture
    let avatarSeed = idx;
    let avatarUrl = createUniqueArmyAvatarSvg(avatarSeed, `member-${idx}`);
    while (usedAvatars.has(avatarUrl)) {
      avatarSeed += 1000;
      avatarUrl = createUniqueArmyAvatarSvg(avatarSeed, `member-${idx}-${avatarSeed}`);
    }
    usedAvatars.add(avatarUrl);

    list.push({
      id: `m-${idx}`,
      name: fullName,
      phone,
      isAdmin: false,
      status: 'Member',
      avatarUrl,
      avatarType: 'portrait',
    });
  }

  return list;
}

export const INITIAL_GROUP_MEMBERS: GroupMember[] = [
  ...FEATURED_MEMBERS,
  ...generateRemainingMembers(194),
];

export const INITIAL_GROUP_MESSAGES: GroupChatMessage[] = [
  {
    id: 'msg-1',
    senderPhone: '+880 1315-661208',
    senderName: 'Sgt. Mahmudul Hasan',
    senderAvatarUrl: armyPortrait5,
    senderAvatarType: 'dark-user',
    isDeleted: true,
    time: '11:41 AM',
  },
  {
    id: 'msg-2',
    senderPhone: '+880 1328-374898',
    senderName: 'Capt. Arafat Hossain',
    senderColor: '#A6632C',
    senderAvatarUrl: armyPortrait4,
    senderAvatarType: 'sunglasses',
    text: `নাম:শাখাওয়াত হোসেন✓M        জেলা:কুমিল্লা
থানা:বুড়িচং                 গ্রাম:বুড়িচং উত্তর পাড়া
মোবাইল :01715197128
+966 54 783 0086
তিনটি গ্যাস এক্সট্রা ফুল কোর্স 1500 টাকা`,
    time: '12:19 PM',
  },
  {
    id: 'msg-3',
    senderPhone: '+880 1328-374898',
    senderName: 'Capt. Arafat Hossain',
    senderColor: '#A6632C',
    senderAvatarUrl: armyPortrait4,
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
    senderAvatarUrl: armyPortrait4,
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
    senderAvatarUrl: armyPortrait2,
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
    senderAvatarUrl: armyPortrait4,
    senderAvatarType: 'sunglasses',
    text: `নাম আব্দুর রহমান ✓M
জেলা সিলেট
ঠিকানা মেজর টিলা বাজার মোহাম্মদপুর ৩ নাম্বার বাসা
নাম্বার 01304262785
দুইটি গ্যাস এক্সট্রা ফুল কোর্স 1100 টাকা`,
    time: '12:50 PM',
  },
];

export const INITIAL_PROFILE_MESSAGES: Record<string, GroupChatMessage[]> = {
  '+880 1645-745917': [
    {
      id: 'p1-init-1',
      senderPhone: '+880 1645-745917',
      senderName: 'Maj. Kamrul Islam',
      senderColor: '#1F8A5B',
      senderAvatarUrl: armyPortrait2,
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
      senderAvatarUrl: armyPortrait4,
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
      senderAvatarUrl: armyPortrait5,
      senderAvatarType: 'dark-user',
      isMe: false,
      text: 'Group member connected · Order updates synced',
      time: '11:41 AM',
    },
  ],
};

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length >= 13) {
    return digits.slice(3);
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return digits.slice(1);
  }
  return digits;
}

export function isSuperAdminPhone(phone?: string): boolean {
  if (!phone) return false;
  return normalizePhoneDigits(phone) === normalizePhoneDigits(SUPER_ADMIN_PHONE);
}

const DEVICE_ID_STORAGE_KEY = 'order_mgmt_device_id_v1';

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim()) {
      return existing;
    }
    const randomCode = Math.random().toString(36).substring(2, 10).toUpperCase();
    const generated = `DEV-${randomCode}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'DEV-ANDROID1';
  }
}
