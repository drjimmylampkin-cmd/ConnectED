'use client';

import { useEffect, useRef, useCallback } from 'react';
import { X } from 'lucide-react';
import { clsx } from 'clsx';

const FOCUSABLE = [
  'a[href]', 'area[href]', 'input:not([disabled])', 'select:not([disabled])',
  'textarea:not([disabled])', 'button:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(', ');

export interface ModalProps {
  open:        boolean;
  onClose:     () => void;
  title?:      string;
  description?: string;
  children:    React.ReactNode;
  maxWidth?:   'sm' | 'md' | 'lg' | 'xl';
  /** Don't close on backdrop click */
  persistent?: boolean;
  className?:  string;
}

const MAX_WIDTH = { sm: '24rem', md: '32rem', lg: '42rem', xl: '56rem' };

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth    = 'md',
  persistent  = false,
  className,
}: ModalProps) {
  const panelRef   = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<Element | null>(null);

  // Save the element that had focus before opening, restore on close
  useEffect(() => {
    if (open) {
      triggerRef.current = document.activeElement;
      // Move focus to the panel (or first focusable element)
      requestAnimationFrame(() => {
        const first = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
        (first ?? panelRef.current)?.focus();
      });
    } else {
      (triggerRef.current as HTMLElement | null)?.focus();
    }
  }, [open]);

  // Trap focus inside the panel
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!open) return;

    if (e.key === 'Escape' && !persistent) {
      e.preventDefault();
      onClose();
      return;
    }

    if (e.key !== 'Tab') return;

    const focusable = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [],
    ).filter(el => !el.closest('[aria-hidden="true"]'));

    if (focusable.length === 0) return;

    const first = focusable[0];
    const last  = focusable[focusable.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
    }
  }, [open, onClose, persistent]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Prevent body scroll while open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  const labelId = title ? 'modal-title' : undefined;
  const descId  = description ? 'modal-desc' : undefined;

  return (
    <div
      className="modal-overlay"
      onClick={persistent ? undefined : onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        aria-describedby={descId}
        tabIndex={-1}
        className={clsx('modal-panel', className)}
        style={{ maxWidth: MAX_WIDTH[maxWidth] }}
        onClick={e => e.stopPropagation()}
      >
        {(title || onClose) && (
          <div className="flex items-center justify-between px-6 py-4"
            style={{ borderBottom: '1px solid var(--t-border)' }}>
            {title && (
              <div>
                <h2 id={labelId} className="text-base font-semibold" style={{ color: 'var(--t-text)' }}>
                  {title}
                </h2>
                {description && (
                  <p id={descId} className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
                    {description}
                  </p>
                )}
              </div>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg transition-colors ml-auto shrink-0"
              style={{ color: 'var(--t-text-muted)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
              onMouseLeave={e => (e.currentTarget.style.background = '')}
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

/** Convenience footer row for Modal action buttons */
export function ModalFooter({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={clsx('flex items-center justify-end gap-3 px-6 pb-5 -mt-2', className)}>
      {children}
    </div>
  );
}
