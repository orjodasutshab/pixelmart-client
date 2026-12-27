import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Loader2,
  MessageSquare,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ChatAttachmentView } from '../../components/ChatAttachmentView';
import { UserAvatar } from '../../components/ProductArtwork';
import { EmptyState } from '../../components/StateViews';
import { useApp } from '../../context/AppContext';
import { useRealtime } from '../../context/RealtimeContext';
import { apiRequest } from '../../lib/api';
import type { ChatMessage, ConversationSummary } from '../../types';

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const isToday =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  return isToday
    ? new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(d)
    : new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(d);
}

const ACCEPTED_TYPES = '.png,.jpg,.jpeg,.webp,.pdf,.zip,.txt,.md,.csv,.json';

export function MessagesPage() {
  const { user } = useApp();
  const { isOnline, subscribe, refreshSummary } = useRealtime();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeIdParam = searchParams.get('c') || '';

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeConv, setActiveConv] = useState<ConversationSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);

  const [draft, setDraft] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const activeConvIdRef = useRef('');
  const attemptedConvIdRef = useRef('');
  activeConvIdRef.current = activeConv?.id || '';

  const loadConversations = useCallback(async () => {
    try {
      const res = await apiRequest<{ conversations: ConversationSummary[] }>(
        '/api/messages/conversations'
      );
      setConversations(res.conversations || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load conversations.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadThread = useCallback(
    async (convId: string) => {
      setLoadingThread(true);
      try {
        const res = await apiRequest<{
          conversation: ConversationSummary;
          messages: ChatMessage[];
        }>(`/api/messages/conversations/${encodeURIComponent(convId)}`);
        setActiveConv(res.conversation);
        setMessages(res.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...res.conversation, unreadCount: 0 } : c))
        );
        void refreshSummary();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to open conversation.');
      } finally {
        setLoadingThread(false);
      }
    },
    [refreshSummary]
  );

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (activeIdParam && activeIdParam !== activeConv?.id && activeIdParam !== attemptedConvIdRef.current) {
      attemptedConvIdRef.current = activeIdParam;
      void loadThread(activeIdParam);
    } else if (!activeIdParam && !loadingList && conversations.length > 0 && !activeConv) {
      const firstId = conversations[0].id;
      setSearchParams({ c: firstId }, { replace: true });
    }
  }, [activeIdParam, loadingList, conversations, activeConv, loadThread, setSearchParams]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, activeConv?.id]);

  // Real-time WebSocket event subscription (idempotent deduplication by message ID)
  useEffect(() => {
    return subscribe((payload) => {
      if (payload.event === 'message:new') {
        const convId = payload.data?.conversationId as string | undefined;
        const incoming = payload.data?.message as ChatMessage | undefined;
        if (convId && incoming?.id && convId === activeConvIdRef.current) {
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
          if (incoming.senderId !== user?.id) {
            void apiRequest(`/api/messages/conversations/${encodeURIComponent(convId)}/read`, {
              method: 'POST',
            }).catch(() => {});
          }
        }
      } else if (payload.event === 'conversation:updated') {
        const updated = payload.data?.conversation as ConversationSummary | undefined;
        if (!updated?.id) return;
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === updated.id);
          const next = exists
            ? prev.map((c) =>
                c.id === updated.id
                  ? updated.id === activeConvIdRef.current
                    ? { ...updated, unreadCount: 0 }
                    : updated
                  : c
              )
            : [updated, ...prev];
          return next.sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
        });
      }
    });
  }, [subscribe, user?.id]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;
    const merged = [...files, ...picked].slice(0, 3);
    if (files.length + picked.length > 3) {
      toast.info('Maximum 3 attachments per message.');
    }
    for (const f of picked) {
      if (f.size > 10 * 1024 * 1024) {
        toast.error(`${f.name} exceeds the 10 MB attachment limit.`);
        return;
      }
    }
    setFiles(merged);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || sending) return;
    const text = draft.trim();
    if (!text && files.length === 0) return;

    setSending(true);
    try {
      let body: FormData | { text: string };
      if (files.length > 0) {
        const fd = new FormData();
        fd.append('text', text);
        for (const f of files) fd.append('files', f);
        body = fd;
      } else {
        body = { text };
      }
      const res = await apiRequest<{ message: ChatMessage; conversation: ConversationSummary }>(
        `/api/messages/conversations/${encodeURIComponent(activeConv.id)}/messages`,
        { method: 'POST', body }
      );
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      setConversations((prev) =>
        prev
          .map((c) => (c.id === res.conversation.id ? { ...res.conversation, unreadCount: 0 } : c))
          .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))
      );
      setDraft('');
      setFiles([]);
      void refreshSummary();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const otherOnline = useMemo(() => {
    if (!activeConv) return false;
    return isOnline(activeConv.otherUser.id) || activeConv.otherUser.online;
  }, [activeConv, isOnline]);

  return (
    <div className="bg-white border border-[#E4E6EB] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[620px] max-h-[calc(100vh-140px)]">
      {/* Conversation List */}
      <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E4E6EB] flex flex-col min-h-0">
        <div className="px-4 py-3.5 border-b border-[#E4E6EB] flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-[#111317]">Conversations</h2>
          <span className="font-mono text-xs text-[#666E80] tabular-nums">
            {conversations.length}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-[#F2F3F5]">
          {loadingList ? (
            <div className="p-8 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#666E80]" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center">
              <MessageSquare className="w-6 h-6 text-[#94A3B8] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#111317]">No messages yet</p>
              <p className="text-xs text-[#666E80] mt-1">
                Start a conversation from any product page using &ldquo;Message Seller&rdquo;.
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const selected = activeConv?.id === conv.id;
              const online = isOnline(conv.otherUser.id);
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSearchParams({ c: conv.id })}
                  className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors ${
                    selected ? 'bg-[#EEF0FF]/70' : 'hover:bg-[#FAFAFB]'
                  }`}
                >
                  <div className="relative shrink-0">
                    <UserAvatar src={conv.otherUser.photo} name={conv.otherUser.name} size="md" />
                    <span
                      title={online ? 'Online' : 'Offline'}
                      className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                        online ? 'bg-[#16A34A]' : 'bg-[#94A3B8]'
                      }`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 min-w-0">
                        <span className="text-sm font-semibold text-[#111317] truncate">
                          {conv.otherUser.name}
                        </span>
                        {conv.otherUser.isVerifiedSeller && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        )}
                      </span>
                      <span className="text-[10px] text-[#666E80] whitespace-nowrap shrink-0">
                        {formatMessageTime(conv.lastMessageAt)}
                      </span>
                    </div>
                    {conv.productName && (
                      <p className="text-[11px] font-medium text-[#5B21F6] truncate mt-0.5">
                        Re: {conv.productName}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p className="text-xs text-[#666E80] truncate">
                        {conv.lastMessage?.text || 'No messages yet'}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#5B21F6] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active Thread */}
      <section className="lg:col-span-8 flex flex-col min-h-0 bg-[#FAFAFB]">
        {!activeConv ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <EmptyState
              title="Select a conversation"
              description="Choose a buyer or seller thread on the left to read and reply in real time."
            />
          </div>
        ) : (
          <>
            <div className="px-5 py-3.5 bg-white border-b border-[#E4E6EB] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <UserAvatar
                    src={activeConv.otherUser.photo}
                    name={activeConv.otherUser.name}
                    size="md"
                  />
                  <span
                    className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                      otherOnline ? 'bg-[#16A34A]' : 'bg-[#94A3B8]'
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display text-sm font-semibold text-[#111317] truncate">
                      {activeConv.otherUser.name}
                    </h3>
                    {activeConv.otherUser.isVerifiedSeller && (
                      <BadgeCheck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#666E80]">
                    {otherOnline ? 'Online now' : 'Offline'} ·{' '}
                    <span className="capitalize">{activeConv.otherUser.role}</span>
                  </p>
                </div>
              </div>
              {activeConv.productId && (
                <Link
                  to={`/products/${activeConv.productId}`}
                  className="text-xs font-medium text-[#5B21F6] hover:underline truncate max-w-[180px]"
                >
                  {activeConv.productName || 'View Product'}
                </Link>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {loadingThread ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-[#5B21F6]" />
                </div>
              ) : messages.length === 0 ? (
                <p className="text-center text-xs text-[#666E80] py-12">
                  Send your first message below to start the conversation.
                </p>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isMine
                            ? 'bg-[#111317] text-white rounded-br-sm'
                            : 'bg-white border border-[#E4E6EB] text-[#111317] rounded-bl-sm'
                        }`}
                      >
                        {msg.text && <p className="whitespace-pre-wrap break-words">{msg.text}</p>}
                        {msg.attachments.map((att) => (
                          <ChatAttachmentView key={att.id} attachment={att} isMine={isMine} />
                        ))}
                      </div>
                      <span
                        title={new Date(msg.createdAt).toLocaleString()}
                        className="text-[10px] text-[#666E80] mt-1 px-1"
                      >
                        {formatMessageTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={(e) => void handleSend(e)}
              className="p-4 bg-white border-t border-[#E4E6EB] shrink-0 space-y-2.5"
            >
              {files.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {files.map((f, idx) => (
                    <span
                      key={`${f.name}_${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EEF0FF] text-[#4C1D95] text-xs font-medium"
                    >
                      <span className="truncate max-w-[160px]">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove ${f.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-end gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={ACCEPTED_TYPES}
                  onChange={handleFilePick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach image or file"
                  title="Attach PNG, JPG, WebP, PDF, ZIP, TXT, MD, CSV, or JSON"
                  className="h-10 w-10 rounded-lg border border-[#CFD4DC] flex items-center justify-center text-[#4B5262] hover:text-[#111317] hover:bg-[#F2F3F5] shrink-0"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <textarea
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend(e);
                    }
                  }}
                  placeholder="Write a message..."
                  className="flex-1 min-h-[40px] max-h-28 rounded-lg border border-[#CFD4DC] px-3.5 py-2 text-sm focus:border-[#5B21F6] focus:outline-none resize-none"
                />
                <button
                  type="submit"
                  disabled={sending || (!draft.trim() && files.length === 0)}
                  aria-label="Send message"
                  className="h-10 px-4 rounded-lg bg-[#111317] text-white text-sm font-medium hover:bg-[#5B21F6] disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">Send</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
