import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Atom,
  Code2,
  GitCompareArrows,
  Heart,
  Layers,
  Lightbulb,
  Loader2,
  Palette,
  PenTool,
  Rocket,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest, formatCurrency, getEffectivePrice } from '../lib/api';
import type { AiAssistantResponse, AiAssistantTurn, Category } from '../types';
import { ProductArtwork } from './ProductArtwork';

const AI_CARD_GRAPHIC = '/src/assets/images/ai_assistant_card_graphic_1798018590479.jpg';

const SAMPLE_PROMPTS = [
  'I need a professional React admin dashboard template under $25',
  'I am building a SaaS analytics dashboard in Figma under $65',
  'Clean TypeScript Express backend with auth and Stripe',
  'Minimalist portfolio template and pitch deck for an agency',
];

const MOBILE_PROMPT_CARDS = [
  {
    text: SAMPLE_PROMPTS[0],
    label: 'React admin dashboard under $25',
    icon: Atom,
    iconColor: 'text-[#06B6D4]',
    highlighted: true,
  },
  {
    text: SAMPLE_PROMPTS[1],
    label: 'Figma SaaS dashboard under $65',
    icon: Layers,
    iconColor: 'text-[#EC4899]',
    highlighted: false,
  },
  {
    text: SAMPLE_PROMPTS[2],
    label: 'TypeScript API with auth & Stripe',
    icon: Code2,
    iconColor: 'text-[#4F46E5]',
    highlighted: false,
  },
  {
    text: SAMPLE_PROMPTS[3],
    label: 'Portfolio & agency pitch deck',
    icon: PenTool,
    iconColor: 'text-[#7C3AED]',
    highlighted: false,
  },
];

const MOBILE_QUICK_TAGS = [
  { label: 'Under $30', query: 'Show me approved products under $30', icon: Zap, color: 'text-[#F59E0B]' },
  { label: 'UI Kits', query: 'Best UI Kits and design systems', icon: Palette, color: 'text-[#EC4899]' },
  { label: 'React', query: 'React dashboard and starter templates', icon: Atom, color: 'text-[#06B6D4]' },
  { label: 'Mobile', query: 'Mobile app UI kits', icon: Smartphone, color: 'text-[#4F46E5]' },
  { label: 'SaaS', query: 'SaaS dashboard and API starter', icon: Rocket, color: 'text-[#EF4444]' },
];

const FILE_FORMAT_OPTIONS = ['FIG', 'ZIP', 'PDF', 'PSD', 'XD', 'AI', 'SVG', 'SKETCH'];

function buildFallbackSearchUrl(query: string, maxPrice: number | null): string {
  const qs = new URLSearchParams();
  if (query.trim()) {
    const cleaned = query
      .replace(/i\s+need|looking\s+for|find\s+me|show\s+me|under\s+\$?\d+/gi, '')
      .trim();
    qs.set('q', cleaned || query.trim());
  }
  const priceMatch = query.match(/under\s+\$?(\d+(?:\.\d{1,2})?)/i);
  if (priceMatch) {
    qs.set('maxPrice', priceMatch[1]);
  } else if (typeof maxPrice === 'number') {
    qs.set('maxPrice', String(maxPrice));
  }
  return `/explore?${qs.toString()}`;
}

