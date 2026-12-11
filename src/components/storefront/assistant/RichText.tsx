'use client';

import React from 'react';
import Link from 'next/link';
import { stripMarkers } from '@/lib/assistant/types';

/**
 * Light markdown for assistant replies: paragraphs, bullet/numbered lists,
 * **bold** and [label](link). Builds React elements (never raw HTML), and only
 * store paths, https and wa.me links become links.
 */
function inline(text: string, onNavigate?: () => void): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]{1,80})\]\(([^)\s]{1,300})\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      out.push(<strong key={key++} className="font-semibold">{m[1]}</strong>);
    } else {
      const [label, href] = [m[2], m[3]];
      if (/^\/(?!\/)[\w\-/?=&#.%]*$/.test(href)) {
        out.push(
          <Link key={key++} href={href} onClick={onNavigate} className="font-semibold text-[#8A6A2E] dark:text-secondary underline underline-offset-2 hover:no-underline">
            {label}
          </Link>
        );
      } else if (/^https:\/\//i.test(href)) {
        out.push(
          <a key={key++} href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#8A6A2E] dark:text-secondary underline underline-offset-2 hover:no-underline">
            {label}
          </a>
        );
      } else {
        out.push(label);
      }
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function RichText({ text, onNavigate }: { text: string; onNavigate?: () => void }) {
  const clean = stripMarkers(text);
  const blocks = clean.split(/\n{2,}/);
  return (
    <div className="space-y-2">
      {blocks.map((block, bi) => {
        const lines = block.split('\n').filter((l) => l.trim());
        const isList = lines.length > 0 && lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l));
        if (isList) {
          const ordered = /^\s*\d/.test(lines[0]);
          const Tag = ordered ? 'ol' : 'ul';
          return (
            <Tag key={bi} className={`${ordered ? 'list-decimal' : 'list-disc'} pl-4 space-y-1 marker:text-secondary`}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ''), onNavigate)}</li>
              ))}
            </Tag>
          );
        }
        return (
          <p key={bi}>
            {lines.map((l, li) => (
              <React.Fragment key={li}>
                {li > 0 && <br />}
                {inline(l.replace(/^#+\s*/, ''), onNavigate)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
