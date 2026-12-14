import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';

export interface ConfirmActionConfig {
  title: string;
  description: string;
  confirmLabel: string;
  variant?: 'primary' | 'success' | 'secondary';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  onConfirm: (reason: string) => Promise<void>;
}

export function AdminConfirmDialog({
  config,
  onClose,
}: {
  config: ConfirmActionConfig | null;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setReason('');
    setBusy(false);
  }, [config]);

  if (!config) return null;

  async function handleConfirm() {
    if (!config) return;
    setBusy(true);
    try {
      await config.onConfirm(reason);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(config)} onClose={onClose} title={config.title}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs leading-relaxed text-[#92400E]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{config.description}</span>
        </div>

        {config.requireReason && (
          <Textarea
            label={config.reasonLabel ?? 'Administrative Justification / Audit Note'}
            placeholder={
              config.reasonPlaceholder ?? 'Provide reason for audit compliance log...'
            }
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant={config.variant ?? 'primary'}
            isLoading={busy}
            onClick={() => void handleConfirm()}
          >
            {config.confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