export function AiFinderDrawer() {
  const navigate = useNavigate();
  const {
    aiOpen,
    setAiOpen,
    aiInitialQuery,
    clearAiInitialQuery,
    aiPreferences,
    setAiPreferences,
    authConfig,
    addToCart,
    toggleWishlist,
    isWishlisted,
    compareIds,
    toggleCompare,
  } = useApp();

  const [tab, setTab] = useState<'assistant' | 'preferences'>('assistant');
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<AiAssistantTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [maxPriceDraft, setMaxPriceDraft] = useState(
    aiPreferences.maxPrice !== null ? String(aiPreferences.maxPrice) : ''
  );
  const [goalDraft, setGoalDraft] = useState(aiPreferences.goal);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const autoSentRef = useRef('');

  useEffect(() => {
    if (!aiOpen) return;
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, [aiOpen]);

  // Lock background page scroll and allow Escape to close while drawer is open
  useEffect(() => {
    if (!aiOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAiOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [aiOpen, setAiOpen]);

  useEffect(() => {
    setMaxPriceDraft(aiPreferences.maxPrice !== null ? String(aiPreferences.maxPrice) : '');
    setGoalDraft(aiPreferences.goal);
  }, [aiPreferences.maxPrice, aiPreferences.goal]);

  const activePrefCount = useMemo(() => {
    let count = 0;
    if (aiPreferences.categories.length > 0) count += 1;
    if (aiPreferences.maxPrice !== null) count += 1;
    if (aiPreferences.fileTypes.length > 0) count += 1;
    if (aiPreferences.goal.trim()) count += 1;
    return count;
  }, [aiPreferences]);

  useEffect(() => {
    if (!aiOpen) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, loading, aiOpen]);

  const sendMessage = async (rawMessage: string) => {
    const trimmed = rawMessage.trim();
    if (trimmed.length < 2 || loading) return;

    setTab('assistant');
    setInput('');
    const userTurn: AiAssistantTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = turns
      .filter((t) => !t.error)
      .slice(-6)
      .map((t) => ({ role: t.role, text: t.text }));

    setTurns((prev) => [...prev, userTurn]);
    setLoading(true);

    try {
      const payloadPrefs =
        activePrefCount > 0
          ? {
              categories: aiPreferences.categories,
              maxPrice: aiPreferences.maxPrice,
              fileTypes: aiPreferences.fileTypes,
              goal: aiPreferences.goal.trim() || undefined,
            }
          : undefined;

      const data = await apiRequest<AiAssistantResponse>('/api/ai/assistant', {
        method: 'POST',
        body: {
          message: trimmed,
          history: nextHistory,
          preferences: payloadPrefs,
        },
      });

      const assistantTurn: AiAssistantTurn = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        recommendations: data.recommendations,
        extractedFilters: data.extractedFilters,
        exploreUrl: data.exploreUrl,
        followUpPrompts: data.followUpPrompts,
        createdAt: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, assistantTurn]);
    } catch (err) {
      const errorTurn: AiAssistantTurn = {
        id: `e_${Date.now()}`,
        role: 'assistant',
        text: trimmed,
        error: err instanceof Error ? err.message : 'Unable to contact the AI shopping assistant.',
        exploreUrl: buildFallbackSearchUrl(trimmed, aiPreferences.maxPrice),
        createdAt: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, errorTurn]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!aiOpen || !aiInitialQuery) return;
    if (autoSentRef.current === aiInitialQuery) return;
    autoSentRef.current = aiInitialQuery;
    const q = aiInitialQuery;
    clearAiInitialQuery();
    void sendMessage(q);
    // Reset autoSent marker on next tick so reopening with same prompt later works
    setTimeout(() => {
      autoSentRef.current = '';
    }, 500);
  }, [aiOpen, aiInitialQuery]);

  if (!aiOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const togglePrefCategory = (catId: string) => {
    const exists = aiPreferences.categories.includes(catId);
    const next = exists
      ? aiPreferences.categories.filter((id) => id !== catId)
      : [...aiPreferences.categories, catId].slice(0, 6);
    setAiPreferences({ ...aiPreferences, categories: next });
  };

  const togglePrefFileType = (ft: string) => {
    const exists = aiPreferences.fileTypes.includes(ft);
    const next = exists
      ? aiPreferences.fileTypes.filter((f) => f !== ft)
      : [...aiPreferences.fileTypes, ft].slice(0, 6);
    setAiPreferences({ ...aiPreferences, fileTypes: next });
  };

  const savePreferencesForm = (e: React.FormEvent) => {
    e.preventDefault();
    const rawMax = maxPriceDraft.trim();
    const parsedMax = rawMax !== '' ? Number(rawMax) : null;
    setAiPreferences({
      ...aiPreferences,
      maxPrice: parsedMax !== null && Number.isFinite(parsedMax) && parsedMax >= 0 ? parsedMax : null,
      goal: goalDraft.trim(),
    });
    setTab('assistant');
  };

  const resetPreferences = () => {
    setAiPreferences({ categories: [], maxPrice: null, fileTypes: [], goal: '' });
    setMaxPriceDraft('');
    setGoalDraft('');
  };

  const navigateAndClose = (url: string) => {
    setAiOpen(false);
    navigate(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="AI Shopping Assistant"
    >
      <div
        className="fixed inset-0 bg-[#1E1B4B]/28 sm:bg-[#0A0D14]/45 backdrop-blur-md sm:backdrop-blur-[2px]"
        onClick={() => setAiOpen(false)}
      />
      <aside className="relative z-10 w-full max-w-xl h-[100dvh] sm:h-full bg-gradient-to-br from-[#F7F4FF]/84 via-[#EEF2FF]/76 to-[#DCE9FF]/84 backdrop-blur-2xl sm:bg-none sm:bg-white sm:backdrop-blur-none border-l border-white/65 sm:border-[#E3E6F2] flex flex-col shadow-[0_20px_60px_-15px_rgba(67,56,202,0.28)] sm:shadow-2xl overflow-hidden">
        {/* Ambient luminous orbs visible only behind mobile glass surfaces */}
        <div className="sm:hidden pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
          <div className="absolute -top-16 -right-12 w-52 h-52 rounded-full bg-[#A78BFA]/35 blur-3xl" />
          <div className="absolute top-[36%] -left-16 w-48 h-48 rounded-full bg-[#60A5FA]/28 blur-3xl" />
          <div className="absolute -bottom-12 right-4 w-56 h-56 rounded-full bg-[#818CF8]/30 blur-3xl" />
        </div>

        {/* Mobile Header (compact frosted glass — PixelMart AI strip removed) */}
        <div className="sm:hidden relative z-10 shrink-0 bg-gradient-to-r from-[#ECE9FE]/55 via-white/40 to-[#E0F2FE]/55 backdrop-blur-xl border-b border-white/65">
          <div className="px-3.5 py-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-[14px] p-[3px] bg-white/75 border border-white shadow-[0_8px_20px_-8px_rgba(91,33,246,0.4)] shrink-0">
                <div className="w-full h-full rounded-[11px] bg-gradient-to-br from-[#9333EA] via-[#6366F1] to-[#3B82F6] flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" aria-hidden="true" />
                </div>
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-[1.06rem] leading-tight font-bold text-[#0A0D14] tracking-[-0.02em] truncate">
                  AI Shopping Assistant
                </h2>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#434B61] truncate">
                  <Sparkles className="w-3 h-3 text-[#6D28D9] shrink-0" aria-hidden="true" />
                  <span className="truncate">Powered by PixelMart AI · Verified listings</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {turns.length > 0 && tab === 'assistant' && (
                <button
                  type="button"
                  onClick={() => setTurns([])}
                  aria-label="Clear conversation"
                  className="p-1.5 text-[#434B61] hover:text-[#0A0D14] hover:bg-white/60 rounded-full transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setAiOpen(false)}
                aria-label="Close AI Shopping Assistant"
                className="w-8 h-8 flex items-center justify-center text-[#334155] bg-white/65 border border-white/85 hover:bg-white/90 rounded-full shadow-[0_2px_8px_-3px_rgba(67,56,202,0.18)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Header — untouched */}
        <div className="hidden sm:flex h-16 px-5 border-b border-[#E3E6F2] items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full pm-gradient-bg flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#0A0D14] truncate">
                AI Shopping Assistant
              </h2>
              <p className="text-[11px] text-[#646D85] truncate">
                Grounded strictly in approved PixelMart listings
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {turns.length > 0 && tab === 'assistant' && (
              <button
                type="button"
                onClick={() => setTurns([])}
                title="Clear conversation"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#434B61] hover:text-[#0A0D14] hover:bg-[#F3F4FA] rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setAiOpen(false)}
              aria-label="Close AI Shopping Assistant"
              className="p-2 text-[#434B61] hover:text-[#0A0D14] hover:bg-[#F3F4FA] rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="relative z-10 px-3.5 sm:px-5 pt-1 sm:pt-2 border-b border-white/65 sm:border-[#E3E6F2] bg-white/35 backdrop-blur-md sm:bg-[#FAFBFD] sm:backdrop-blur-none flex items-center gap-3 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('assistant')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-[12.5px] sm:text-xs font-semibold border-b-2 transition-colors ${
              tab === 'assistant'
                ? 'border-[#5B21F6] text-[#5B21F6]'
                : 'border-transparent text-[#475569] sm:text-[#646D85] hover:text-[#0A0D14]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 sm:hidden" aria-hidden="true" />
            <span>Assistant</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('preferences')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-[12.5px] sm:text-xs font-semibold border-b-2 transition-colors ${
              tab === 'preferences'
                ? 'border-[#5B21F6] text-[#5B21F6]'
                : 'border-transparent text-[#475569] sm:text-[#646D85] hover:text-[#0A0D14]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Preferences</span>
            {activePrefCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-[#EEF0FF] text-[#5B21F6]">
                {activePrefCount}
              </span>
            )}
          </button>
        </div>

        {tab === 'preferences' ? (
          <form onSubmit={savePreferencesForm} className="relative z-10 flex-1 overflow-y-auto max-sm:[scrollbar-width:none] max-sm:[-ms-overflow-style:none] max-sm:[&::-webkit-scrollbar]:hidden p-4 sm:p-5 space-y-5 sm:space-y-6">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0A0D14]">
                Personalize discovery
              </h3>
              <p className="text-xs text-[#646D85] mt-1 leading-relaxed">
                Saved locally in your browser and shared with the AI Shopping Assistant and Recommended For You picks.
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#0A0D14]">Preferred Categories</p>
              {categories.length === 0 ? (
                <p className="text-xs text-[#646D85]">Loading categories...</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const selected = aiPreferences.categories.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => togglePrefCategory(cat.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          selected
                            ? 'bg-[#5B21F6] border-[#5B21F6] text-white'
                            : 'bg-white border-[#C9CFE5] text-[#334155] hover:border-[#5B21F6]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="ai-pref-budget" className="block text-xs font-semibold text-[#0A0D14]">
                Maximum Budget (USD)
              </label>
              <input
                id="ai-pref-budget"
                type="number"
                min={0}
                step="1"
                value={maxPriceDraft}
                onChange={(e) => setMaxPriceDraft(e.target.value)}
                placeholder="No limit (e.g. 25 or 60)"
                className="w-full rounded-xl border border-[#C9CFE5] px-3.5 py-2.5 text-sm font-mono tabular-nums focus:border-[#5B21F6] focus:outline-none"
              />
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#0A0D14]">Preferred File Formats</p>
              <div className="flex flex-wrap gap-2">
                {FILE_FORMAT_OPTIONS.map((ft) => {
                  const selected = aiPreferences.fileTypes.includes(ft);
                  return (
                    <button
                      key={ft}
                      type="button"
                      onClick={() => togglePrefFileType(ft)}
                      className={`px-3 py-1.5 rounded-full text-xs font-mono font-medium border transition-colors ${
                        selected
                          ? 'bg-[#0A0D14] border-[#0A0D14] text-white'
                          : 'bg-white border-[#C9CFE5] text-[#334155] hover:border-[#0A0D14]'
                      }`}
                    >
                      {ft}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="ai-pref-goal" className="block text-xs font-semibold text-[#0A0D14]">
                Current Project Focus
              </label>
              <textarea
                id="ai-pref-goal"
                rows={3}
                maxLength={180}
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                placeholder="Example: Launching a B2B SaaS product in React and Figma."
                className="w-full rounded-xl border border-[#C9CFE5] px-3.5 py-2.5 text-sm focus:border-[#5B21F6] focus:outline-none resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-[#E3E6F2]">
              <button
                type="button"
                onClick={resetPreferences}
                className="px-4 py-2 text-xs font-semibold text-[#434B61] border border-[#C9CFE5] rounded-full hover:bg-[#F3F4FA] transition-colors"
              >
                Reset
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold text-white pm-gradient-bg pm-btn-glow rounded-full transition-transform hover:scale-[1.02]"
              >
                Save Preferences
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Conversation Body (hidden scrollbar on mobile for clean glass feel) */}
            <div className="relative z-10 flex-1 overflow-y-auto max-sm:[scrollbar-width:none] max-sm:[-ms-overflow-style:none] max-sm:[&::-webkit-scrollbar]:hidden px-3.5 py-2.5 sm:p-5 space-y-3 sm:space-y-5 bg-transparent sm:bg-[#FAFBFD]">
              {!authConfig.aiConfigured && turns.length === 0 && (
                <div className="p-2.5 sm:p-3.5 rounded-xl bg-[#FFFBEB]/85 sm:bg-[#FFFBEB] border border-[#FDE68A] text-[11.5px] sm:text-xs text-[#92400E] leading-relaxed">
                  AI recommendations require a configured server AI key. You can still use{' '}
                  <button
                    type="button"
                    onClick={() => navigateAndClose('/explore')}
                    className="font-semibold underline hover:text-[#78350F]"
                  >
                    Explore filters
                  </button>{' '}
                  or configure preferences for personalized catalog picks.
                </div>
              )}

              {turns.length === 0 && !loading && (
                <>
                  {/* Mobile Empty State — frosted glass & compact single-screen fit */}
                  <div className="sm:hidden flex flex-col gap-3">
                    <div className="relative overflow-hidden rounded-2xl bg-white/62 backdrop-blur-lg border border-white/85 p-3 flex items-center gap-2.5 shadow-[0_10px_28px_-14px_rgba(91,33,246,0.22)]">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" aria-hidden="true" />
                          <p className="font-display text-[13.5px] leading-tight font-bold text-[#0A0D14]">
                            Describe what you want to build
                          </p>
                        </div>
                        <p className="text-[11px] text-[#434B61] mt-1 leading-[1.38]">
                          Ask with your stack, format, or budget. Matched to real approved listings with no invented prices.
                        </p>
                      </div>
                      <div className="w-[70px] h-[70px] shrink-0 rounded-xl overflow-hidden bg-white/70 border border-white/90 shadow-sm">
                        <img
                          src={AI_CARD_GRAPHIC}
                          alt=""
                          aria-hidden="true"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                        <p className="text-[12px] font-bold text-[#0A0D14]">Try asking...</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {MOBILE_PROMPT_CARDS.map((card) => {
                          const Icon = card.icon;
                          return (
                            <button
                              key={card.text}
                              type="button"
                              onClick={() => void sendMessage(card.text)}
                              className={`text-left p-2.5 rounded-2xl border backdrop-blur-md flex flex-col justify-between gap-2 transition-all active:scale-[0.98] ${
                                card.highlighted
                                  ? 'bg-gradient-to-br from-white/82 via-[#F5F3FF]/78 to-[#E0E7FF]/75 border-[#818CF8]/85 shadow-[0_8px_22px_-12px_rgba(91,33,246,0.42)]'
                                  : 'bg-white/62 border-white/85 shadow-[0_6px_18px_-12px_rgba(30,27,75,0.16)] hover:bg-white/80'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <Icon className={`w-4 h-4 ${card.iconColor}`} aria-hidden="true" />
                                <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                              </div>
                              <span className="text-[12px] leading-[1.3] font-medium text-[#0F172A]">
                                {card.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11.5px] font-bold text-[#0A0D14] mb-1.5">
                        Quick Tags
                      </p>
                      <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden -mx-3.5 px-3.5">
                        {MOBILE_QUICK_TAGS.map((tag) => {
                          const Icon = tag.icon;
                          return (
                            <button
                              key={tag.label}
                              type="button"
                              onClick={() => void sendMessage(tag.query)}
                              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-white/70 backdrop-blur-md border border-white/90 text-[11.5px] font-medium text-[#1E293B] shadow-[0_4px_12px_-6px_rgba(67,56,202,0.2)] hover:bg-white/95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                            >
                              <Icon className={`w-3.5 h-3.5 ${tag.color} shrink-0`} aria-hidden="true" />
                              <span>{tag.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Desktop Empty State — untouched */}
                  <div className="hidden sm:block space-y-4">
                    <div className="bg-white border border-[#E3E6F2] rounded-2xl p-4">
                      <p className="text-sm font-semibold text-[#0A0D14]">
                        Describe what you want to build
                      </p>
                      <p className="text-xs text-[#646D85] mt-1 leading-relaxed">
                        Ask in plain English with your stack, format, or budget. Every result is matched against real, approved marketplace products with no invented prices or items.
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#646D85] mb-2.5">Try asking</p>
                      <div className="space-y-2">
                        {SAMPLE_PROMPTS.map((sample) => (
                          <button
                            key={sample}
                            type="button"
                            onClick={() => void sendMessage(sample)}
                            className="w-full text-left px-4 py-3 text-sm text-[#0A0D14] bg-white border border-[#E3E6F2] rounded-xl hover:border-[#5B21F6] hover:bg-[#F5F3FF] transition-colors flex items-center justify-between gap-3"
                          >
                            <span>{sample}</span>
                            <ArrowRight className="w-4 h-4 text-[#5B21F6] shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {turns.map((turn) => (
                <div
                  key={turn.id}
                  className={turn.role === 'user' ? 'flex justify-end' : 'space-y-3'}
                >
                  {turn.role === 'user' ? (
                    <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-[#0A0D14] text-white text-sm leading-relaxed">
                      {turn.text}
                    </div>
                  ) : turn.error ? (
                    <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] space-y-3">
                      <p className="text-sm text-[#991B1B] leading-relaxed">{turn.error}</p>
                      {turn.exploreUrl && (
                        <button
                          type="button"
                          onClick={() => navigateAndClose(turn.exploreUrl!)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0A0D14] bg-white border border-[#E3E6F2] rounded-full hover:border-[#5B21F6] transition-colors"
                        >
                          <Search className="w-3.5 h-3.5 text-[#5B21F6]" />
                          Search catalog directly
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="bg-white border border-[#E3E6F2] rounded-2xl rounded-tl-sm p-4 space-y-3 shadow-[0_4px_16px_-12px_rgba(67,56,202,0.18)]">
                        <p className="text-sm text-[#0A0D14] leading-relaxed">{turn.text}</p>
                        {turn.exploreUrl && turn.exploreUrl !== '/explore' && (
                          <button
                            type="button"
                            onClick={() => navigateAndClose(turn.exploreUrl!)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B21F6] hover:underline"
                          >
                            Open matching filters in Explore
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {turn.recommendations && turn.recommendations.length > 0 && (
                        <div className="space-y-2.5">
                          {turn.recommendations.map(({ product, reason, matchScore }) => {
                            const price = getEffectivePrice(product.price, product.discountPrice);
                            const saved = isWishlisted(product.id);
                            const comparing = compareIds.includes(product.id);
                            return (
                              <div
                                key={`${turn.id}_${product.id}`}
                                className="bg-white border border-[#E3E6F2] rounded-2xl overflow-hidden hover:border-[#A5B4FC] transition-colors"
                              >
                                <div className="grid grid-cols-12">
                                  <Link
                                    to={`/products/${product.id}`}
                                    onClick={() => setAiOpen(false)}
                                    className="col-span-4 border-r border-[#E3E6F2]"
                                  >
                                    <ProductArtwork
                                      src={product.thumbnail}
                                      alt={product.name}
                                      category={product.categoryName}
                                      fileType={product.fileType}
                                      className="h-full aspect-auto min-h-[120px]"
                                    />
                                  </Link>
                                  <div className="col-span-8 p-3.5 flex flex-col">
                                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#646D85]">
                                      <span className="truncate">
                                        {product.categoryName} · {product.fileType}
                                      </span>
                                      {typeof matchScore === 'number' && (
                                        <span className="font-mono text-[10px] font-semibold text-[#5B21F6] shrink-0">
                                          {matchScore}% fit
                                        </span>
                                      )}
                                    </div>
                                    <Link
                                      to={`/products/${product.id}`}
                                      onClick={() => setAiOpen(false)}
                                      className="font-display text-sm font-bold text-[#0A0D14] hover:text-[#5B21F6] line-clamp-1 mt-0.5"
                                    >
                                      {product.name}
                                    </Link>
                                    <p className="text-xs text-[#434B61] mt-1 leading-relaxed line-clamp-2">
                                      {reason}
                                    </p>
                                    <div className="mt-auto pt-3 flex items-center justify-between gap-2 flex-wrap">
                                      <span className="font-mono text-sm font-semibold tabular-nums text-[#0A0D14]">
                                        {formatCurrency(price)}
                                      </span>
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => void toggleWishlist(product.id)}
                                          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                                          className={`p-1.5 rounded-lg border transition-colors ${
                                            saved
                                              ? 'border-[#5B21F6] bg-[#EEF0FF] text-[#5B21F6]'
                                              : 'border-[#E3E6F2] text-[#646D85] hover:text-[#5B21F6]'
                                          }`}
                                        >
                                          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => toggleCompare(product.id)}
                                          aria-label={comparing ? 'Remove from comparison' : 'Add to comparison'}
                                          className={`p-1.5 rounded-lg border transition-colors ${
                                            comparing
                                              ? 'border-[#0A0D14] bg-[#0A0D14] text-white'
                                              : 'border-[#E3E6F2] text-[#646D85] hover:text-[#0A0D14]'
                                          }`}
                                        >
                                          <GitCompareArrows className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setAiOpen(false);
                                            addToCart(product, true);
                                          }}
                                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0A0D14] rounded-full hover:bg-[#5B21F6] transition-colors whitespace-nowrap"
                                        >
                                          Add to Bag
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {turn.followUpPrompts && turn.followUpPrompts.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {turn.followUpPrompts.map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              onClick={() => void sendMessage(prompt)}
                              className="px-3 py-1.5 text-xs font-medium text-[#4C1D95] bg-[#EEF0FF] border border-[#C7D2FE] rounded-full hover:bg-[#E0E7FF] transition-colors text-left"
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="bg-white border border-[#E3E6F2] rounded-2xl p-4 inline-flex items-center gap-2.5 text-sm text-[#434B61]">
                  <Loader2 className="w-4 h-4 text-[#5B21F6] animate-spin" />
                  <span>Searching approved catalog listings...</span>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="relative z-10 px-3.5 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:p-4 border-t border-white/65 sm:border-[#E3E6F2] bg-white/45 backdrop-blur-xl sm:bg-white sm:backdrop-blur-none shrink-0"
            >
              {activePrefCount > 0 && (
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#475569] sm:text-[#646D85]">
                  <span>
                    Using {activePrefCount} saved discovery {activePrefCount === 1 ? 'preference' : 'preferences'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('preferences')}
                    className="font-semibold text-[#5B21F6] hover:underline"
                  >
                    Edit
                  </button>
                </div>
              )}

              {/* Mobile frosted glass card-style composer */}
              <div className="sm:hidden">
                <div className="rounded-2xl border border-white/90 bg-white/70 backdrop-blur-md p-2.5 shadow-[0_8px_24px_-12px_rgba(67,56,202,0.2)] focus-within:border-[#7C3AED]/70 focus-within:bg-white/90 focus-within:ring-2 focus-within:ring-[#7C3AED]/15 transition-all">
                  <textarea
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendMessage(input);
                      }
                    }}
                    placeholder="Ask for a template, stack, or budget..."
                    className="w-full min-h-[34px] max-h-[84px] bg-transparent text-[13.5px] leading-snug text-[#0A0D14] placeholder:text-[#64748B] focus:outline-none resize-none"
                  />
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setTab('preferences')}
                      aria-label="Edit discovery preferences"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium text-[#475569] hover:text-[#5B21F6] hover:bg-white/70 rounded-lg transition-colors"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Filters</span>
                    </button>
                    <button
                      type="submit"
                      disabled={loading || input.trim().length < 2}
                      aria-label="Send message"
                      className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#6366F1] via-[#7C3AED] to-[#4F46E5] text-white flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(91,33,246,0.5)] disabled:opacity-45 shrink-0 active:scale-[0.96] transition-transform"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 flex items-center gap-1 text-[10.5px] text-[#475569]">
                  <Lightbulb className="w-3 h-3 text-[#F59E0B] shrink-0" aria-hidden="true" />
                  <span>E.g., &ldquo;React dashboard with dark mode under $40&rdquo;</span>
                </p>
              </div>

              {/* Desktop composer — untouched */}
              <div className="hidden sm:flex items-end gap-2">
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage(input);
                    }
                  }}
                  placeholder="Ask for a template, stack, or budget..."
                  className="flex-1 rounded-xl border border-[#C9CFE5] bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0A0D14] placeholder:text-[#646D85] focus:border-[#5B21F6] focus:bg-white focus:outline-none resize-none"
                />
                <button
                  type="submit"
                  disabled={loading || input.trim().length < 2}
                  aria-label="Send message"
                  className="h-11 w-11 rounded-full pm-gradient-bg text-white flex items-center justify-center pm-btn-glow disabled:opacity-50 shrink-0 transition-transform hover:scale-[1.03]"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </>
        )}
      </aside>
    </div>
  );
}
