"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import Image from "next/image";
import { formatMessageTime, formatLastSeen, cn } from "@/lib/utils";
import { PinIcon } from "@/components/PinIcon";

interface ChatViewProps {
  conversationId: Id<"conversations">;
  onBack: () => void;
}

export function ChatView({ conversationId, onBack }: ChatViewProps) {
  const messages = useQuery(api.messages.list, { conversationId });
  const conversation = useQuery(api.conversations.get, { conversationId });
  const currentUser = useQuery(api.users.getCurrent);
  const meId = currentUser?._id;
  const typingUserIds = useQuery(api.typing.getForConversation, {
    conversationId,
  });
  const sendMessage = useMutation(api.messages.send);
  const deleteMessage = useMutation(api.messages.deleteMessage);
  const pinMessage = useMutation(api.messages.pinMessage);
  const markRead = useMutation(api.unread.markRead);
  const setTyping = useMutation(api.typing.set);
  const clearTyping = useMutation(api.typing.clear);
  const toggleReaction = useMutation(api.reactions.toggle);
  const messageIds = messages?.map((m) => m._id) ?? [];
  const reactionsData = useQuery(
    api.reactions.getForMessages,
    meId && messageIds.length > 0 ? { messageIds, currentUserId: meId } : "skip"
  );
  const lastReadMap = useQuery(api.unread.getLastReadForConversation, { conversationId }) ?? {};
  const [input, setInput] = useState("");
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [showNewMessagesButton, setShowNewMessagesButton] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [pendingRetryContent, setPendingRetryContent] = useState<string | null>(null);
  const [reactionOpenForMessage, setReactionOpenForMessage] = useState<Id<"messages"> | null>(null);
  const [messageMenuOpenId, setMessageMenuOpenId] = useState<Id<"messages"> | null>(null);
  const messageMenuRef = useRef<HTMLDivElement | null>(null);
  const [showMembersPanel, setShowMembersPanel] = useState(false);
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [addMembersSearch, setAddMembersSearch] = useState("");
  const [selectedToAdd, setSelectedToAdd] = useState<Set<Id<"users">>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reactionPickerContainerRef = useRef<HTMLDivElement | null>(null);
  const emojiPickerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
  const EMOJI_PICKER_LIST = [
    "😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😇", "🙂", "😉", "😍", "🥰", "😘", "😗", "😋", "😛", "😜", "🤪", "😝",
    "👍", "👎", "👏", "🙌", "👋", "🤝", "🙏", "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞",
    "🔥", "⭐", "✨", "💫", "🌟", "🎉", "🎊", "🎈", "💯", "✅", "❌", "❗", "❓", "💬", "👀", "🙈", "🙉", "🙊",
  ];
  const isGroup = conversation && (conversation.participantIds.length > 2 || (conversation as { participantKey?: string }).participantKey?.startsWith("group:"));
  const otherParticipantId = conversation?.participantIds.find(
    (id: Id<"users">) => id !== meId
  );
  const onlineUserIds = useQuery(api.presence.listOnlineUserIds) ?? [];
  const lastSeenMap = useQuery(
    api.presence.getLastSeenForUsers,
    !isGroup && otherParticipantId ? { userIds: [otherParticipantId] } : "skip"
  ) ?? {};
  const users = useQuery(api.users.listOthers);
  const participants = useQuery(
    api.conversations.getParticipants,
    isGroup ? { conversationId } : "skip"
  );
  const addMembersMutation = useMutation(api.conversations.addMembers);
  type UserDoc = { _id: Id<"users">; name: string; imageUrl?: string };
  const participantIdsSet = new Set(conversation?.participantIds ?? []);
  const usersNotInGroup = (users as UserDoc[] | undefined) ?? [];
  const usersNotInGroupFiltered = usersNotInGroup
    .filter((u) => !participantIdsSet.has(u._id))
    .filter(
      (u) =>
        !addMembersSearch.trim() ||
        u.name.toLowerCase().includes(addMembersSearch.toLowerCase())
    );
  const otherUserResolved =
    otherParticipantId &&
    (users as UserDoc[] | undefined)?.find((u) => u._id === otherParticipantId);
  const otherName = otherUserResolved?.name ?? "Unknown";
  const otherImageUrl = otherUserResolved?.imageUrl;
  const groupTitle = isGroup && conversation
    ? ((conversation as { name?: string }).name?.trim() || `Group (${conversation.participantIds.length})`)
    : null;
  const typingNames =
    typingUserIds?.length && users
      ? typingUserIds
          .filter((id: Id<"users">) => id !== meId)
          .map((id: Id<"users">) => (users as UserDoc[]).find((u) => u._id === id)?.name ?? "Someone")
      : [];

  useEffect(() => {
    markRead({ conversationId });
  }, [conversationId, markRead]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!reactionOpenForMessage) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        reactionPickerContainerRef.current &&
        !reactionPickerContainerRef.current.contains(e.target as Node)
      ) {
        setReactionOpenForMessage(null);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [reactionOpenForMessage]);

  useEffect(() => {
    if (!messageMenuOpenId) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        messageMenuRef.current &&
        !messageMenuRef.current.contains(e.target as Node)
      ) {
        setMessageMenuOpenId(null);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [messageMenuOpenId]);

  useEffect(() => {
    if (!showEmojiPicker) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(e.target as Node)
      ) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [showEmojiPicker]);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    setIsAtBottom(true);
    setShowNewMessagesButton(false);
  }, []);

  useEffect(() => {
    if (isAtBottom && messages && messages.length) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages?.length, isAtBottom]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const atBottom = scrollHeight - scrollTop - clientHeight < 80;
      setIsAtBottom(atBottom);
      if (atBottom) setShowNewMessagesButton(false);
      else if (messages && messages.length)
        setShowNewMessagesButton(true);
    };
    el.addEventListener("scroll", handleScroll);
    return () => el.removeEventListener("scroll", handleScroll);
  }, [messages?.length]);

  async function handleSend() {
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput("");
    setSendError(null);
    clearTyping({ conversationId });
    try {
      await sendMessage({ conversationId, content: trimmed });
      setPendingRetryContent(null);
      scrollToBottom();
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Failed to send");
      setPendingRetryContent(trimmed);
    }
  }

  async function handleRetry() {
    if (!pendingRetryContent) return;
    setSendError(null);
    try {
      await sendMessage({ conversationId, content: pendingRetryContent });
      setPendingRetryContent(null);
      scrollToBottom();
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Failed to send");
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleInputChange(value: string) {
    setInput(value);
    setTyping({ conversationId });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      clearTyping({ conversationId });
      typingTimeoutRef.current = null;
    }, 2000);
  }

  function insertEmoji(emoji: string) {
    const textarea = inputRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newValue = input.slice(0, start) + emoji + input.slice(end);
      setInput(newValue);
      setTimeout(() => {
        textarea.focus();
        const pos = start + emoji.length;
        textarea.setSelectionRange(pos, pos);
      }, 0);
    } else {
      setInput((prev) => prev + emoji);
    }
  }

  return (
    <div className="relative flex h-full flex-col bg-[var(--clay-bg)]">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[var(--clay-border)] bg-[var(--clay-surface)] px-3 shadow-[var(--clay-shadow-sm)] md:px-4">
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl p-1.5 cursor-pointer text-stone-500 transition hover:bg-[var(--clay-surface-hover)] hover:text-stone-700 hover:shadow-[var(--clay-inset)] md:hidden"
          aria-label="Back to conversations"
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-2xl bg-stone-200 shadow-[var(--clay-inset)]">
          {isGroup ? (
            <span className="flex h-full items-center justify-center text-sm font-semibold text-emerald-600">
              {(groupTitle ?? "G").charAt(0).toUpperCase()}
            </span>
          ) : otherImageUrl ? (
            <Image src={otherImageUrl} alt={otherName} fill className="object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-sm font-semibold text-emerald-600">
              {otherName.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <span className="truncate font-medium text-[var(--clay-text)]">
            {isGroup ? groupTitle : otherName}
          </span>
          {!isGroup && otherParticipantId && (
            <p className="truncate text-xs text-[var(--clay-text-muted)]">
              {(() => {
                const lastSeenAt = lastSeenMap[otherParticipantId];
                const isOnline = onlineUserIds.includes(otherParticipantId);
                if (lastSeenAt != null) return formatLastSeen(lastSeenAt, isOnline);
                if (isOnline) return "Online";
                return "Last seen recently";
              })()}
            </p>
          )}
          {isGroup && conversation && (
            <span className="ml-2 text-xs text-[var(--clay-text-muted)]">
              {conversation.participantIds.length} members
            </span>
          )}
        </div>
        {isGroup && (
          <button
            type="button"
            onClick={() => setShowMembersPanel(true)}
            className="shrink-0 rounded-xl p-1.5 cursor-pointer text-stone-500 transition hover:bg-[var(--clay-surface-hover)] hover:text-stone-700 hover:shadow-[var(--clay-inset)]"
            aria-label="See members"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </button>
        )}
      </header>

      {/* Group members panel */}
      {isGroup && showMembersPanel && (
        <div className="absolute inset-0 z-20 flex flex-col bg-[var(--clay-surface)]">
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--clay-border)] bg-[var(--clay-surface)] px-3 shadow-[var(--clay-shadow-sm)]">
            <button
              type="button"
              onClick={() => {
                if (showAddMembers) {
                  setShowAddMembers(false);
                  setSelectedToAdd(new Set());
                  setAddMembersSearch("");
                } else {
                  setShowMembersPanel(false);
                }
              }}
              className="rounded-xl p-1.5 cursor-pointer text-stone-500 transition hover:bg-[var(--clay-surface-hover)] hover:text-stone-700 hover:shadow-[var(--clay-inset)]"
              aria-label="Back"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <span className="font-medium text-[var(--clay-text)]">
              {showAddMembers ? "Add members" : "Members"}
            </span>
            {!showAddMembers ? (
              <button
                type="button"
                onClick={() => setShowAddMembers(true)}
                className="rounded-xl px-3 py-1.5 cursor-pointer text-sm font-medium text-emerald-600 transition hover:bg-[var(--clay-accent-soft)]"
              >
                Add
              </button>
            ) : (
              <span className="w-10" />
            )}
          </div>
          <div className="flex-1 overflow-y-auto bg-[var(--clay-bg)]">
            {!showAddMembers ? (
              <ul className="py-2">
                {(participants ?? []).map((p: UserDoc) => (
                  <li key={p._id} className="flex items-center gap-3 px-4 py-3">
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-2xl bg-stone-200 shadow-[var(--clay-inset)]">
                      {p.imageUrl ? (
                        <Image src={p.imageUrl} alt={p.name} fill className="object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-lg font-semibold text-emerald-600">
                          {p.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <span className="font-medium text-[var(--clay-text)]">{p.name}</span>
                    {p._id === meId && <span className="text-xs text-[var(--clay-text-muted)]">(you)</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <div className="border-b border-[var(--clay-border)] bg-[var(--clay-surface)] p-2">
                  <input
                    type="search"
                    placeholder="Search by name..."
                    value={addMembersSearch}
                    onChange={(e) => setAddMembersSearch(e.target.value)}
                    className="w-full rounded-2xl border border-[var(--clay-border)] bg-[var(--clay-bg)] px-3 py-2.5 text-sm text-[var(--clay-text)] shadow-[var(--clay-inset)] placeholder-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                {selectedToAdd.size > 0 && (
                  <div className="border-b border-[var(--clay-border)] bg-[var(--clay-surface)] p-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await addMembersMutation({ conversationId, userIds: Array.from(selectedToAdd) });
                          setShowAddMembers(false);
                          setSelectedToAdd(new Set());
                        } catch (e) {
                          console.error(e);
                        }
                      }}
                      className="w-full cursor-pointer rounded-2xl bg-emerald-500 py-2.5 text-sm font-medium text-white shadow-[var(--clay-shadow-sm)] transition hover:bg-emerald-600"
                    >
                      Add {selectedToAdd.size} member{selectedToAdd.size !== 1 ? "s" : ""}
                    </button>
                  </div>
                )}
                {usersNotInGroupFiltered.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-[var(--clay-text-muted)]">
                    No other users to add, or none match your search.
                  </p>
                ) : (
                  <ul className="py-2">
                    {usersNotInGroupFiltered.map((u: UserDoc) => {
                      const selected = selectedToAdd.has(u._id);
                      return (
                        <li key={u._id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedToAdd((prev) => {
                                const next = new Set(prev);
                                if (next.has(u._id)) next.delete(u._id);
                                else next.add(u._id);
                                return next;
                              });
                            }}
                            className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition hover:bg-[var(--clay-surface-hover)]"
                          >
                            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-2xl bg-stone-200 shadow-[var(--clay-inset)]">
                              {u.imageUrl ? (
                                <Image src={u.imageUrl} alt={u.name} fill className="object-cover" />
                              ) : (
                                <span className="flex h-full items-center justify-center text-lg font-semibold text-emerald-600">
                                  {u.name.charAt(0).toUpperCase()}
                                </span>
                              )}
                            </div>
                            <span className="flex-1 font-medium text-[var(--clay-text)]">{u.name}</span>
                            {selected && <span className="text-emerald-600">✓</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <div className="relative flex-1 overflow-hidden">
        <div
          ref={scrollRef}
          className="h-full overflow-y-auto bg-[var(--clay-bg)] px-3 py-4 md:px-4"
        >
          {messages === undefined ? (
            <div className="flex justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-stone-300 border-t-emerald-500" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-full items-center justify-center py-8 text-center text-sm text-[var(--clay-text-muted)]">
              No messages yet. Say hello!
            </div>
          ) : (
            <div className="space-y-4">
              {(() => {
                const pinnedId = (conversation as { pinnedMessageId?: Id<"messages"> })?.pinnedMessageId;
                const pinnedMsg = pinnedId ? messages.find((m: { _id: Id<"messages"> }) => m._id === pinnedId) : null;
                return (
                  <>
                    {pinnedMsg && (
                      <div className="flex items-center gap-2 rounded-xl border border-[var(--clay-border)] bg-[var(--clay-surface)] px-3 py-2.5 shadow-[var(--clay-shadow-sm)]">
                        <PinIcon className="h-4 w-4 shrink-0 text-stone-500" size={16} />
                        <span className="min-w-0 flex-1 truncate text-sm text-[var(--clay-text)]">
                          {pinnedMsg.deleted ? "This message was deleted" : pinnedMsg.content}
                        </span>
                        <span className="shrink-0 text-xs text-[var(--clay-text-muted)]">
                          {formatMessageTime(pinnedMsg.createdAt)}
                        </span>
                        <svg className="h-4 w-4 shrink-0 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    )}
                    {messages.map((msg: { _id: Id<"messages">; senderId: Id<"users">; content: string; deleted: boolean; createdAt: number }) => {
                const isMe = msg.senderId === meId;
                const isPinned = (conversation as { pinnedMessageId?: Id<"messages"> })?.pinnedMessageId === msg._id;
                const otherUserIds = conversation?.participantIds.filter((id: Id<"users">) => id !== meId) ?? [];
                const isSeen = isMe && otherUserIds.length > 0 && otherUserIds.every((id: Id<"users">) => (lastReadMap[id] ?? 0) >= msg.createdAt);
                const countsEntry = reactionsData?.countsPerMessage?.find((c: { messageId: string }) => c.messageId === msg._id);
                const myEntry = reactionsData?.myReactionsPerMessage?.find((m: { messageId: string }) => m.messageId === msg._id);
                const countItems = countsEntry?.items ?? [];
                const myReacts = myEntry?.emojis ?? [];
                const countByEmoji: Record<string, number> = {};
                countItems.forEach((item: { emoji: string; count: number }) => { countByEmoji[item.emoji] = item.count; });
                const hasAnyReactions = countItems.length > 0;
                const showReactionPicker = reactionOpenForMessage === msg._id;
                return (
                  <div
                    key={msg._id}
                    className={cn(
                      "group flex flex-col",
                      isMe ? "items-end" : "items-start"
                    )}
                  >
                    {/* Row: reaction picker at inner end – left of sent (green) bubble, right of received (grey) bubble */}
                    <div className={cn("flex max-w-[85%] min-w-0 items-end gap-1", isMe ? "flex-row-reverse" : "flex-row")}>
                      {isMe && !msg.deleted && (
                        <div className="relative shrink-0 order-3" ref={messageMenuOpenId === msg._id ? messageMenuRef : undefined}>
                          <button
                            type="button"
                            onClick={() => setMessageMenuOpenId((id) => (id === msg._id ? null : msg._id))}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-stone-400 opacity-0 transition hover:bg-[var(--clay-surface-hover)] hover:text-stone-700 hover:shadow-[var(--clay-inset)] group-hover:opacity-100"
                            aria-label="Message options"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {messageMenuOpenId === msg._id && (
                            <div className="absolute right-0 top-full z-50 mt-1 min-w-44 rounded-xl border border-[var(--clay-border)] bg-[var(--clay-surface)] py-1 shadow-[var(--clay-shadow)]">
                              <button
                                type="button"
                                className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm text-[var(--clay-text)] transition hover:bg-[var(--clay-surface-hover)]"
                                onClick={() => {
                                  pinMessage({ messageId: msg._id });
                                  setMessageMenuOpenId(null);
                                }}
                              >
                                <PinIcon className="h-4 w-4 shrink-0 text-stone-500" size={16} />
                                {isPinned ? "Unpin message" : "Pin message"}
                              </button>
                              <button
                                type="button"
                                className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50"
                                onClick={async () => {
                                  if (!window.confirm("Delete this message?")) return;
                                  await deleteMessage({ messageId: msg._id });
                                  setMessageMenuOpenId(null);
                                }}
                              >
                                <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                Delete message
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      <div
                        className="flex shrink-0 items-center gap-0.5 order-2"
                        ref={showReactionPicker ? reactionPickerContainerRef : undefined}
                      >
                        {showReactionPicker && (
                          <div className="flex items-center gap-0.5 rounded-2xl bg-[var(--clay-surface)] px-2 py-1.5 shadow-[var(--clay-shadow)] ring-1 ring-[var(--clay-border)]">
                            {REACTION_EMOJIS.map((emoji) => {
                              const isMine = myReacts.includes(emoji);
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => {
                                    toggleReaction({ messageId: msg._id, emoji });
                                    setReactionOpenForMessage(null);
                                  }}
                                  className={cn(
                                    "cursor-pointer rounded-xl p-1.5 text-lg transition hover:bg-[var(--clay-surface-hover)] hover:shadow-[var(--clay-inset)]",
                                    isMine ? "bg-[var(--clay-accent-soft)]" : ""
                                  )}
                                  title={emoji}
                                >
                                  {emoji}
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              className="ml-0.5 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[var(--clay-surface-hover)] text-stone-500 shadow-[var(--clay-inset)] transition hover:text-stone-700"
                              aria-label="More reactions"
                            >
                              <span className="text-sm leading-none">+</span>
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setReactionOpenForMessage(showReactionPicker ? null : msg._id)}
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--clay-border)] bg-[var(--clay-surface)] text-stone-500 opacity-0 shadow-[var(--clay-shadow-sm)] transition hover:border-emerald-400 hover:bg-[var(--clay-accent-soft)] hover:text-emerald-600 group-hover:opacity-100"
                          aria-label="Add reaction"
                        >
                          <span className="text-base">😊</span>
                        </button>
                      </div>
                      <div
                        className={cn(
                          "min-w-0 px-4 py-2 shadow-[var(--clay-shadow-sm)] order-1",
                          isMe ? "chat-bubble-me bg-emerald-500 text-white" : "chat-bubble-other border border-[var(--clay-border)] bg-[var(--clay-surface)] text-[var(--clay-text)]"
                        )}
                      >
                        <div className="flex items-end justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            {msg.deleted ? (
                              <span className="italic text-slate-500">
                                This message was deleted
                              </span>
                            ) : (
                              <p className="whitespace-pre-wrap break-words text-left text-[15px] leading-snug">
                                {msg.content}
                              </p>
                            )}
                          </div>
                          <span className={cn("shrink-0 text-xs", isMe ? "text-emerald-100" : "text-[var(--clay-text-muted)]")}>
                            {formatMessageTime(msg.createdAt)}
                          </span>
                          {isMe && !msg.deleted && (
                            <span className={cn("shrink-0", isSeen ? "text-blue-400" : "text-white")} aria-label={isSeen ? "Seen" : "Delivered"}>
                              <svg className="h-3.5 w-3.5" viewBox="0 0 16 11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 5.5l3 3 5-6" />
                                <path d="M6 5.5l3 3 5-6" />
                              </svg>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Reactions on top of bubble, slightly overlapping bottom – visible, a little lower */}
                    {hasAnyReactions && (
                      <div className={cn("-mt-1.5 relative z-10 flex flex-wrap gap-1", isMe ? "justify-end" : "justify-start")}>
                        {countItems.map((item: { emoji: string; count: number }) => (
                          <span
                            key={item.emoji}
                            className="cursor-default text-lg leading-none"
                            title={`${item.emoji} ${item.count}`}
                          >
                            {item.emoji}
                            {item.count > 1 && <span className="ml-0.5 text-xs text-[var(--clay-text-muted)]">{item.count}</span>}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
                  </>
                );
              })()}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        {showNewMessagesButton && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={scrollToBottom}
            aria-label="Scroll to new messages"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-emerald-500 text-white shadow-[var(--clay-shadow)] hover:bg-emerald-600"
          >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {typingNames.length > 0 && (
        <p className="px-4 pb-1 text-sm text-[var(--clay-text-muted)]">
          {typingNames.join(", ")} typing...
        </p>
      )}

      {sendError && (
        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 shadow-[var(--clay-inset)]">
          <span>{sendError}</span>
          <button
            type="button"
            onClick={handleRetry}
            className="cursor-pointer rounded-xl bg-red-500 px-3 py-1.5 font-medium text-white shadow-[var(--clay-shadow-sm)] hover:bg-red-600"
          >
            Retry
          </button>
        </div>
      )}

      <div className="shrink-0 border-t border-[var(--clay-border)] bg-[var(--clay-surface)] p-3 shadow-[var(--clay-shadow-sm)] md:p-4">
        <div ref={emojiPickerRef} className="relative flex gap-2">
          <button
            type="button"
            onClick={() => setShowEmojiPicker((prev) => !prev)}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[var(--clay-border)] bg-[var(--clay-bg)] text-stone-500 shadow-[var(--clay-inset)] transition hover:bg-[var(--clay-surface-hover)] hover:text-stone-700"
            aria-label="Insert emoji"
          >
            <span className="text-xl">😊</span>
          </button>
          {showEmojiPicker && (
            <div className="absolute bottom-full left-0 z-50 mb-1 max-h-64 w-72 overflow-y-auto rounded-2xl border border-[var(--clay-border)] bg-[var(--clay-surface)] p-2 shadow-[var(--clay-shadow)]">
              <div className="grid grid-cols-8 gap-1">
                {EMOJI_PICKER_LIST.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => insertEmoji(emoji)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-lg transition hover:bg-[var(--clay-surface-hover)]"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            className="min-h-11 flex-1 resize-none rounded-2xl border border-[var(--clay-border)] bg-[var(--clay-bg)] px-4 py-2.5 text-[var(--clay-text)] shadow-[var(--clay-inset)] placeholder-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!input.trim()}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-[var(--clay-shadow-sm)] transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-emerald-500"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
