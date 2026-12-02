'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const pendingKey = 'case-list:opening';
const scrollKey = 'case-list:return-scroll';

type Visit = { list: string; detail: string; scroll: number };
type DetailEntry = Visit & { historyLength: number };

function takeSaved(key: string): Visit | null {
  try {
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function save(key: string, value: Visit) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The ordinary links and browser Back still work without storage.
  }
}

function previousList(list: string) {
  // A new tab has no preceding list history entry. Older browsers use the click record.
  type BrowserHistory = { activation?: { from?: { url?: string } } };
  const previous = (window as Window & { navigation?: BrowserHistory }).navigation?.activation?.from?.url;
  if (!previous) return null;
  const url = new URL(previous);
  return url.origin === location.origin && url.pathname === list ? url : null;
}

function plainClick(event: MouseEvent) {
  return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

export function CaseListHistory() {
  const pathname = usePathname();
  useEffect(() => {
    const list = pathname.startsWith('/en/') ? '/en/case' : '/zh/case';
    if (pathname === list) {
      const listUrl = location.pathname + location.search;
      function restore() {
        const visit = takeSaved(scrollKey) ?? history.state?.caseListPosition;
        if (visit?.list === listUrl && Number.isFinite(visit.scroll)) {
          requestAnimationFrame(() => window.scrollTo({ top: visit.scroll, behavior: 'instant' }));
        }
      }
      function remember(event: MouseEvent) {
        if (event.defaultPrevented || !plainClick(event) || !(event.target instanceof Element)) return;
        const card = event.target.closest<HTMLAnchorElement>('a.case-record-content');
        if (!card || (card.target && card.target !== '_self') || card.origin !== location.origin) return;
        const visit = { list: listUrl, detail: card.pathname, scroll: window.scrollY };
        history.replaceState({ ...history.state, caseListPosition: visit }, '');
        save(pendingKey, visit);
      }
      restore();
      window.addEventListener('pageshow', restore);
      document.addEventListener('click', remember);
      return () => {
        window.removeEventListener('pageshow', restore);
        document.removeEventListener('click', remember);
      };
    }

    const pending = takeSaved(pendingKey);
    let entry: DetailEntry | undefined = history.state?.caseListEntry;
    const previous = previousList(list);
    const sourceUrl = previous?.href ?? document.referrer;
    if (!entry && pending?.detail === pathname && sourceUrl === location.origin + pending.list
      && new URL(sourceUrl).pathname === list) {
      entry = { ...pending, historyLength: history.length };
    } else if (!entry && previous && previous.href === document.referrer) {
      // A visitor can follow the native card link before the list code has loaded.
      entry = { list: previous.pathname + previous.search, detail: pathname, scroll: 0, historyLength: history.length };
    }
    if (!entry || entry.detail !== pathname || location.search) return;
    const stored = new URL(entry.list, location.origin);
    if (stored.origin !== location.origin || stored.pathname !== list) return;
    history.replaceState({ ...history.state, caseListEntry: entry }, '');
    const source = entry;
    function returnToList(event: MouseEvent) {
      if (!plainClick(event) || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('nav[aria-label="Breadcrumb"] a, nav.case-breadcrumb a, a[data-case-return]');
      if (!link || link.origin !== location.origin || link.pathname !== list || (link.target && link.target !== '_self')) return;
      event.preventDefault();
      event.stopPropagation();
      if (!location.hash && history.length === source.historyLength) {
        history.back();
      } else {
        // Fragment navigation can add intervening history entries.
        save(scrollKey, source);
        location.assign(source.list);
      }
    }
    document.addEventListener('click', returnToList, true);
    return () => document.removeEventListener('click', returnToList, true);
  }, [pathname]);
  return null;
}
