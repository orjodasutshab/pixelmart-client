import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  LifeBuoy,
  Loader2,
  Mail,
  Paperclip,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ChatAttachmentView } from '../../components/ChatAttachmentView';
import { EmptyState } from '../../components/StateViews';
import { useApp } from '../../context/AppContext';
import { useRealtime } from '../../context/RealtimeContext';
import { apiRequest, formatDate } from '../../lib/api';
import type {
  ChatMessage,
  EmailLogEntry,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
  SupportTicketSummary,
} from '../../types';

const STATUS_STYLES: Record<SupportTicketStatus, string> = {
  open: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  in_progress: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  resolved: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  closed: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
};

const ACCEPTED_TYPES = '.png,.jpg,.jpeg,.webp,.pdf,.zip,.txt,.md,.csv,.json';

export function SupportPage({ adminMode = false }: { adminMode?: boolean }) {
  const { user } = useApp();
  const { subscribe, refreshSummary, isOnline } = useRealtime();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeIdParam = searchParams.get('t') || '';

  const [adminTab, setAdminTab] = useState<'tickets' | 'emails'>('tickets');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTicket, setActiveTicket] = useState<SupportTicketSummary | null>(null);
  const [loadingTicket, setLoadingTicket] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newCategory, setNewCategory] = useState<SupportTicketCategory>('order');
  const [newPriority, setNewPriority] = useState<SupportTicketPriority>('normal');
  const [newMessage, setNewMessage] = useState('');
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [creating, setCreating] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const [replying, setReplying] = useState(false);

  const [emailConfigured, setEmailConfigured] = useState(false);
  const [emailLogs, setEmailLogs] = useState<EmailLogEntry[]>([]);
  const [loadingEmails, setLoadingEmails] = useState(false);

  const replyFileRef = useRef<HTMLInputElement | null>(null);
  const createFileRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const activeIdRef = useRef('');
  const attemptedTicketIdRef = useRef('');
  activeIdRef.current = activeTicket?.id || '';

  useEffect(() => {
    if (!createOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !creating) setCreateOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [createOpen, creating]);

  const loadTickets = useCallback(async () => {
    try {
      const qs = statusFilter !== 'all' ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const res = await apiRequest<{ tickets: SupportTicketSummary[] }>(`/api/support/tickets${qs}`);
      setTickets(res.tickets || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load support tickets.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const loadTicketDetail = useCallback(
    async (ticketId: string) => {
      setLoadingTicket(true);
      try {
        const res = await apiRequest<{ ticket: SupportTicketSummary }>(
          `/api/support/tickets/${encodeURIComponent(ticketId)}`
        );
        setActiveTicket(res.ticket);
        setTickets((prev) =>
          prev.map((t) => (t.id === ticketId ? { ...res.ticket, unreadCount: 0 } : t))
        );
        void refreshSummary();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to open support ticket.');
      } finally {
        setLoadingTicket(false);
      }
    },
    [refreshSummary]
  );

  const loadEmailLogs = useCallback(async () => {
    if (!adminMode) return;
    setLoadingEmails(true);
    try {
      const res = await apiRequest<{ configured: boolean; logs: EmailLogEntry[] }>(
        '/api/admin/email-logs'
      );
      setEmailConfigured(Boolean(res.configured));
      setEmailLogs(res.logs || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load email logs.');
    } finally {
      setLoadingEmails(false);
    }
  }, [adminMode]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    if (adminMode && adminTab === 'emails') {
      void loadEmailLogs();
    }
  }, [adminMode, adminTab, loadEmailLogs]);

  useEffect(() => {
    if (activeIdParam && activeIdParam !== activeTicket?.id && activeIdParam !== attemptedTicketIdRef.current) {
      attemptedTicketIdRef.current = activeIdParam;
      void loadTicketDetail(activeIdParam);
    }
  }, [activeIdParam, activeTicket?.id, loadTicketDetail]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeTicket?.messages?.length]);

  useEffect(() => {
    return subscribe((payload) => {
      if (payload.event === 'support:created') {
        void loadTickets();
      } else if (payload.event === 'support:reply') {
        const tid = payload.data?.ticketId as string | undefined;
        const reply = payload.data?.reply as ChatMessage | undefined;
        const status = payload.data?.status as SupportTicketStatus | undefined;
        if (tid && reply?.id && tid === activeIdRef.current) {
          setActiveTicket((prev) => {
            if (!prev || prev.id !== tid) return prev;
            const current = prev.messages || [];
            if (current.some((m) => m.id === reply.id)) return prev;
            return {
              ...prev,
              status: status || prev.status,
              messages: [...current, reply],
              updatedAt: reply.createdAt,
            };
          });
        }
        void loadTickets();
      } else if (payload.event === 'support:status') {
        const tid = payload.data?.ticketId as string | undefined;
        const status = payload.data?.status as SupportTicketStatus | undefined;
        if (tid && status) {
          setActiveTicket((prev) => (prev && prev.id === tid ? { ...prev, status } : prev));
          setTickets((prev) => prev.map((t) => (t.id === tid ? { ...t, status } : t)));
        }
      }
    });
  }, [subscribe, loadTickets]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      let body: FormData | Record<string, string>;
      if (newFiles.length > 0) {
        const fd = new FormData();
        fd.append('subject', newSubject.trim());
        fd.append('category', newCategory);
        fd.append('priority', newPriority);
        fd.append('message', newMessage.trim());
        for (const f of newFiles) fd.append('files', f);
        body = fd;
      } else {
        body = {
          subject: newSubject.trim(),
          category: newCategory,
          priority: newPriority,
          message: newMessage.trim(),
        };
      }
      const res = await apiRequest<{ ticket: SupportTicketSummary }>('/api/support/tickets', {
        method: 'POST',
        body,
      });
      toast.success(`Support ticket ${res.ticket.ticketNumber} created.`);
      setCreateOpen(false);
      setNewSubject('');
      setNewMessage('');
      setNewFiles([]);
      setTickets((prev) => [res.ticket, ...prev]);
      setActiveTicket(res.ticket);
      setSearchParams({ t: res.ticket.id });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create ticket.');
    } finally {
      setCreating(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || replying) return;
    const text = replyText.trim();
    if (!text && replyFiles.length === 0) return;
    setReplying(true);
    try {
      let body: FormData | { text: string };
      if (replyFiles.length > 0) {
        const fd = new FormData();
        fd.append('text', text);
        for (const f of replyFiles) fd.append('files', f);
        body = fd;
      } else {
        body = { text };
      }
      const res = await apiRequest<{ ticket: SupportTicketSummary; reply: ChatMessage }>(
        `/api/support/tickets/${encodeURIComponent(activeTicket.id)}/replies`,
        { method: 'POST', body }
      );
      setActiveTicket(res.ticket);
      setTickets((prev) =>
        prev.map((t) => (t.id === res.ticket.id ? { ...res.ticket, unreadCount: 0 } : t))
      );
      setReplyText('');
      setReplyFiles([]);
      void refreshSummary();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send reply.');
    } finally {
      setReplying(false);
    }
  };

  const handleStatusChange = async (status: SupportTicketStatus) => {
    if (!activeTicket) return;
    try {
      const res = await apiRequest<{ ticket: SupportTicketSummary }>(
        `/api/support/tickets/${encodeURIComponent(activeTicket.id)}/status`,
        { method: 'PATCH', body: { status } }
      );
      setActiveTicket(res.ticket);
      setTickets((prev) => prev.map((t) => (t.id === res.ticket.id ? res.ticket : t)));
      toast.success(`Ticket marked ${status.replace('_', ' ')}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const pickFiles = (
    e: React.ChangeEvent<HTMLInputElement>,
    current: File[],
    setter: React.Dispatch<React.SetStateAction<File[]>>
  ) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;
    for (const f of picked) {
      if (f.size > 10 * 1024 * 1024) {
        toast.error(`${f.name} exceeds the 10 MB limit.`);
        return;
      }
    }
    setter([...current, ...picked].slice(0, 3));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {adminMode ? (
            <>
              <button
                type="button"
                onClick={() => setAdminTab('tickets')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border transition-colors ${
                  adminTab === 'tickets'
                    ? 'bg-[#111317] text-white border-[#111317]'
                    : 'bg-white text-[#4B5262] border-[#E4E6EB] hover:bg-[#F2F3F5]'
                }`}
              >
                <LifeBuoy className="w-3.5 h-3.5" />
                Support Tickets
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('emails')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border transition-colors ${
                  adminTab === 'emails'
                    ? 'bg-[#111317] text-white border-[#111317]'
                    : 'bg-white text-[#4B5262] border-[#E4E6EB] hover:bg-[#F2F3F5]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                Email Notification Logs
              </button>
            </>
          ) : (
            <p className="text-sm text-[#4B5262]">
              Private support threads visible only to you and PixelMart administrators.
            </p>
          )}
        </div>

        {!adminMode && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#111317] rounded-md hover:bg-[#5B21F6] transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Support Ticket
          </button>
        )}
      </div>

      {adminMode && adminTab === 'emails' ? (
        <div className="bg-white border border-[#E4E6EB] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E6EB] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#111317]">
                Transactional Email Dispatch Log
              </h2>
              <p className="text-xs text-[#666E80] mt-0.5">
                {emailConfigured
                  ? 'Resend email delivery is configured and active.'
                  : 'Email delivery is currently paused — configure RESEND_API_KEY and EMAIL_FROM on the server to send live emails.'}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${
                emailConfigured
                  ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                  : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
              }`}
            >
              {emailConfigured ? 'Provider Active (Resend)' : 'Not Configured'}
            </span>
          </div>
          {loadingEmails ? (
            <div className="p-10 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#666E80]" />
            </div>
          ) : emailLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#666E80]">
              No email notifications have been recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-medium">Recipient</th>
                    <th className="text-left px-4 py-2.5 font-medium">Subject</th>
                    <th className="text-left px-4 py-2.5 font-medium">Type</th>
                    <th className="text-left px-4 py-2.5 font-medium">Status</th>
                    <th className="text-left px-4 py-2.5 font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F3F5]">
                  {emailLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FAFAFB]">
                      <td className="px-4 py-3 text-xs font-mono text-[#111317]">{log.toEmail}</td>
                      <td className="px-4 py-3 text-xs text-[#111317]">{log.subject}</td>
                      <td className="px-4 py-3 text-xs text-[#666E80] capitalize">
                        {log.category.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded-full border ${
                            log.status === 'sent'
                              ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                              : log.status === 'failed'
                                ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                                : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                          }`}
                        >
                          {log.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#666E80] whitespace-nowrap">
                        {formatDate(log.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px] max-h-[calc(100vh-190px)]">
          {/* Ticket List */}
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E4E6EB] flex flex-col min-h-0">
            <div className="px-4 py-3 border-b border-[#E4E6EB] flex items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold text-[#111317]">Tickets</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter tickets by status"
                className="text-xs border border-[#CFD4DC] rounded-md px-2 py-1 bg-white"
              >
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#F2F3F5]">
              {loading ? (
                <div className="p-8 flex justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-[#666E80]" />
                </div>
              ) : tickets.length === 0 ? (
                <div className="p-6 text-center">
                  <LifeBuoy className="w-6 h-6 text-[#94A3B8] mx-auto mb-2" />
                  <p className="text-sm font-medium text-[#111317]">No support tickets</p>
                  <p className="text-xs text-[#666E80] mt-1">
                    {adminMode
                      ? 'Submitted tickets from buyers and sellers appear here.'
                      : 'Open a ticket anytime you need help with an order, payout, or product.'}
                  </p>
                </div>
              ) : (
                tickets.map((t) => {
                  const selected = activeTicket?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSearchParams({ t: t.id })}
                      className={`w-full text-left px-4 py-3.5 transition-colors ${
                        selected ? 'bg-[#EEF0FF]/70' : 'hover:bg-[#FAFAFB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#666E80]">
                          {t.ticketNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border capitalize ${STATUS_STYLES[t.status]}`}
                        >
                          {t.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#111317] truncate mt-1">
                        {t.subject}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span className="text-xs text-[#666E80] truncate">
                          {adminMode ? `${t.userName} (${t.userRole})` : t.category}
                        </span>
                        {t.unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#5B21F6] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {t.unreadCount}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Ticket Detail */}
          <section className="lg:col-span-8 flex flex-col min-h-0 bg-[#FAFAFB]">
            {!activeTicket ? (
              <div className="flex-1 flex items-center justify-center p-6">
                <EmptyState
                  title="Select a ticket"
                  description="Choose a support thread to view messages, attachments, and reply securely."
                />
              </div>
            ) : (
              <>
                <div className="px-5 py-3.5 bg-white border-b border-[#E4E6EB] flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-[#666E80]">
                        {activeTicket.ticketNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border capitalize ${STATUS_STYLES[activeTicket.status]}`}
                      >
                        {activeTicket.status.replace('_', ' ')}
                      </span>
                      <span className="text-[11px] text-[#666E80] capitalize">
                        Priority: {activeTicket.priority}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-semibold text-[#111317] truncate mt-0.5">
                      {activeTicket.subject}
                    </h3>
                    {adminMode && (
                      <p className="text-xs text-[#666E80] mt-0.5">
                        {isOnline(activeTicket.userId) ? 'Online · ' : 'Offline · '}
                        {activeTicket.userName} ({activeTicket.userEmail})
                      </p>
                    )}
                  </div>

                  {adminMode ? (
                    <select
                      value={activeTicket.status}
                      onChange={(e) => void handleStatusChange(e.target.value as SupportTicketStatus)}
                      className="text-xs border border-[#CFD4DC] rounded-md px-2.5 py-1.5 bg-white font-medium"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        void handleStatusChange(
                          activeTicket.status === 'closed' ? 'open' : 'closed'
                        )
                      }
                      className="text-xs font-semibold px-3 py-1.5 border border-[#CFD4DC] rounded-md bg-white hover:bg-[#F2F3F5]"
                    >
                      {activeTicket.status === 'closed' ? 'Reopen Ticket' : 'Close Ticket'}
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {loadingTicket ? (
                    <div className="py-12 flex justify-center">
                      <Loader2 className="w-5 h-5 animate-spin text-[#5B21F6]" />
                    </div>
                  ) : (
                    (activeTicket.messages || []).map((msg) => {
                      const isMine = msg.senderId === user?.id;
                      const isAdminMsg = msg.senderRole === 'admin';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <span className="text-[10px] font-medium text-[#666E80] mb-1 px-1">
                            {msg.senderName}
                          </span>
                          <div
                            className={`max-w-[84%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                              isMine
                                ? 'bg-[#111317] text-white rounded-br-sm'
                                : isAdminMsg
                                  ? 'bg-[#EEF0FF] border border-[#C7D2FE] text-[#1E1B4B] rounded-bl-sm'
                                  : 'bg-white border border-[#E4E6EB] text-[#111317] rounded-bl-sm'
                            }`}
                          >
                            {msg.text && (
                              <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                            )}
                            {msg.attachments.map((att) => (
                              <ChatAttachmentView key={att.id} attachment={att} isMine={isMine} />
                            ))}
                          </div>
                          <span className="text-[10px] text-[#666E80] mt-1 px-1">
                            {new Date(msg.createdAt).toLocaleString()}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={(e) => void handleReply(e)}
                  className="p-4 bg-white border-t border-[#E4E6EB] space-y-2.5 shrink-0"
                >
                  {replyFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {replyFiles.map((f, idx) => (
                        <span
                          key={`${f.name}_${idx}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EEF0FF] text-[#4C1D95] text-xs font-medium"
                        >
                          <span className="truncate max-w-[160px]">{f.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setReplyFiles((prev) => prev.filter((_, i) => i !== idx))
                            }
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-end gap-2">
                    <input
                      ref={replyFileRef}
                      type="file"
                      multiple
                      accept={ACCEPTED_TYPES}
                      onChange={(e) => pickFiles(e, replyFiles, setReplyFiles)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => replyFileRef.current?.click()}
                      aria-label="Attach file"
                      className="h-10 w-10 rounded-lg border border-[#CFD4DC] flex items-center justify-center text-[#4B5262] hover:bg-[#F2F3F5] shrink-0"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={adminMode ? 'Write an admin support reply...' : 'Add a reply...'}
                      className="flex-1 rounded-lg border border-[#CFD4DC] px-3.5 py-2 text-sm focus:border-[#5B21F6] focus:outline-none resize-none"
                    />
                    <button
                      type="submit"
                      disabled={replying || (!replyText.trim() && replyFiles.length === 0)}
                      className="h-10 px-4 rounded-lg bg-[#111317] text-white text-sm font-medium hover:bg-[#5B21F6] disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0"
                    >
                      {replying ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          Reply
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      )}

      {/* Create Ticket Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0A0D14]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create Support Ticket"
          onClick={() => !creating && setCreateOpen(false)}
        >
          <form
            onSubmit={(e) => void handleCreate(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl border border-[#E4E6EB] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#111317]">
                New Support Ticket
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="p-1 text-[#666E80] hover:text-[#111317]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B5262] mb-1">Subject</label>
              <input
                required
                minLength={4}
                maxLength={140}
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Brief summary of your issue"
                className="w-full border border-[#CFD4DC] rounded-lg px-3 py-2 text-sm focus:border-[#5B21F6] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4B5262] mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as SupportTicketCategory)}
                  className="w-full border border-[#CFD4DC] rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="order">Order / Download</option>
                  <option value="payment">Payment / Refund</option>
                  <option value="product">Product Issue</option>
                  <option value="seller">Seller Account</option>
                  <option value="account">Account Access</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B5262] mb-1">Priority</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as SupportTicketPriority)}
                  className="w-full border border-[#CFD4DC] rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B5262] mb-1">Message</label>
              <textarea
                required
                minLength={8}
                maxLength={2500}
                rows={4}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Include order numbers, product names, or steps to reproduce..."
                className="w-full border border-[#CFD4DC] rounded-lg px-3 py-2 text-sm focus:border-[#5B21F6] focus:outline-none resize-none"
              />
            </div>

            <div>
              <input
                ref={createFileRef}
                type="file"
                multiple
                accept={ACCEPTED_TYPES}
                onChange={(e) => pickFiles(e, newFiles, setNewFiles)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => createFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B21F6] hover:underline"
              >
                <Paperclip className="w-3.5 h-3.5" />
                Attach screenshots or files (max 3)
              </button>
              {newFiles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {newFiles.map((f, idx) => (
                    <span
                      key={`${f.name}_${idx}`}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF0FF] text-[#4C1D95] text-xs"
                    >
                      {f.name}
                      <button
                        type="button"
                        onClick={() => setNewFiles((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E6EB]">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#4B5262] border border-[#CFD4DC] rounded-lg hover:bg-[#F2F3F5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#111317] rounded-lg hover:bg-[#5B21F6] disabled:opacity-50"
              >
                {creating ? 'Submitting...' : 'Submit Ticket'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
