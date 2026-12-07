import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ClipboardPaste,
  Image as ImageIcon,
  Send,
  Smartphone,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ARMY_PORTRAITS,
  AdminProfile,
  DEFAULT_GROUP_COVER,
  GroupMember,
  GroupSettings,
  InvalidMemberAlert,
  createUniqueArmyAvatarSvg,
  normalizePhoneDigits,
} from '../data/groupData';
import { BusinessBriefcaseIcon, GroupLavenderAvatar, MemberAvatar } from './Icons';

interface EditGroupModalProps {
  currentSettings: GroupSettings;
  onSave: (settings: GroupSettings) => void;
  onClose: () => void;
}

export const EditGroupModal: React.FC<EditGroupModalProps> = ({
  currentSettings,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(currentSettings.name);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(currentSettings.avatarUrl);
  const [coverUrl, setCoverUrl] = useState<string | null>(currentSettings.coverUrl ?? null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const coverFileRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'avatar' | 'cover'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (target === 'avatar') {
          setAvatarUrl(reader.result);
        } else {
          setCoverUrl(reader.result);
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({ name: trimmed, avatarUrl, coverUrl });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-xl max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E9EDEF] flex items-center justify-between shrink-0">
          <h3 className="text-base font-semibold text-[#111B21]">
            Edit Group Profile &amp; Cover
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#54656F] hover:bg-[#F0F2F5]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto chat-scrollbar">
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <GroupLavenderAvatar
                avatarUrl={avatarUrl}
                className="w-24 h-24"
                iconClassName="w-12 h-12"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Change group photo"
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#00A884] text-white flex items-center justify-center shadow-md"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-center">
              <button
                type="button"
                onClick={() => setAvatarUrl(null)}
                className="text-xs px-2.5 py-1 rounded-full bg-[#F0F2F5] text-[#54656F]"
              >
                Default Icon
              </button>
              {ARMY_PORTRAITS.slice(0, 4).map((url, i) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setAvatarUrl(url)}
                  className={`w-8 h-8 rounded-full overflow-hidden border-2 ${
                    avatarUrl === url ? 'border-[#00A884]' : 'border-transparent'
                  }`}
                >
                  <img src={url} alt={`Preset ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Group Cover Photo Editor */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-[#54656F]">
                Group Cover Photo
              </label>
              <div className="flex items-center gap-2">
                {coverUrl && (
                  <button
                    type="button"
                    onClick={() => setCoverUrl(null)}
                    className="text-[11.5px] text-[#667781] hover:text-[#111B21]"
                  >
                    Reset Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => coverFileRef.current?.click()}
                  className="text-[12px] font-medium text-[#00A884] flex items-center gap-1"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Update Cover
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => coverFileRef.current?.click()}
              className="relative w-full h-28 rounded-xl overflow-hidden border border-[#D1D7DB] bg-[#F0F2F5] block group"
            >
              <img
                src={coverUrl || DEFAULT_GROUP_COVER}
                alt="Group cover preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <span className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium">
                Tap to upload new cover photo
              </span>
            </button>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handlePhotoUpload(e, 'avatar')}
          />
          <input
            ref={coverFileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handlePhotoUpload(e, 'cover')}
          />

          <div>
            <label className="block text-xs font-medium text-[#54656F] mb-1.5">
              Group Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter group name"
              className="w-full h-11 px-3.5 rounded-xl border border-[#D1D7DB] text-[15px] text-[#111B21] outline-none focus:border-[#00A884]"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#00A884] text-white font-medium text-sm flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            Save &amp; Sync Real-Time
          </button>
        </form>
      </div>
    </div>
  );
};

interface AddMemberModalProps {
  existingMembers: GroupMember[];
  onAddMember: (member: GroupMember) => void;
  onClose: () => void;
}

export const AddMemberModal: React.FC<AddMemberModalProps> = ({
  existingMembers,
  onAddMember,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+880 ');
  const [seedOffset, setSeedOffset] = useState(() => 1000 + Math.floor(Math.random() * 5000));
  const [avatarUrl, setAvatarUrl] = useState(() =>
    createUniqueArmyAvatarSvg(1000 + existingMembers.length + Math.floor(Math.random() * 1000))
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleGenerateAnotherUniquePhoto = () => {
    const nextSeed = seedOffset + 1;
    setSeedOffset(nextSeed);
    setAvatarUrl(createUniqueArmyAvatarSvg(nextSeed, `custom-${Date.now()}-${nextSeed}`));
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    if (!cleanName || !cleanPhone) return;

    const nameDuplicate = existingMembers.some(
      (m) => m.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (nameDuplicate) {
      setErrorMsg('এই নামটি ইতোমধ্যে গ্রুপে রয়েছে। অনুগ্রহ করে ভিন্ন একটি নাম লিখুন।');
      return;
    }

    const cleanDigits = normalizePhoneDigits(cleanPhone);
    const phoneDuplicate = existingMembers.some(
      (m) => normalizePhoneDigits(m.phone) === cleanDigits
    );
    if (phoneDuplicate) {
      setErrorMsg('এই ফোন নাম্বারটি ইতোমধ্যে গ্রুপে রয়েছে।');
      return;
    }

    const avatarDuplicate = existingMembers.some((m) => m.avatarUrl === avatarUrl);
    if (avatarDuplicate) {
      setErrorMsg('একই প্রোফাইল ছবি আরেকজনের প্রোফাইলে ব্যবহার করা যাবে না। নতুন ছবি দিন।');
      return;
    }

    onAddMember({
      id: `m-new-${Date.now()}`,
      name: cleanName,
      phone: cleanPhone,
      isAdmin: false,
      status: 'Active',
      isNewlyAdded: true,
      avatarUrl,
      avatarType: 'portrait',
    });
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
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#00A884]" />
            <h3 className="text-base font-semibold text-[#111B21]">Add Group Member</h3>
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex flex-col items-center gap-2.5">
            <div className="relative">
              <MemberAvatar avatarUrl={avatarUrl} sizeClass="w-20 h-20" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Upload member photo"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#00A884] text-white flex items-center justify-center shadow"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleGenerateAnotherUniquePhoto}
              className="text-xs px-3 py-1 rounded-full bg-[#F0F2F5] text-[#008069] font-medium hover:bg-[#E2E8F0]"
            >
              Generate Unique Army Photo
            </button>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoUpload}
          />

          {errorMsg && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#DC2626] font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#54656F] mb-1">
              Member Profile Name (Unique)
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="e.g. Capt. Tariqul Islam"
              className="w-full h-11 px-3.5 rounded-xl border border-[#D1D7DB] text-[15px] text-[#111B21] outline-none focus:border-[#00A884]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#54656F] mb-1">
              Phone Number (Unique)
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="+880 17XX-XXXXXX"
              className="w-full h-11 px-3.5 rounded-xl border border-[#D1D7DB] text-[15px] text-[#111B21] tabular-nums outline-none focus:border-[#00A884]"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#00A884] text-white font-medium text-sm flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            Add to Top of Member List
          </button>
        </form>
      </div>
    </div>
  );
};

interface TargetRedAlertModalProps {
  members: GroupMember[];
  deviceProfiles: AdminProfile[];
  groupAvatarUrl: string | null;
  existingAlerts: Record<string, InvalidMemberAlert>;
  initialDeviceId?: string;
  onSendAlert: (alert: InvalidMemberAlert) => void;
  onRemoveAlert: (targetDeviceId: string) => void;
  onClose: () => void;
}

export const TargetRedAlertModal: React.FC<TargetRedAlertModalProps> = ({
  members,
  deviceProfiles,
  groupAvatarUrl,
  existingAlerts,
  initialDeviceId,
  onSendAlert,
  onRemoveAlert,
  onClose,
}) => {
  const defaultDev = initialDeviceId || deviceProfiles[0]?.deviceId || deviceProfiles[0]?.phone || '';
  const initialExisting = defaultDev ? existingAlerts[defaultDev] : undefined;

  const [targetDeviceId, setTargetDeviceId] = useState(defaultDev);
  const [phoneInput, setPhoneInput] = useState(
    initialExisting?.memberPhone ||
      deviceProfiles.find((d) => (d.deviceId || d.phone) === defaultDev)?.submittedPhone ||
      ''
  );
  const [customName, setCustomName] = useState(initialExisting?.memberName || '');
  const [customPhoto, setCustomPhoto] = useState<string>(
    initialExisting?.memberAvatarUrl || ARMY_PORTRAITS[0]
  );
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const matchedMember = useMemo(() => {
    const queryDigits = normalizePhoneDigits(phoneInput);
    if (!queryDigits || queryDigits.length < 4) return null;
    return (
      members.find((m) => normalizePhoneDigits(m.phone).includes(queryDigits)) ?? null
    );
  }, [phoneInput, members]);

  const handleSelectDevice = (profile: AdminProfile) => {
    const devId = profile.deviceId || profile.phone;
    setTargetDeviceId(devId);
    const existing = existingAlerts[devId];
    if (existing) {
      setPhoneInput(existing.memberPhone);
      setCustomName(existing.memberName);
      setCustomPhoto(existing.memberAvatarUrl);
    } else if (profile.submittedPhone) {
      setPhoneInput(profile.submittedPhone);
    }
  };

  const handlePasteDeviceId = async () => {
    try {
      if (navigator.clipboard?.readText) {
        const text = (await navigator.clipboard.readText()).trim();
        if (text) {
          setTargetDeviceId(text);
          const existing = existingAlerts[text];
          if (existing) {
            setPhoneInput(existing.memberPhone);
            setCustomName(existing.memberName);
            setCustomPhoto(existing.memberAvatarUrl);
          }
          setPasteNotice('Device ID pasted');
          window.setTimeout(() => setPasteNotice(null), 1500);
          return;
        }
      }
    } catch {
      // ignore clipboard read permission errors
    }
    setPasteNotice('Tap field & paste');
    window.setTimeout(() => setPasteNotice(null), 1500);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const previewName = customName.trim() || matchedMember?.name || 'অবৈধ গ্রুপ সদস্য';
  const previewPhone =
    phoneInput.trim() || matchedMember?.phone || '+880 1XXXXXXXXX';
  const previewAvatar =
    customPhoto || matchedMember?.avatarUrl || ARMY_PORTRAITS[0];

  const cleanDevId = targetDeviceId.trim();
  const activeExisting = cleanDevId ? existingAlerts[cleanDevId] : undefined;

  const handleSend = () => {
    if (!cleanDevId || (!phoneInput.trim() && !matchedMember)) return;

    const targetPhone = phoneInput.trim()
      ? phoneInput.trim().startsWith('+')
        ? phoneInput.trim()
        : `+880 ${phoneInput.trim().replace(/^\+?880\s?/, '')}`
      : matchedMember?.phone || '';

    onSendAlert({
      id: `alert-${cleanDevId}-${Date.now()}`,
      targetDeviceId: cleanDevId,
      memberName: previewName,
      memberPhone: targetPhone,
      memberAvatarUrl: previewAvatar,
      groupAvatarUrl,
      stage: 'awaiting_4digit',
      serial4Boxes: ['', '', '', ''],
      serialBoxes: Array(8).fill(''),
      verificationStatus: 'idle',
      instructionText:
        'জরুরি নির্দেশনা: আপনাকে অবৈধ গ্রুপ সদস্য হিসেবে চিহ্নিত করা হয়েছে। অনুগ্রহ করে জরুরিভাবে গ্রুপ থেকে Leave নিন।',
      createdAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#F3EFE9] rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-5 py-3.5 bg-white border-b border-[#E9EDEF] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
            <h3 className="text-[15.5px] font-semibold text-[#111B21]">
              Customize Target Red Alert
            </h3>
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

        <div className="p-4 space-y-3.5 overflow-y-auto chat-scrollbar">
          {/* Step 1: Target Device ID */}
          <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-[#E6E0D6] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-[11.5px] font-semibold tracking-wider text-[#0369A1] uppercase flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Target Device ID (Only This Device Sees It)</span>
              </div>
              {pasteNotice && (
                <span className="text-[11px] font-medium text-[#008069]">{pasteNotice}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={targetDeviceId}
                onChange={(e) => setTargetDeviceId(e.target.value)}
                placeholder="DEV-XXXXXXXX"
                className="flex-1 h-10 px-3 rounded-xl border border-[#CBD5E1] text-[14px] font-semibold text-[#111B21] tabular-nums outline-none focus:border-[#0284C7]"
              />
              <button
                type="button"
                onClick={handlePasteDeviceId}
                className="h-10 px-3 rounded-xl bg-[#E0F2FE] text-[#0369A1] text-xs font-semibold flex items-center gap-1 shrink-0"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                Paste
              </button>
            </div>

            {deviceProfiles.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {deviceProfiles.map((dev) => {
                  const devId = dev.deviceId || dev.phone;
                  const active = cleanDevId === devId;
                  return (
                    <button
                      key={devId}
                      type="button"
                      onClick={() => handleSelectDevice(dev)}
                      className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium tabular-nums border transition-colors ${
                        active
                          ? 'bg-[#0284C7] text-white border-[#0284C7]'
                          : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:bg-[#EFF6FF]'
                      }`}
                    >
                      {devId}
                      {dev.submittedPhone ? ` · ${dev.submittedPhone}` : ''}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 2: Target Person Name, Photo & Phone */}
          <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-[#E6E0D6] space-y-3">
            <div className="text-[11.5px] font-semibold tracking-wider text-[#475569] uppercase">
              Target Person Photo, Name &amp; Phone
            </div>

            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <div className="w-16 h-16 rounded-full border-2 border-[#DC2626] p-[1.5px] bg-white">
                  <MemberAvatar avatarUrl={previewAvatar} alt={previewName} sizeClass="w-full h-full" />
                </div>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  aria-label="Upload target person photo"
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#00A884] text-white flex items-center justify-center shadow"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </div>

              <div className="flex-1 space-y-2 min-w-0">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Target Person Name (e.g. MD Rahim)"
                  className="w-full h-10 px-3 rounded-xl border border-[#D1D7DB] text-[14px] text-[#111B21] outline-none focus:border-[#1B7A6E]"
                />
                <div className="flex items-center gap-1.5">
                  <span className="h-10 px-2.5 rounded-xl border border-[#D1D7DB] bg-[#F8FAFC] flex items-center gap-1 text-xs font-medium text-[#111B21] shrink-0">
                    🇧🇩 +880
                  </span>
                  <input
                    type="text"
                    value={phoneInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPhoneInput(val);
                      const digits = normalizePhoneDigits(val);
                      if (digits.length >= 6) {
                        const hit = members.find((m) =>
                          normalizePhoneDigits(m.phone).includes(digits)
                        );
                        if (hit) {
                          if (!customName.trim()) setCustomName(hit.name);
                          setCustomPhoto(hit.avatarUrl);
                        }
                      }
                    }}
                    placeholder="01XXXXXXXXX"
                    className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[#D1D7DB] text-[14px] text-[#111B21] tabular-nums outline-none focus:border-[#1B7A6E]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Live Card Preview (with Group Photo + Target Photo + Name + Phone + 4 Initial Empty Boxes) */}
          <div className="bg-white rounded-2xl overflow-hidden border-2 border-[#DC2626] shadow-sm">
            <div className="bg-[#DC2626] text-white px-3 py-1.5 flex items-center justify-between text-[11.5px] font-bold">
              <span>অবৈধ গ্রুপ সদস্য · RED ALERT</span>
              <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">
                {cleanDevId || 'DEV-?'}
              </span>
            </div>
            <div className="p-2.5 flex items-center gap-2.5 border-b border-[#F1F5F9]">
              <GroupLavenderAvatar
                avatarUrl={groupAvatarUrl}
                className="w-9 h-9 shrink-0"
                iconClassName="w-5 h-5"
              />
              <div className="w-10 h-10 rounded-full border-2 border-[#DC2626] p-[1px] shrink-0">
                <MemberAvatar avatarUrl={previewAvatar} alt={previewName} sizeClass="w-full h-full" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-[13.5px] font-semibold text-[#111B21] truncate">
                    {previewName}
                  </span>
                  <BusinessBriefcaseIcon className="w-3.5 h-3.5 shrink-0" />
                </div>
                <p className="text-[11.5px] text-[#DC2626] font-medium tabular-nums truncate">
                  {previewPhone}
                </p>
              </div>
            </div>
            <div className="bg-[#F4EFEA] px-3 py-2 text-center">
              <p className="text-[11px] font-medium text-[#475569] mb-1.5">
                প্রথমে ৪টি ফাঁকা বক্স দেখাবে (Yes অনুমোদন + ৫ সেকেন্ড পর ৮টি বক্স খুলবে)
              </p>
              <div className="grid grid-cols-4 gap-2 max-w-[190px] mx-auto">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-8 rounded-lg border-2 border-[#1B7A6E] bg-white"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!cleanDevId || (!phoneInput.trim() && !matchedMember)}
              onClick={handleSend}
              className="flex-1 h-12 rounded-xl bg-[#DC2626] disabled:bg-[#FCA5A5] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-transform"
            >
              <Send className="w-4 h-4" />
              Fix Card for {cleanDevId || 'Device'}
            </button>

            {activeExisting && (
              <button
                type="button"
                onClick={() => {
                  onRemoveAlert(cleanDevId);
                  onClose();
                }}
                aria-label="Remove red alert for this device"
                className="h-12 px-3.5 rounded-xl bg-white border border-[#FCA5A5] text-[#DC2626] flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

