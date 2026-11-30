import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { toDate } from '../../lib/utils';
import { Post } from '../../types/editorial';
import { EditorialButton } from '../ui/EditorialPrimitives';

interface CollabCalendarTabProps {
  myPosts: Post[];
  onEditPost: (post: Post) => void;
}

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const CollabCalendarTab: React.FC<CollabCalendarTabProps> = ({ myPosts, onEditPost }) => {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const monthLabel = cursor.toLocaleDateString('es-CO', {
    month: 'long',
    year: 'numeric',
  });

  const postsByDay = useMemo(() => {
    const map = new Map<string, Post[]>();
    for (const p of myPosts) {
      const refDate =
        p.status === 'scheduled' && p.scheduledFor
          ? toDate(p.scheduledFor)
          : p.publishedAt
          ? toDate(p.publishedAt)
          : toDate(p.createdAt);
      if (refDate.getFullYear() === year && refDate.getMonth() === month) {
        const key = `${year}-${month}-${refDate.getDate()}`;
        const list = map.get(key) || [];
        list.push(p);
        map.set(key, list);
      }
    }
    return map;
  }, [myPosts, year, month]);

  const firstDayJs = new Date(year, month, 1).getDay(); // 0 Sun .. 6 Sat
  const leadingBlanks = (firstDayJs + 6) % 7; // Monday-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  return (
    <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-extrabold uppercase flex items-center gap-2 text-[var(--editorial-ink)]">
            <CalendarIcon className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Calendario de entregas · {monthLabel}</span>
          </h3>
          <p className="text-xs text-[var(--editorial-muted)] mt-0.5">
            Visualiza notas programadas, publicadas y borradores por fecha. Haz clic en una nota para editarla.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <EditorialButton
            variant="secondary"
            size="sm"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            aria-label="Mes anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </EditorialButton>
          <EditorialButton
            variant="secondary"
            size="sm"
            onClick={() => {
              const now = new Date();
              setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
          >
            Hoy
          </EditorialButton>
          <EditorialButton
            variant="secondary"
            size="sm"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            aria-label="Mes siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </EditorialButton>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="py-1">
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: leadingBlanks }).map((_, idx) => (
          <div
            key={`blank_${idx}`}
            className="min-h-[84px] rounded-xl bg-[var(--editorial-surface-subtle)]/40 border border-transparent"
          />
        ))}
        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const key = `${year}-${month}-${day}`;
          const items = postsByDay.get(key) || [];
          const isToday =
            today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;

          return (
            <div
              key={day}
              className={`min-h-[84px] rounded-xl border p-1.5 flex flex-col gap-1 ${
                isToday
                  ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)]/[0.04]'
                  : 'border-[var(--editorial-border)] bg-[var(--editorial-paper)]'
              }`}
            >
              <span
                className={`font-tabular text-[11px] font-bold px-1 ${
                  isToday ? 'text-[var(--editorial-primary)]' : 'text-[var(--editorial-muted)]'
                }`}
              >
                {day}
              </span>
              <div className="space-y-1 overflow-hidden">
                {items.map((post) => {
                  const statusColor =
                    post.status === 'published'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                      : post.status === 'scheduled'
                      ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30'
                      : post.status === 'in_review'
                      ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                      : 'bg-[var(--editorial-surface-subtle)] text-[var(--editorial-muted)] border-[var(--editorial-border)]';
                  return (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => onEditPost(post)}
                      title={`${post.title} (${post.status})`}
                      className={`w-full text-left px-1.5 py-0.5 rounded-md border text-[10px] leading-tight truncate cursor-pointer hover:opacity-80 ${statusColor}`}
                    >
                      {post.title}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
