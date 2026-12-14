import { useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/context/ToastContext';
import { networkService } from '@/services/networkService';
import type { DonorNotification } from '@/types/domain';

interface DonorNotificationsPanelProps {
  notifications: DonorNotification[];
  onRefresh: () => void;
}

export function DonorNotificationsPanel({
  notifications,
  onRefresh,
}: DonorNotificationsPanelProps) {
  const [markingId, setMarkingId] = useState<string | null>(null);
  const { pushToast } = useToast();

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markAsRead(id: string) {
    setMarkingId(id);
    try {
      await networkService.markNotificationRead(id);
      onRefresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update notification', 'error');
    } finally {
      setMarkingId(null);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Recent Notifications"
        subtitle="Urgent match alerts, eligibility updates, and blood bank confirmations"
        action={
          <Badge tone={unreadCount > 0 ? 'primary' : 'success'}>
            {unreadCount} unread
          </Badge>
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="You're all caught up"
          description="Alerts about compatible blood requests and screening status will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((note) => (
            <div
              key={note.id}
              className={`rounded-2xl border p-4 transition ${
                note.read
                  ? 'border-[#E6E9F2] bg-white'
                  : 'border-[#FECDD3] bg-[#FFF1F3]/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {!note.read && (
                    <span className="h-2 w-2 rounded-full bg-[#C6283D]" />
                  )}
                  <p className="font-heading text-sm font-bold text-[#172B4D]">
                    {note.title}
                  </p>
                </div>
                <span className="text-[11px] text-[#667085]">
                  {new Date(note.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#667085]">
                {note.message}
              </p>
              {!note.read && (
                <div className="mt-3 flex justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    isLoading={markingId === note.id}
                    leftIcon={<Check className="h-3.5 w-3.5" />}
                    onClick={() => void markAsRead(note.id)}
                  >
                    Mark as read
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
