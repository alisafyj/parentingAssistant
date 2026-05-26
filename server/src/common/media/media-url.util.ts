/**
 * 静态资源 CDN URL 解析：库内仍存 /assets/... 相对路径，对外返回完整 URL。
 */

/** 小程序 TabBar 图标保留本地路径，不走 CDN */
export const LOCAL_ONLY_ASSET_PREFIXES = ['/assets/icons/'] as const;

export function getMediaCdnBaseUrl(raw?: string | null): string {
  return (raw ?? '').trim().replace(/\/$/, '');
}

export function shouldResolveMediaPath(path: string): boolean {
  if (!path.startsWith('/assets/')) {
    return false;
  }
  return !LOCAL_ONLY_ASSET_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export function resolveMediaUrl(
  path: string | null | undefined,
  cdnBaseUrl: string,
): string | null {
  if (path === null || path === undefined || path === '') {
    return path ?? null;
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!shouldResolveMediaPath(normalized)) {
    // 非 /assets/ 资源路径（JWT、UUID、日期等）必须原样返回，不能强加 '/'
    return path;
  }
  const base = getMediaCdnBaseUrl(cdnBaseUrl);
  if (!base) {
    return normalized;
  }
  return `${base}${normalized}`;
}

export function resolveMediaPayload<T>(payload: T, cdnBaseUrl: string): T {
  const base = getMediaCdnBaseUrl(cdnBaseUrl);
  if (!base) {
    return payload;
  }
  return walkValue(payload, base) as T;
}

function walkValue(value: unknown, cdnBaseUrl: string): unknown {
  if (typeof value === 'string') {
    return resolveMediaUrl(value, cdnBaseUrl) ?? value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => walkValue(item, cdnBaseUrl));
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const next: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(record)) {
      next[key] = walkValue(nested, cdnBaseUrl);
    }
    return next;
  }
  return value;
}
