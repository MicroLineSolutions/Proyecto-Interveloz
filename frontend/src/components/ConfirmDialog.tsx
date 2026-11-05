import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

interface ConfirmDialogProps {
  /** Indica si el diálogo está abierto. */
  open: boolean;
  /** Callback al cerrar (cancelar). */
  onClose: () => void;
  /** Callback al confirmar. */
  onConfirm: () => void;
  /** Título del diálogo. */
  title: string;
  /** Mensaje de confirmación. */
  message: ReactNode;
  /** Texto del botón de confirmar. */
  confirmText?: string;
  /** Texto del botón de cancelar. */
  cancelText?: string;
  /** Variante del botón confirmar. */
  variant?: 'danger' | 'primary' | 'secondary';
  /** Indica si hay una petición en curso. */
  loading?: boolean;
  /** Mostrar input de confirmación (escribir texto para confirmar). */
  requireInput?: boolean;
  /** Texto que debe escribir el usuario para confirmar. */
  requiredInputValue?: string;
  /** Placeholder del input de confirmación. */
  inputPlaceholder?: string;
}

/** Diálogo de confirmación accesible para acciones destructivas. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'danger',
  loading = false,
  requireInput = false,
  requiredInputValue,
  inputPlaceholder,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (open) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      document.body.style.overflow = 'hidden';
      setInputValue('');
      setTimeout(() => {
        if (requireInput) {
          inputRef.current?.focus();
        } else {
          const cancelBtn = dialogRef.current?.querySelector<HTMLButtonElement>('[data-action="cancel"]');
          cancelBtn?.focus();
        }
      }, 0);
    } else {
      document.body.style.overflow = '';
      previousActiveElement.current?.focus();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open, requireInput]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const canConfirm = !requireInput || inputValue === requiredInputValue;

  const confirmButtonClass = variant === 'danger'
    ? 'bg-red-600 hover:bg-red-700 text-white'
    : variant === 'primary'
    ? 'bg-navy-900 hover:bg-navy-800 text-white'
    : 'bg-slate-600 hover:bg-slate-700 text-white';

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div
        ref={dialogRef}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 id="confirm-title" className="text-xl font-bold text-navy-900">
            {title}
          </h2>
        </div>

        <div className="p-6 space-y-4">
          <div className="text-slate-700">{message}</div>

          {requireInput && (
            <div>
              <label className="label block mb-1">
                Escribe <span className="font-mono text-navy-900">"{requiredInputValue}"</span> para confirmar
              </label>
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={inputPlaceholder}
                className="input"
                disabled={loading}
                autoComplete="off"
              />
            </div>
          )}
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl">
          <button
            data-action="cancel"
            onClick={onClose}
            className="btn-secondary flex-1"
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            onClick={() => {
              if (canConfirm) onConfirm();
            }}
            className={`btn-primary flex-1 ${confirmButtonClass}`}
            disabled={loading || !canConfirm}
          >
            {loading ? 'Procesando…' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}