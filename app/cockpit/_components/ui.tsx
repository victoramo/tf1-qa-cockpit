'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { toast } from 'sonner';

export interface SegOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  title?: string;
  disabled?: boolean;
}

/** Contrôle segmenté (radiogroup) — état actif = fond teinté + soulignement + aria-checked. */
export function Segmented<T extends string>({ value, options, onChange, label, className = '' }: {
  value: T;
  options: SegOption<T>[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex border border-border ${className}`}>
      {(options ?? []).map((o: SegOption<T>, i: number) => {
        const active = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={o.disabled}
            title={o.title ?? o.label}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-1 whitespace-nowrap px-2 py-1 text-[0.7rem] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${i > 0 ? 'border-l border-border' : ''} ${
              active ? 'bg-info/15 text-info shadow-[inset_0_-2px_0_hsl(var(--info))]' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            {Icon && <Icon className="h-3 w-3" aria-hidden />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Bouton bascule contour (aria-pressed). */
export function ToggleBtn({ pressed, onClick, icon: Icon, label, title, tone = 'info' }: {
  pressed: boolean;
  onClick: () => void;
  icon: LucideIcon;
  label: string;
  title?: string;
  tone?: 'info' | 'warning' | 'danger' | 'success';
}) {
  const on = { info: 'border-info/60 bg-info/15 text-info', warning: 'border-warning/60 bg-warning/15 text-warning', danger: 'border-danger/60 bg-danger/15 text-danger', success: 'border-success/60 bg-success/15 text-success' }[tone];
  return (
    <button type="button" aria-pressed={pressed} title={title ?? label} onClick={onClick}
      className={`inline-flex items-center gap-1 whitespace-nowrap border px-2 py-1 text-[0.7rem] font-medium transition-colors ${pressed ? on : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}>
      <Icon className="h-3 w-3" aria-hidden />
      {label}
    </button>
  );
}

export function Bar({ value, tone = 'info', className = '' }: { value: number; tone?: 'info' | 'success' | 'warning' | 'danger' | 'pub' | 'data'; className?: string }) {
  const fill = { info: 'bg-info', success: 'bg-success', warning: 'bg-warning', danger: 'bg-danger', pub: 'bg-pub', data: 'bg-data' }[tone];
  const v = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className={`h-1.5 w-full bg-muted ${className}`} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full transition-[width] duration-300 ${fill}`} style={{ width: `${v}%` }} />
    </div>
  );
}

export function SectionTitle({ icon: Icon, children, right }: { icon: LucideIcon; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-1.5 flex items-center gap-1.5">
      <Icon className="h-3.5 w-3.5 text-info" aria-hidden />
      <h3 className="eyebrow">{children}</h3>
      {right && <div className="ml-auto flex items-center gap-1">{right}</div>}
    </div>
  );
}

export function Kbd({ k }: { k: string }) {
  return <span className="kbd">{k}</span>;
}

export async function copyText(text: string, okMsg = 'Copié dans le presse-papiers.'): Promise<void> {
  try {
    await navigator?.clipboard?.writeText?.(text ?? '');
    toast.success(okMsg);
  } catch (err) {
    console.error('Copie impossible', err);
    toast.error('Copie impossible : autorisez l’accès au presse-papiers.');
  }
}

export function downloadBlob(content: string | Blob, filename: string, type = 'text/plain;charset=utf-8'): void {
  try {
    const blob = typeof content === 'string' ? new Blob([content], { type }) : content;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    console.error('Téléchargement impossible', err);
    toast.error('Téléchargement impossible.');
  }
}
