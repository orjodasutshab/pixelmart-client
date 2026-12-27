import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ApiError, apiRequest, getEffectivePrice, setMemoryToken } from '../lib/api';
import type { AiPreferences, AuthConfig, CartItem, Product, PublicUser } from '../types';

const CART_STORAGE_KEY = 'pixelmart_cart_v1';
const COMPARE_STORAGE_KEY = 'pixelmart_compare_v1';
const AI_PREFS_STORAGE_KEY = 'pixelmart_ai_prefs_v1';

const DEFAULT_AI_PREFS: AiPreferences = {
  categories: [],
  maxPrice: null,
  fileTypes: [],
  goal: '',
};

interface AppContextValue {
  user: PublicUser | null;
  authLoading: boolean;
  authConfig: AuthConfig;
  setSession: (user: PublicUser, token?: string | null) => void;
  updateUserState: (user: PublicUser) => void;
  refreshAuth: () => Promise<PublicUser | null>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<boolean>;
  clearWishlist: () => Promise<boolean>;
  isWishlisted: (productId: string) => boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, openDrawer?: boolean) => void;
  removeFromCart: (productId: string) => void;
  updateCartQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
  aiOpen: boolean;
  setAiOpen: (open: boolean) => void;
  aiInitialQuery: string;
  openAiAssistant: (query?: string) => void;
  clearAiInitialQuery: () => void;
  aiPreferences: AiPreferences;
  setAiPreferences: (prefs: AiPreferences) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item && typeof item === 'object' && 'productId' in item && 'product' in item && 'quantity' in item)
    );
  } catch {
    return [];
  }
}

function readStoredCompare(): string[] {
  try {
    const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string').slice(0, 3);
  } catch {
    return [];
  }
}

