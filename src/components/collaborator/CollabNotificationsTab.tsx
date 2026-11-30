import React from 'react';
import { Bell, Check, CheckCheck, ExternalLink } from 'lucide-react';
import { formatDateEs } from '../../lib/utils';
import { UserNotification } from '../../types/editorial';
import { EditorialButton, EmptyState } from '../ui/EditorialPrimitives';

interface CollabNotificationsTabProps {
  notifications: UserNotification[];
  onMarkRead: (notifId: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onNavigate: (path: string) => void;
}

export const CollabNotificationsTab: React.FC<CollabNotificationsTabProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}) => {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--editorial-border)] pb-4">
        <div>
          <h3 className="font-display text-lg font-extrabold uppercase text-[var(--editorial-ink)]">
            Centro de notificaciones ({notifications.length})
          </h3>
          <p className="text-xs text-[var(--editorial-muted)]">
            Avisos editoriales, menciones internas y alertas preventivas de actividad de tu cuenta.
          </p>
        </div>
        {unreadCount > 0 && (
          <EditorialButton variant="secondary" size="sm" onClick={onMarkAllRead}>
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Marcar todas como leídas ({unreadCount})</span>
          </EditorialButton>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="Bandeja de avisos al día"
          description="No tienes notificaciones pendientes por el momento."
        />
      ) : (
        <ul className="divide-y divide-[var(--editorial-border)]">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.read ? 'opacity-75' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {!n.read && (
                    <span className="w-2 h-2 rounded-full bg-[var(--editorial-primary)] shrink-0" />
                  )}
                  <span className="font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)]">
                    {n.title}
                  </span>
                  <span className="font-tabular text-[var(--editorial-muted)]">
                    · {formatDateEs(n.createdAt, true)}
                  </span>
                </div>
                <p className="text-sm text-[var(--editorial-ink)]/90 leading-relaxed">{n.body}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.actionPath && (
                  <EditorialButton
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate(n.actionPath!)}
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Abrir</span>
                  </EditorialButton>
                )}
                {!n.read && (
                  <EditorialButton variant="ghost" size="sm" onClick={() => onMarkRead(n.id)}>
                    <Check className="w-3.5 h-3.5" />
                    <span>Marcar leída</span>
                  </EditorialButton>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
