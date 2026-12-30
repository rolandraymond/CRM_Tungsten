import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDefaultApiBaseUrl, STORAGE_KEYS } from '../config';
import type { AdminStatus, AuthSession, Workspace, WorkspaceRole } from '../types';

export type Lang = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  ink: string;
  muted: string;
  brand: string;
  brandDark: string;
  brandText: string;
  emerald: string;
  emeraldBg: string;
  rose: string;
  roseBg: string;
  blue: string;
  blueBg: string;
  amberBg: string;
  purple: string;
  purpleBg: string;
}

const LIGHT_COLORS: ThemeColors = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  ink: '#0F172A',
  muted: '#64748B',
  brand: '#FFC208',
  brandDark: '#D97706',
  brandText: '#18181B',
  emerald: '#059669',
  emeraldBg: '#ECFDF5',
  rose: '#E11D48',
  roseBg: '#FFF1F2',
  blue: '#2563EB',
  blueBg: '#EFF6FF',
  amberBg: '#FFFBEB',
  purple: '#7C3AED',
  purpleBg: '#F5F3FF',
};

const DARK_COLORS: ThemeColors = {
  bg: '#0B1120',
  surface: '#111827',
  surfaceAlt: '#1E293B',
  border: '#334155',
  ink: '#F8FAFC',
  muted: '#94A3B8',
  brand: '#FFC208',
  brandDark: '#F59E0B',
  brandText: '#18181B',
  emerald: '#34D399',
  emeraldBg: 'rgba(16,185,129,0.14)',
  rose: '#FB7185',
  roseBg: 'rgba(244,63,94,0.14)',
  blue: '#60A5FA',
  blueBg: 'rgba(59,130,246,0.14)',
  amberBg: 'rgba(245,158,11,0.14)',
  purple: '#A78BFA',
  purpleBg: 'rgba(139,92,246,0.14)',
};

const LEAD_STATUS_EN: Record<string, string> = {
  'جديد': 'New',
  'قيد المتابعة': 'In Progress',
  'عقد': 'Contract',
  'تم الفوز': 'Won Deal',
  'عميل': 'Client',
  'خاسر': 'Lost',
};

const DEAL_STAGE_EN: Record<string, string> = {
  'مكالمة': 'Call',
  'زيارة': 'Visit',
  'عرض سعر': 'Proposal',
  'عقد': 'Contract',
  'عميل': 'Client',
  'خسارة مغلقة': 'Closed Lost',
  'غير مؤهل': 'Unqualified',
  'فقدان العميل': 'Churned',
};

const ACTIVITY_STATUS_EN: Record<string, string> = {
  'معاودة الاتصال': 'Call Back',
  'مهتم': 'Interested',
  'اهتمام مستقبلي': 'Future Interest',
  'غير مهتم': 'Not Interested',
  'اجتماع': 'Meeting',
};

const MEETING_STATUS_EN: Record<string, string> = {
  'محجوز': 'Booked',
  'حضر': 'Show Up',
  'لم يحضر': 'No Show',
  'ملغي': 'Cancelled',
};

const ACTIVITY_TYPE_EN: Record<string, string> = {
  'مكالمة': 'Call',
  'اجتماع': 'Meeting',
  'ملاحظة': 'Note',
  'مهمة': 'Task',
  'متابعة': 'Follow-up',
};

const COMPLETION_STATUS_EN: Record<string, string> = {
  'قيد الانتظار': 'Pending',
  'مكتمل': 'Completed',
  'ملغي': 'Cancelled',
};