function readStoredAiPrefs(): AiPreferences {
  try {
    const raw = localStorage.getItem(AI_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_AI_PREFS;
    const parsed = JSON.parse(raw) as Partial<AiPreferences>;
    return {
      categories: Array.isArray(parsed.categories)
        ? parsed.categories.filter((c): c is string => typeof c === 'string').slice(0, 8)
        : [],
      maxPrice:
        typeof parsed.maxPrice === 'number' && Number.isFinite(parsed.maxPrice) && parsed.maxPrice >= 0
          ? parsed.maxPrice
          : null,
      fileTypes: Array.isArray(parsed.fileTypes)
        ? parsed.fileTypes.filter((f): f is string => typeof f === 'string').slice(0, 8)
        : [],
      goal: typeof parsed.goal === 'string' ? parsed.goal.slice(0, 180) : '',
    };
  } catch {
    return DEFAULT_AI_PREFS;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authConfig, setAuthConfig] = useState<AuthConfig>({
    needsAdminSetup: false,
    stripeConfigured: false,
    aiConfigured: true,
    googleConfigured: false,
    dbMode: 'embedded',
  });
  const [cart, setCart] = useState<CartItem[]>(readStoredCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>(readStoredCompare);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInitialQuery, setAiInitialQuery] = useState('');
  const [aiPreferences, setAiPreferencesState] = useState<AiPreferences>(readStoredAiPrefs);

  const loadConfig = useCallback(async () => {
    try {
      const cfg = await apiRequest<AuthConfig>('/api/auth/config');
      setAuthConfig(cfg);
    } catch {
      // keep defaults
    }
  }, []);

  const refreshAuth = useCallback(async (): Promise<PublicUser | null> => {
    try {
      const data = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/me');
      setMemoryToken(data.token);
      setUser(data.user);
      return data.user;
    } catch (err) {
      setMemoryToken(null);
      setUser(null);
      if (err instanceof ApiError && err.code === 'ACCOUNT_BLOCKED') {
        toast.error(err.message);
      }
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadConfig(), refreshAuth()]).finally(() => {
      if (active) setAuthLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadConfig, refreshAuth]);

  useEffect(() => {
    const handleInvalidated = (event: Event) => {
      const detail = (event as CustomEvent<{ code?: string; message?: string }>).detail;
      setMemoryToken(null);
      setUser(null);
      if (detail?.message) {
        toast.error(detail.message);
      }
    };
    window.addEventListener('pixelmart:auth-invalidated', handleInvalidated);
    return () => window.removeEventListener('pixelmart:auth-invalidated', handleInvalidated);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // ignore
    }
  }, [compareIds]);

  useEffect(() => {
    try {
      localStorage.setItem(AI_PREFS_STORAGE_KEY, JSON.stringify(aiPreferences));
    } catch {
      // ignore
    }
  }, [aiPreferences]);

  const setSession = useCallback(
    (nextUser: PublicUser, token?: string | null) => {
      if (token !== undefined) setMemoryToken(token);
      setUser(nextUser);
      if (nextUser.role === 'admin') {
        setAuthConfig((prev) => ({ ...prev, needsAdminSetup: false }));
      }
    },
    []
  );

  const updateUserState = useCallback((nextUser: PublicUser) => {
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    } finally {
      setMemoryToken(null);
      setUser(null);
      toast.success('Signed out of PixelMart.');
    }
  }, []);

  const logoutAll = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout-all', { method: 'POST' });
      toast.success('Signed out of all devices.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to revoke all sessions.');
    } finally {
      setMemoryToken(null);
      setUser(null);
    }
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => Boolean(user?.wishlist?.includes(productId)),
    [user]
  );

  const toggleWishlist = useCallback(
    async (productId: string): Promise<boolean> => {
      if (!user) {
        toast.info('Sign in to save products to your wishlist.');
        return false;
      }
      const exists = user.wishlist.includes(productId);
      try {
        const res = await apiRequest<{ wishlist: string[]; alreadySaved?: boolean }>(
          `/api/auth/wishlist/${encodeURIComponent(productId)}`,
          { method: exists ? 'DELETE' : 'POST' }
        );
        setUser((prev) => (prev ? { ...prev, wishlist: res.wishlist } : prev));
        if (exists) {
          toast.success('Removed from wishlist.');
        } else if (res.alreadySaved) {
          toast.info('Already in your wishlist.');
        } else {
          toast.success('Saved to wishlist.');
        }
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to update wishlist.');
        return false;
      }
    },
    [user]
  );

  const clearWishlist = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    try {
      await apiRequest('/api/auth/wishlist', { method: 'DELETE' });
      setUser((prev) => (prev ? { ...prev, wishlist: [] } : prev));
      toast.success('Wishlist cleared.');
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to clear wishlist.');
      return false;
    }
  }, [user]);

  const addToCart = useCallback((product: Product, openDrawer = true) => {
    if (product.status !== 'approved') {
      toast.error('Only approved products can be added to the cart.');
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(10, next[idx].quantity + 1), product };
        return next;
      }
      return [...prev, { productId: product.id, quantity: 1, product }];
    });
    if (openDrawer) {
      setCartOpen(true);
    } else {
      toast.success(`${product.name} added to bag.`);
    }
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const updateCartQty = useCallback((productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(10, qty) } : i))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleCompare = useCallback((productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        toast.info('Removed from comparison.');
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        toast.error('You can compare up to 3 products at once.');
        return prev;
      }
      toast.success('Added to comparison.');
      return [...prev, productId];
    });
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const openAiAssistant = useCallback((query?: string) => {
    if (query && query.trim()) {
      setAiInitialQuery(query.trim());
    }
    setAiOpen(true);
  }, []);

  const clearAiInitialQuery = useCallback(() => setAiInitialQuery(''), []);

  const setAiPreferences = useCallback((next: AiPreferences) => {
    setAiPreferencesState({
      categories: next.categories.slice(0, 8),
      maxPrice:
        typeof next.maxPrice === 'number' && Number.isFinite(next.maxPrice) && next.maxPrice >= 0
          ? next.maxPrice
          : null,
      fileTypes: next.fileTypes.slice(0, 8),
      goal: next.goal.slice(0, 180),
    });
  }, []);

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () =>
      Math.round(
        cart.reduce((s, i) => s + getEffectivePrice(i.product.price, i.product.discountPrice) * i.quantity, 0) * 100
      ) / 100,
    [cart]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authLoading,
      authConfig,
      setSession,
      updateUserState,
      refreshAuth,
      logout,
      logoutAll,
      toggleWishlist,
      clearWishlist,
      isWishlisted,
      cart,
      cartCount,
      cartSubtotal,
      addToCart,
      removeFromCart,
      updateCartQty,
      clearCart,
      cartOpen,
      setCartOpen,
      compareIds,
      toggleCompare,
      clearCompare,
      aiOpen,
      setAiOpen,
      aiInitialQuery,
      openAiAssistant,
      clearAiInitialQuery,
      aiPreferences,
      setAiPreferences,
    }),
    [
      user,
      authLoading,
      authConfig,
      setSession,
      updateUserState,
      refreshAuth,
      logout,
      logoutAll,
      toggleWishlist,
      clearWishlist,
      isWishlisted,
      cart,
      cartCount,
      cartSubtotal,
      addToCart,
      removeFromCart,
      updateCartQty,
      clearCart,
      cartOpen,
      compareIds,
      toggleCompare,
      clearCompare,
      aiOpen,
      aiInitialQuery,
      openAiAssistant,
      clearAiInitialQuery,
      aiPreferences,
      setAiPreferences,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
