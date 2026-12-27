import { useEffect, useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiDownload, apiUrl, getMemoryToken } from '../services/api';
import type { ChatAttachment } from '../types';

export function ChatAttachmentView({
  attachment,
  isMine,
}: {
  attachment: ChatAttachment;
  isMine?: boolean;
}) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [loadingImg, setLoadingImg] = useState(attachment.kind === 'image');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (attachment.kind !== 'image') return;
    let active = true;
    let objectUrl = '';
    setLoadingImg(true);

    const headers: Record<string, string> = {};
    const token = getMemoryToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    fetch(apiUrl(attachment.url), { headers, credentials: 'include' })
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('Preview failed'))))
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) setPreviewUrl('');
      })
      .finally(() => {
        if (active) setLoadingImg(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment.url, attachment.kind]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await apiDownload(attachment.url, attachment.originalName);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to download attachment.');
    } finally {
      setDownloading(false);
    }
  };

  if (attachment.kind === 'image') {
    return (
      <div className="mt-2 rounded-xl overflow-hidden border border-black/10 bg-white/10 max-w-[260px]">
        {loadingImg ? (
          <div className="h-32 w-48 flex items-center justify-center bg-[#F1F5F9]">
            <Loader2 className="w-4 h-4 animate-spin text-[#64748B]" />
          </div>
        ) : previewUrl ? (
          <img
            src={previewUrl}
            alt={attachment.originalName}
            loading="lazy"
            decoding="async"
            className="max-h-56 w-auto object-cover block"
          />
        ) : (
          <div className="px-3 py-2 text-xs opacity-80">{attachment.originalName}</div>
        )}
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={downloading}
          className={`w-full px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2 transition-colors ${
            isMine
              ? 'bg-white/15 hover:bg-white/25 text-white'
              : 'bg-[#F8FAFC] hover:bg-[#EEF2FF] text-[#334155]'
          }`}
        >
          <span className="truncate">{attachment.originalName}</span>
          <span className="inline-flex items-center gap-1 shrink-0 font-mono text-[10px]">
            {attachment.sizeLabel}
            <Download className="w-3 h-3" />
          </span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void handleDownload()}
      disabled={downloading}
      className={`mt-2 flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-colors max-w-[280px] ${
        isMine
          ? 'bg-white/15 border-white/20 text-white hover:bg-white/25'
          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#5B21F6]'
      }`}
    >
      <FileText className="w-4 h-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium truncate">{attachment.originalName}</p>
        <p className="text-[10px] opacity-75 font-mono">{attachment.sizeLabel}</p>
      </div>
      {downloading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : (
        <Download className="w-3.5 h-3.5 shrink-0" />
      )}
    </button>
  );
}
