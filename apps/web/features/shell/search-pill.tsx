'use client';

import { useEffect, useRef } from 'react';

import { SuggestFor } from '@/features/search/suggest-for';

import { HeaderIcon } from './header-icons';

/** Typing in a field of its own: "/" is a character there, not the shortcut. */
const typing = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/**
 * The header's Search: a field that is always open on wide screens, because finding a pack by name is what most visits are
 * for. Enter opens /search; "/" anywhere on the page puts the cursor in it; suggestions while typing (D-160, loaded on the
 * first focus or hover). The look is CSS (app/globals.css, .site-search).
 */
export function SearchPill(): React.JSX.Element {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const slash = (e: KeyboardEvent): void => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || !input.current?.offsetParent) return;
      e.preventDefault();
      input.current.focus();
    };
    document.addEventListener('keydown', slash);
    return () => document.removeEventListener('keydown', slash);
  }, []);
  return (
    <form
      action="/search"
      role="search"
      className="site-search"
    >
      <HeaderIcon name="search" />
      <input ref={input} type="search" name="q" maxLength={100} placeholder="Search bhujia, gongura, sarees" aria-label="Search" aria-keyshortcuts="/" />
      <SuggestFor input={input} />
    </form>
  );
}