interface AppContextType {
  ready: boolean;
  apiBaseUrl: string;
  setApiBaseUrl: (url: string) => Promise<void>;
  session: AuthSession | null;
  adminStatus: AdminStatus | null;
  signIn: (email: string, password: string, overrideUrl?: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;

  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  setActiveWorkspace: (ws: Workspace) => void;
  userRole: WorkspaceRole | null;
  isPlatformAdmin: boolean;
  isOwner: boolean;
  isManager: boolean;
  isSales: boolean;
  isClinicUser: boolean;
  viewMode: 'crm' | 'clinic';
  canSwitchView: boolean;
  effectiveClinicView: boolean;
  toggleViewMode: () => void;
  refreshWorkspaces: () => Promise<void>;
  apiFetch: <T = any>(path: string, init?: RequestInit) => Promise<T>;

  lang: Lang;
  ar: boolean;
  toggleLang: () => void;
  tr: (arText: string, enText: string) => string;
  fmtNum: (n: number | string | null | undefined) => string;
  fmtCurrency: (n: number | string | null | undefined) => string;
  fmtDate: (d: string | Date | null | undefined, withTime?: boolean) => string;
  labelLeadStatus: (s?: string | null) => string;
  labelDealStage: (s?: string | null) => string;
  labelActivityStatus: (s?: string | null) => string;
  labelMeetingStatus: (s?: string | null) => string;
  labelActivityType: (s?: string | null) => string;
  labelCompletionStatus: (s?: string | null) => string;

  theme: ThemeMode;
  colors: ThemeColors;
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [apiBaseUrl, setApiBaseUrlState] = useState<string>(getDefaultApiBaseUrl());
  const [session, setSession] = useState<AuthSession | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspaceState] = useState<Workspace | null>(null);
  const [userRole, setUserRole] = useState<WorkspaceRole | null>(null);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);

  const [lang, setLang] = useState<Lang>('ar');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [viewMode, setViewMode] = useState<'crm' | 'clinic'>('crm');

  const ar = lang === 'ar';
  const colors = theme === 'dark' ? DARK_COLORS : LIGHT_COLORS;

  const setApiBaseUrl = useCallback(async (url: string) => {
    const clean = url.trim().replace(/\/+$/, '');
    setApiBaseUrlState(clean || getDefaultApiBaseUrl());
    await AsyncStorage.setItem(STORAGE_KEYS.API_URL, clean || getDefaultApiBaseUrl());
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Lang = prev === 'ar' ? 'en' : 'ar';
      void AsyncStorage.setItem(STORAGE_KEYS.LANG, next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      void AsyncStorage.setItem(STORAGE_KEYS.THEME, next);
      return next;
    });
  }, []);

  const apiFetch = useCallback(
    async <T = any>(path: string, init?: RequestInit): Promise<T> => {
      const headers = new Headers(init?.headers || {});
      if (session?.access_token) {
        headers.set('Authorization', `Bearer ${session.access_token}`);
      }
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(`${apiBaseUrl}${path}`, {
        ...init,
        headers,
      });
      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const j = await res.json();
          msg = j.message || j.error?.message || j.error || msg;
        } catch {
          // ignore
        }
        if (res.status === 401) {
          setSession(null);
          setAdminStatus(null);
          void AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
        }
        throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
      }
      return res.json() as Promise<T>;
    },
    [apiBaseUrl, session?.access_token]
  );

  const loadUserContext = useCallback(
    async (tok: string, baseUrl: string) => {
      const headers = { Authorization: `Bearer ${tok}` };
      const statusRes = await fetch(`${baseUrl}/api/admin/status`, { headers });
      if (!statusRes.ok) {
        if (statusRes.status === 401) throw new Error('SESSION_EXPIRED');
        throw new Error(`HTTP ${statusRes.status}`);
      }
      const statusData = (await statusRes.json()) as AdminStatus;
      setAdminStatus(statusData);

      try {
        const wsRes = await fetch(`${baseUrl}/api/crm/workspaces`, { headers });
        if (wsRes.ok) {
          const wsJson = await wsRes.json();
          const list: Workspace[] = wsJson.workspaces || [];
          setWorkspaces(list);
          setIsPlatformAdmin(Boolean(wsJson.is_platform_admin));
          if (list.length > 0) {
            const savedId = await AsyncStorage.getItem(STORAGE_KEYS.WORKSPACE_ID);
            const found = list.find((w) => w.id === savedId) || list[0];
            setActiveWorkspaceState(found);
            setUserRole(found.my_role || (wsJson.is_platform_admin ? 'owner' : 'sales'));
          } else {
            setActiveWorkspaceState(null);
            setUserRole(null);
          }
        } else {
          setWorkspaces([]);
          setActiveWorkspaceState(null);
          setUserRole(null);
        }
      } catch {
        setWorkspaces([]);
        setActiveWorkspaceState(null);
        setUserRole(null);
      }
    },
    []
  );

  useEffect(() => {
    (async () => {
      try {
        const [, savedLang, savedTheme, savedSessionRaw] = await Promise.all([
          AsyncStorage.removeItem(STORAGE_KEYS.API_URL),
          AsyncStorage.getItem(STORAGE_KEYS.LANG),
          AsyncStorage.getItem(STORAGE_KEYS.THEME),
          AsyncStorage.getItem(STORAGE_KEYS.SESSION),
        ]);
        const effectiveUrl = getDefaultApiBaseUrl();
        setApiBaseUrlState(effectiveUrl);
        if (savedLang === 'en' || savedLang === 'ar') setLang(savedLang);
        if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme);

        if (savedSessionRaw) {
          const parsed: AuthSession = JSON.parse(savedSessionRaw);
          if (parsed?.access_token && parsed.expires_at > Date.now() / 1000) {
            try {
              const sRes = await fetch(`${effectiveUrl}/api/auth/session`, {
                headers: { Authorization: `Bearer ${parsed.access_token}` },
              });
              if (sRes.ok) {
                const { session: fresh } = await sRes.json();
                setSession(fresh);
                await AsyncStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(fresh));
                await loadUserContext(fresh.access_token, effectiveUrl);
              } else {
                await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
              }
            } catch {
              // Keep offline / allow retry
            }
          } else {
            await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
          }
        }
      } finally {
        setReady(true);
      }
    })();
  }, [loadUserContext]);

  const signIn = useCallback(
    async (email: string, password: string, overrideUrl?: string): Promise<string | null> => {
      const targetUrl = (overrideUrl || apiBaseUrl).trim().replace(/\/+$/, '');
      try {
        const res = await fetch(`${targetUrl}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const payload = await res.json();
        if (!res.ok || !payload.session) {
          return (
            payload?.error?.message ||
            payload?.message ||
            (ar ? 'بيانات الدخول غير صحيحة' : 'Invalid email or password')
          );
        }
        const sess: AuthSession = payload.session;
        setSession(sess);
        await AsyncStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(sess));
        await loadUserContext(sess.access_token, targetUrl);
        return null;
      } catch (err: any) {
        return ar
          ? `تعذّر الاتصال بالسيرفر (${targetUrl}). تأكد من الشبكة أو عنوان السيرفر.`
          : `Unable to reach server (${targetUrl}). Check network or Server URL.`;
      }
    },
    [apiBaseUrl, ar, loadUserContext]
  );

  const signOut = useCallback(async () => {
    try {
      if (session?.access_token) {
        await fetch(`${apiBaseUrl}/api/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
      }
    } catch {
      // ignore
    } finally {
      setSession(null);
      setAdminStatus(null);
      setWorkspaces([]);
      setActiveWorkspaceState(null);
      setUserRole(null);
      await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  }, [apiBaseUrl, session?.access_token]);

  const refreshAuth = useCallback(async () => {
    if (session?.access_token) {
      await loadUserContext(session.access_token, apiBaseUrl);
    }
  }, [apiBaseUrl, loadUserContext, session?.access_token]);

  const refreshWorkspaces = useCallback(async () => {
    if (session?.access_token) {
      await loadUserContext(session.access_token, apiBaseUrl);
    }
  }, [apiBaseUrl, loadUserContext, session?.access_token]);

  const setActiveWorkspace = useCallback((ws: Workspace) => {
    setActiveWorkspaceState(ws);
    setUserRole(ws.my_role || 'sales');
    void AsyncStorage.setItem(STORAGE_KEYS.WORKSPACE_ID, ws.id);
  }, []);

  const isOwner = Boolean(
    adminStatus?.is_owner ||
      adminStatus?.is_admin ||
      adminStatus?.is_company_owner ||
      adminStatus?.is_brand_owner ||
      userRole === 'owner' ||
      userRole === 'company_owner' ||
      userRole === 'brand_owner'
  );
  const isManager = Boolean(
    adminStatus?.is_manager ||
      adminStatus?.is_company_manager ||
      adminStatus?.is_brand_manager ||
      userRole === 'manager' ||
      userRole === 'company_manager' ||
      userRole === 'brand_manager'
  );
  const isSales = Boolean(!isOwner && !isManager && (adminStatus?.is_sales || userRole === 'sales'));
  const isClinicUser = Boolean(
    adminStatus?.is_clinic_user &&
      !isOwner &&
      !isManager &&
      !isSales &&
      !adminStatus?.is_client_company &&
      !adminStatus?.is_client_brand
  );
  const hasClinicAccess = Boolean(adminStatus?.is_clinic_user || adminStatus?.clinic_name);
  const hasCrmAccess = Boolean(isOwner || isManager || isSales);
  const canSwitchView =
    !adminStatus?.is_client_company &&
    !adminStatus?.is_client_brand &&
    ((hasCrmAccess && hasClinicAccess) || (isOwner && activeWorkspace?.workspace_type !== 'client_brand'));
  const effectiveClinicView = isClinicUser || (canSwitchView && viewMode === 'clinic');

  const toggleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === 'crm' ? 'clinic' : 'crm'));
  }, []);

  const tr = useCallback((arText: string, enText: string) => (ar ? arText : enText), [ar]);

  const fmtNum = useCallback((n: number | string | null | undefined) => {
    const num = Number(n ?? 0);
    if (!Number.isFinite(num)) return '0';
    return num.toLocaleString('en-US');
  }, []);

  const fmtCurrency = useCallback(
    (n: number | string | null | undefined) => {
      const num = Number(n ?? 0);
      if (!Number.isFinite(num)) return ar ? '0 ج.م' : '0 EGP';
      return `${num.toLocaleString('en-US')} ${ar ? 'ج.م' : 'EGP'}`;
    },
    [ar]
  );

  const fmtDate = useCallback(
    (d: string | Date | null | undefined, withTime = false) => {
      if (!d) return '—';
      const date = typeof d === 'string' ? new Date(d) : d;
      if (Number.isNaN(date.getTime())) return '—';
      const locale = ar ? 'ar-EG-u-nu-latn' : 'en-US';
      return withTime
        ? date.toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
    },
    [ar]
  );

  const value = useMemo<AppContextType>(
    () => ({
      ready,
      apiBaseUrl,
      setApiBaseUrl,
      session,
      adminStatus,
      signIn,
      signOut,
      refreshAuth,
      workspaces,
      activeWorkspace,
      setActiveWorkspace,
      userRole,
      isPlatformAdmin,
      isOwner,
      isManager,
      isSales,
      isClinicUser,
      viewMode,
      canSwitchView,
      effectiveClinicView,
      toggleViewMode,
      refreshWorkspaces,
      apiFetch,
      lang,
      ar,
      toggleLang,
      tr,
      fmtNum,
      fmtCurrency,
      fmtDate,
      labelLeadStatus: (s) => (!s ? '' : ar ? s : LEAD_STATUS_EN[s] || s),
      labelDealStage: (s) => (!s ? '' : ar ? s : DEAL_STAGE_EN[s] || s),
      labelActivityStatus: (s) => (!s ? '' : ar ? s : ACTIVITY_STATUS_EN[s] || s),
      labelMeetingStatus: (s) => (!s ? '' : ar ? s : MEETING_STATUS_EN[s] || s),
      labelActivityType: (s) => (!s ? '' : ar ? s : ACTIVITY_TYPE_EN[s] || s),
      labelCompletionStatus: (s) => (!s ? '' : ar ? s : COMPLETION_STATUS_EN[s] || s),
      theme,
      colors,
      toggleTheme,
    }),
    [
      ready,
      apiBaseUrl,
      setApiBaseUrl,
      session,
      adminStatus,
      signIn,
      signOut,
      refreshAuth,
      workspaces,
      activeWorkspace,
      setActiveWorkspace,
      userRole,
      isPlatformAdmin,
      isOwner,
      isManager,
      isSales,
      isClinicUser,
      viewMode,
      canSwitchView,
      effectiveClinicView,
      toggleViewMode,
      refreshWorkspaces,
      apiFetch,
      lang,
      ar,
      toggleLang,
      tr,
      fmtNum,
      fmtCurrency,
      fmtDate,
      theme,
      colors,
      toggleTheme,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
