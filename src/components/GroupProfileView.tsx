import React, { useMemo, useState } from 'react';
import { Lock, MessageSquare, Search, Shield, Smartphone, UserPlus, X } from 'lucide-react';
import { DEFAULT_GROUP_COVER, GroupMember, GroupSettings } from '../data/groupData';
import {
  BackArrowIcon,
  GroupLavenderAvatar,
  MemberAvatar,
  MoreVertIcon,
  WarningTriangleIcon,
} from './Icons';

interface GroupProfileViewProps {
  groupSettings: GroupSettings;
  members: GroupMember[];
  onBack: () => void;
  onSearchMessages: () => void;
  onOpenCapacitorGuide: () => void;
  canSendMessages: boolean;
  onToggleCanSendMessages: () => void;
  onSelectMember: (member: GroupMember) => void;
}

export const GroupProfileView: React.FC<GroupProfileViewProps> = ({
  groupSettings,
  members,
  onBack,
  onSearchMessages,
  onOpenCapacitorGuide,
  canSendMessages,
  onToggleCanSendMessages,
  onSelectMember,
}) => {
  const [activeTab, setActiveTab] = useState<'members' | 'settings'>('members');
  const [memberSearchOpen, setMemberSearchOpen] = useState(false);
  const [memberQuery, setMemberQuery] = useState('');
  const [showTopMenu, setShowTopMenu] = useState(false);

  const filteredMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.phone.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        (m.isAdmin && 'group admin'.includes(q)) ||
        (m.status && m.status.toLowerCase().includes(q))
    );
  }, [memberQuery, members]);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-white overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 bg-white pt-[env(safe-area-inset-top)]">
        <div className="h-[56px] px-1 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to group chat"
            className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#111B21] active:bg-[#F0F2F5]"
          >
            <BackArrowIcon className="w-[22px] h-[22px]" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTopMenu((prev) => !prev)}
              aria-label="Group options"
              className="w-[44px] h-[44px] flex items-center justify-center rounded-full text-[#111B21] active:bg-[#F0F2F5]"
            >
              <MoreVertIcon className="w-[20px] h-[20px]" />
            </button>

            {showTopMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowTopMenu(false)}
                />
                <div className="absolute right-1 top-11 z-40 w-52 rounded-xl bg-white py-1.5 shadow-[0_4px_16px_rgba(11,20,26,0.18)] border border-[#E9EDEF] text-[14.5px] text-[#111B21]">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTopMenu(false);
                      setActiveTab('members');
                      setMemberSearchOpen(true);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                  >
                    Search members
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTopMenu(false);
                      onSearchMessages();
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6]"
                  >
                    Search chat messages
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTopMenu(false);
                      onOpenCapacitorGuide();
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F5F6F6] text-[#00A884] font-medium"
                  >
                    Capacitor Android setup
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Scrollable Profile Body */}
      <div className="flex-1 overflow-y-auto chat-scrollbar bg-white">
        {/* Centered Group Header */}
        <div className="px-4 pt-1 pb-5 flex flex-col items-center text-center bg-white">
          <GroupLavenderAvatar
            avatarUrl={groupSettings.avatarUrl}
            className="w-[104px] h-[104px]"
            iconClassName="w-[56px] h-[56px]"
          />

          {/* Group Cover Photo directly below the Group Profile Photo */}
          <div className="mt-3.5 w-full max-w-md rounded-2xl overflow-hidden border border-[#E9EDEF] bg-gradient-to-br from-[#E2ECE7] to-[#CFE0D8] shadow-xs">
            <img
              src={groupSettings.coverUrl || DEFAULT_GROUP_COVER}
              alt={`${groupSettings.name} cover`}
              referrerPolicy="no-referrer"
              className="w-full h-[144px] object-cover block"
            />
          </div>

          <h1 className="mt-4 text-[21px] font-normal text-[#111B21] tracking-[-0.01em] leading-snug">
            {groupSettings.name}
          </h1>

          <p className="mt-1 text-[14.5px] text-[#667781] tabular-nums">
            Group · {members.length} members
          </p>

          {/* Search Action Button */}
          <button
            type="button"
            onClick={onSearchMessages}
            className="mt-4 flex flex-col items-center gap-1.5 group"
          >
            <span className="w-[52px] h-[52px] rounded-full bg-[#F0F2F5] group-active:bg-[#E2E6EA] flex items-center justify-center text-[#111B21] transition-colors">
              <Search className="w-[22px] h-[22px]" strokeWidth={1.9} />
            </span>
            <span className="text-[13px] text-[#3B4A54]">Search</span>
          </button>

          {/* Notice Banner */}
          <div className="mt-4 w-full max-w-md rounded-2xl bg-[#FDF5E2] px-4 py-3.5 flex items-center gap-3 text-left">
            <WarningTriangleIcon className="w-[22px] h-[22px] text-[#D49724] shrink-0" />
            <span className="text-[14px] text-[#3B4A54] leading-snug">
              You're no longer a member of this group
            </span>
          </div>
        </div>

        {/* Section Divider */}
        <div className="h-[8px] bg-[#F0F2F5]" />

        {/* Members / Settings Tabs */}
        <div className="sticky top-0 z-20 bg-white border-b border-[#E9EDEF] grid grid-cols-2">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`relative h-[48px] flex items-center justify-center text-[14.5px] font-medium transition-colors ${
              activeTab === 'members' ? 'text-[#111B21]' : 'text-[#667781]'
            }`}
          >
            Members
            {activeTab === 'members' && (
              <span className="absolute bottom-0 w-20 h-[2.5px] bg-[#00A884] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`relative h-[48px] flex items-center justify-center text-[14.5px] font-medium transition-colors ${
              activeTab === 'settings' ? 'text-[#111B21]' : 'text-[#667781]'
            }`}
          >
            Settings
            {activeTab === 'settings' && (
              <span className="absolute bottom-0 w-20 h-[2.5px] bg-[#00A884] rounded-full" />
            )}
          </button>
        </div>

        {activeTab === 'members' ? (
          <div className="pb-6">
            {/* Members Count & Search Row */}
            <div className="px-4 pt-3 pb-1.5 flex items-center justify-between">
              <span className="text-[13.5px] text-[#667781] tabular-nums">
                {memberQuery.trim()
                  ? `${filteredMembers.length} of ${members.length} members`
                  : `${members.length} members`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMemberSearchOpen((prev) => !prev);
                  if (memberSearchOpen) setMemberQuery('');
                }}
                aria-label="Search group members"
                className="w-10 h-10 -mr-2 flex items-center justify-center rounded-full text-[#667781] active:bg-[#F0F2F5]"
              >
                {memberSearchOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Search className="w-[20px] h-[20px]" strokeWidth={1.9} />
                )}
              </button>
            </div>

            {/* Expandable Member Search Input */}
            {memberSearchOpen && (
              <div className="px-4 pb-2.5">
                <div className="flex items-center bg-[#F0F2F5] rounded-full px-3.5 h-10 gap-2">
                  <Search className="w-4 h-4 text-[#667781] shrink-0" />
                  <input
                    type="text"
                    value={memberQuery}
                    onChange={(e) => setMemberQuery(e.target.value)}
                    placeholder="Search by name or phone number..."
                    autoFocus
                    className="flex-1 bg-transparent text-sm text-[#111B21] placeholder:text-[#667781] outline-none"
                  />
                  {memberQuery && (
                    <button
                      type="button"
                      onClick={() => setMemberQuery('')}
                      aria-label="Clear search"
                      className="text-[#667781] p-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Members List (Group Admin 01337019603 Active at Top + Army Personnel Photos) */}
            {filteredMembers.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[#667781]">
                No member found matching "{memberQuery}"
              </div>
            ) : (
              <div>
                {filteredMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => onSelectMember(member)}
                    className="w-full px-4 py-2.5 flex items-center gap-3.5 text-left hover:bg-[#F7F8FA] active:bg-[#F0F2F5] transition-colors"
                  >
                    <MemberAvatar
                      avatarUrl={member.avatarUrl}
                      alt={member.name}
                      type={member.avatarType}
                      sizeClass="w-[44px] h-[44px]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[15.5px] font-medium text-[#111B21] truncate">
                          {member.name}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#667781] tabular-nums truncate">
                        {member.phone}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {member.isAdmin && (
                        <span className="bg-[#E7FCEB] text-[#15803D] text-[11.5px] font-medium px-2 py-0.5 rounded-[5px]">
                          Group Admin
                        </span>
                      )}
                      {member.status === 'Active' && (
                        <span className="text-[11px] font-medium text-[#00A884]">
                          Active
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E9EDEF] pb-8">
            <div className="px-4 py-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <MessageSquare className="w-5 h-5 text-[#667781] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[15.5px] text-[#111B21]">Send messages in chat</p>
                  <p className="text-[13px] text-[#667781] mt-0.5">
                    Enable message composer bar inside this group inbox
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={canSendMessages}
                onClick={onToggleCanSendMessages}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                  canSendMessages ? 'bg-[#00A884]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    canSendMessages ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="px-4 py-4 flex items-start gap-3.5">
              <Shield className="w-5 h-5 text-[#667781] mt-0.5 shrink-0" />
              <div>
                <p className="text-[15.5px] text-[#111B21]">Group Admins</p>
                <p className="text-[13px] text-[#667781] mt-0.5">
                  Admin 01337019603 (Active) & officers manage {members.length} members
                </p>
              </div>
            </div>

            <div className="px-4 py-4 flex items-start gap-3.5">
              <UserPlus className="w-5 h-5 text-[#667781] mt-0.5 shrink-0" />
              <div>
                <p className="text-[15.5px] text-[#111B21]">Approve new members</p>
                <p className="text-[13px] text-[#667781] mt-0.5">Only admins can add members</p>
              </div>
            </div>

            <div className="px-4 py-4 flex items-start gap-3.5">
              <Lock className="w-5 h-5 text-[#667781] mt-0.5 shrink-0" />
              <div>
                <p className="text-[15.5px] text-[#111B21]">Encryption</p>
                <p className="text-[13px] text-[#667781] mt-0.5">
                  Messages and calls are end-to-end encrypted.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenCapacitorGuide}
              className="w-full px-4 py-4 flex items-center gap-3.5 text-left hover:bg-[#F7F8FA]"
            >
              <Smartphone className="w-5 h-5 text-[#00A884] shrink-0" />
              <div>
                <p className="text-[15.5px] text-[#00A884] font-medium">
                  Capacitor Android Build Guide
                </p>
                <p className="text-[13px] text-[#667781] mt-0.5">
                  View Android Studio & APK sync commands
                </p>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
