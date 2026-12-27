import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { apiRequest, getApiOrigin, getDashboardPath, getSafeRedirectPath } from '../services/api';

interface GoogleSignInButtonProps {
  intended?: string;
  label?: string;
  className?: string;
  onError?: (message: string) => void;
}

export function GoogleSignInButton({
  intended = '',
  label = 'Continue with Google',
  className,
  onError,
}: GoogleSignInButtonProps) {
  const { authConfig, refreshAuth } = useApp();
  const navigate = useNavigate();
  const [connecting, setConnecting] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    const completeSignIn = async () => {
      const signedInUser = await refreshAuth();
      if (signedInUser) {
        toast.success(`Welcome, ${signedInUser.name}.`);
        const target = getSafeRedirectPath(intended, getDashboardPath(signedInUser.role));
        navigate(target, { replace: true });
      }
    };

    const handleMessage = (event: MessageEvent) => {
      // Accept messages only from the configured API/backend origin (or same origin) and active popup window.
      const allowedOrigin = getApiOrigin();
      if (event.origin !== allowedOrigin && event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;

      const data = event.data as { type?: string; error?: string } | null;
      if (data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        void completeSignIn();
      } else if (data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        const msg = data.error || 'Google authentication failed.';
        onError?.(msg);
        toast.error(msg);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [intended, navigate, onError, refreshAuth]);

  const handleClick = async () => {
    if (!authConfig.googleConfigured) {
      const msg =
        'Google Sign-In is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on pixelmart-server.';
      onError?.(msg);
      toast.info(msg);
      return;
    }

    onError?.('');
    setConnecting(true);
    try {
      const { url } = await apiRequest<{ url: string }>('/api/auth/google/url');
      // Open Google's authorization URL directly in a popup (never a container route).
      const popup = window.open(url, 'pixelmart_google_oauth', 'width=540,height=680');
      if (!popup) {
        setConnecting(false);
        const msg = 'Popup blocked. Please allow popups for this site to sign in with Google.';
        onError?.(msg);
        toast.error(msg);
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        // Re-check session in case the provider's COOP policy severed window.opener.
        try {
          const signedInUser = await refreshAuth();
          if (signedInUser) {
            toast.success(`Welcome, ${signedInUser.name}.`);
            const target = getSafeRedirectPath(intended, getDashboardPath(signedInUser.role));
            navigate(target, { replace: true });
          }
        } catch {
          // User closed the popup before completing sign-in.
        }
      }, 500);
    } catch (err) {
      setConnecting(false);
      const msg = err instanceof Error ? err.message : 'Unable to start Google Sign-In.';
      onError?.(msg);
      toast.error(msg);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={connecting}
      className={
        className ||
        'w-full py-2.5 px-4 text-sm font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#F7F8FA] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2.5'
      }
    >
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      <span>{connecting ? 'Connecting to Google...' : label}</span>
    </button>
  );
}
