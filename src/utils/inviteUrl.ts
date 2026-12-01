import { useEffect, useState } from 'react';

const CUSTOM_URL_STORAGE_KEY = 'smysloteka_custom_public_url';

export interface InviteConfigResponse {
  currentOrigin: string;
  sharedOrigin: string | null;
  isPreviewDevHost: boolean;
  sharedOriginLive: boolean;
  configuredPublicUrl: string | null;
}

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function buildInviteUrl(baseOrigin: string, classCode?: string): string {
  const cleanOrigin = (
    baseOrigin ||
    (typeof window !== 'undefined' ? window.location.origin : '')
  ).replace(/\/+$/, '');

  if (classCode && classCode.trim()) {
    return `${cleanOrigin}/?join=${encodeURIComponent(classCode.trim().toUpperCase())}`;
  }
  return `${cleanOrigin}/?entry=student`;
}

export function useInviteBaseUrl() {
  const fallbackOrigin =
    typeof window !== 'undefined' ? window.location.origin.replace(/\/+$/, '') : '';
  const fallbackIsDev = /^https?:\/\/ais-dev-/i.test(fallbackOrigin);
  const fallbackShared = fallbackIsDev
    ? fallbackOrigin.replace(/^(https?:\/\/)ais-dev-/i, '$1ais-pre-')
    : null;

  const [config, setConfig] = useState<InviteConfigResponse>({
    currentOrigin: fallbackOrigin,
    sharedOrigin: fallbackShared,
    isPreviewDevHost: fallbackIsDev,
    sharedOriginLive: false,
    configuredPublicUrl: null,
  });

  const [customBaseUrl, setCustomBaseUrlState] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      return window.localStorage.getItem(CUSTOM_URL_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [selectedTarget, setSelectedTarget] = useState<'auto' | 'shared' | 'current' | 'custom'>('auto');

  useEffect(() => {
    let active = true;
    fetch('/api/invite-config', {
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: InviteConfigResponse | null) => {
        if (active && data) {
          setConfig(data);
        }
      })
      .catch(() => {
        // Keep client fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const setCustomBaseUrl = (url: string) => {
    const normalized = url.trim() ? normalizeBaseUrl(url) : '';
    setCustomBaseUrlState(normalized);
    if (normalized) {
      setSelectedTarget('custom');
    } else {
      setSelectedTarget('auto');
    }
    try {
      if (normalized) {
        window.localStorage.setItem(CUSTOM_URL_STORAGE_KEY, normalized);
      } else {
        window.localStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  let activeBaseUrl = config.currentOrigin || fallbackOrigin;
  if (selectedTarget === 'custom' && customBaseUrl) {
    activeBaseUrl = customBaseUrl;
  } else if (selectedTarget === 'shared' && config.sharedOrigin) {
    activeBaseUrl = config.sharedOrigin;
  } else if (selectedTarget === 'current') {
    activeBaseUrl = config.currentOrigin || fallbackOrigin;
  } else {
    // 'auto'
    if (customBaseUrl) {
      activeBaseUrl = customBaseUrl;
    } else if (config.configuredPublicUrl) {
      activeBaseUrl = config.configuredPublicUrl;
    } else if (config.isPreviewDevHost && config.sharedOrigin && config.sharedOriginLive) {
      activeBaseUrl = config.sharedOrigin;
    } else {
      activeBaseUrl = config.currentOrigin || fallbackOrigin;
    }
  }

  const isTargetingPrivateDev = /^https?:\/\/ais-dev-/i.test(activeBaseUrl);

  return {
    activeBaseUrl,
    currentOrigin: config.currentOrigin || fallbackOrigin,
    sharedOrigin: config.sharedOrigin,
    isPreviewDevHost: config.isPreviewDevHost,
    sharedOriginLive: config.sharedOriginLive,
    isTargetingPrivateDev,
    customBaseUrl,
    setCustomBaseUrl,
    selectedTarget,
    setSelectedTarget,
  };
}
