export type OhifHandoffResult = {
  viewer_url?: string;
  allowed_viewer_hosts?: string[];
  viewer_base_url?: string;
};

function hostsFromHandoff(handoff: OhifHandoffResult): string[] {
  if (Array.isArray(handoff.allowed_viewer_hosts) && handoff.allowed_viewer_hosts.length) {
    return handoff.allowed_viewer_hosts.map(String);
  }
  const bases = [handoff.viewer_base_url, handoff.viewer_url].filter((u): u is string => typeof u === 'string');
  const hosts = new Set<string>();
  for (const base of bases) {
    try {
      hosts.add(new URL(base).hostname);
    } catch {
      /* ignore */
    }
  }
  return [...hosts];
}

/** True when the app may open the viewer URL in a new tab (same-origin or handler allow-list). */
export function mayOpenViewerInNewTab(viewerUrl: string, handoff: OhifHandoffResult, origin = window.location.origin): boolean {
  try {
    const parsed = new URL(viewerUrl);
    if (parsed.origin === origin) return true;
    return hostsFromHandoff(handoff).includes(parsed.hostname);
  } catch {
    return false;
  }
}

export function openViewerIfAllowed(viewerUrl: string, handoff: OhifHandoffResult): 'opened' | 'link_only' {
  if (!mayOpenViewerInNewTab(viewerUrl, handoff)) return 'link_only';
  window.open(viewerUrl, '_blank', 'noopener,noreferrer');
  return 'opened';
}