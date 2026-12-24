import React, { useState } from 'react';
import { stripBidiIsolates } from '@bidiflow/core';

export interface CopySafeButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onCopy'> {
  /** Text to copy. All Unicode BiDi isolate marks (U+2066–U+2069) are stripped automatically. */
  text: string;
  label?: string;
  copiedLabel?: string;
  resetDelayMs?: number;
  onCopied?: (cleanText: string) => void;
}

function fallbackCopy(value: string): void {
  const el = document.createElement('textarea');
  el.value = value;
  el.setAttribute('readonly', '');
  el.style.position = 'fixed';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.select();
  try {
    document.execCommand('copy');
  } finally {
    document.body.removeChild(el);
  }
}

export function CopySafeButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied!',
  resetDelayMs = 1800,
  onCopied,
  style,
  type = 'button',
  ...props
}: CopySafeButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleClick() {
    const cleanText = stripBidiIsolates(text);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(cleanText);
      } catch {
        fallbackCopy(cleanText);
      }
    } else {
      fallbackCopy(cleanText);
    }

    setCopied(true);
    onCopied?.(cleanText);
    window.setTimeout(() => setCopied(false), resetDelayMs);
  }

  return (
    <button
      type={type}
      onClick={handleClick}
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: '0.75rem',
        fontWeight: 600,
        paddingBlock: '0.3rem',
        paddingInline: '0.7rem',
        borderRadius: '999px',
        border: copied ? '1px solid #a7f3d0' : '1px solid #cbd5e1',
        backgroundColor: copied ? '#ecfdf5' : '#f8fafc',
        color: copied ? '#047857' : '#0f172a',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        ...style,
      }}
      {...props}
    >
      {copied ? copiedLabel : label}
    </button>
  );
}
