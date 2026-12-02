import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="nb-card w-full max-w-md bg-[#F4F0E6] p-6">
        <div className="flex items-start justify-between gap-4 border-b-[3px] border-black pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#FF3EA5] border-[3px] border-black flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-black" strokeWidth={2.5} />
            </div>
            <h2
              id="confirm-dialog-title"
              className="font-display text-lg uppercase tracking-tight"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="nb-btn-sm bg-white p-1.5"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-sm font-medium leading-relaxed text-black">
          {message}
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="nb-btn-sm bg-white px-4 py-2.5 text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="nb-btn bg-[#FF3EA5] text-black px-5 py-2.5 text-xs"
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
