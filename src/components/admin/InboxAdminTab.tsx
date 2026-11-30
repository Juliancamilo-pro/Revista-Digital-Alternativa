import React from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { AlertTriangle, Shield } from 'lucide-react';
import { db } from '../../lib/firebase';
import { downloadTextFile, formatDateEs } from '../../lib/utils';
import { EditorialTip, NewsletterSubscriber, ReportRectification } from '../../types/editorial';
import { EditorialButton } from '../ui/EditorialPrimitives';

interface InboxAdminTabProps {
  subscribers: NewsletterSubscriber[];
  tickets: ReportRectification[];
  tips?: EditorialTip[];
  onNotify: (msg: string) => void;
}

export const InboxAdminTab: React.FC<InboxAdminTabProps> = ({
  subscribers,
  tickets,
  tips = [],
  onNotify,
}) => {
  const handleExportSubscribersCsv = () => {
    const rows = [
      'email,nombre,temas,fecha',
      ...subscribers.map(
        (s) =>
          `"${s.email}","${s.name || ''}","${(s.topics || []).join('|')}","${formatDateEs(s.createdAt)}"`
      ),
    ];
    downloadTextFile('suscriptores-boletin.csv', rows.join('\n'), 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold uppercase">
              Boletín ({subscribers.length})
            </h2>
            <EditorialButton variant="ink" size="sm" onClick={handleExportSubscribersCsv}>
              Exportar CSV
            </EditorialButton>
          </div>
          {subscribers.length === 0 ? (
            <p className="text-sm text-[var(--editorial-muted)] py-6 text-center">
              Todavía no hay suscriptores al boletín.
            </p>
          ) : (
            <div className="divide-y divide-[var(--editorial-border)] max-h-96 overflow-y-auto">
              {subscribers.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold">{s.email}</p>
                    <p className="text-xs text-[var(--editorial-muted)]">
                      {s.name || 'Sin nombre'} · {formatDateEs(s.createdAt)}
                      {s.topics && s.topics.length > 0 ? ` · ${s.topics.join(', ')}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteDoc(doc(db, 'newsletter_subscribers', s.id));
                      } catch {
                        onNotify('No se pudo quitar al suscriptor.');
                      }
                    }}
                    className="text-xs font-display font-bold uppercase text-red-600 cursor-pointer hover:underline"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-xl font-extrabold uppercase flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Denuncias, rectificaciones y solicitudes ({tickets.length})</span>
          </h2>
          {tickets.length === 0 ? (
            <p className="text-sm text-[var(--editorial-muted)] py-6 text-center">
              Bandeja limpia: no hay denuncias ni rectificaciones pendientes.
            </p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-display font-bold uppercase">
                    <span className="text-[var(--editorial-primary)]">
                      {t.type} · {t.status}
                    </span>
                    <span className="font-tabular text-[var(--editorial-muted)]">
                      {formatDateEs(t.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-bold">{t.reason}</p>
                  {t.postTitle && <p className="text-xs text-[var(--editorial-muted)]">Nota: {t.postTitle}</p>}
                  <p className="text-sm text-[var(--editorial-ink)]/90">{t.details}</p>
                  <p className="text-xs text-[var(--editorial-muted)]">
                    De: {t.reporterName} ({t.reporterEmail})
                  </p>
                  <div className="flex gap-3 pt-1 text-xs font-display font-bold uppercase">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'reports_and_rectifications', t.id), {
                            status: 'resolved',
                          });
                        } catch {
                          onNotify('No se pudo actualizar el estado del reporte.');
                        }
                      }}
                      className="text-emerald-600 cursor-pointer hover:underline"
                    >
                      Marcar resuelto
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteDoc(doc(db, 'reports_and_rectifications', t.id));
                        } catch {
                          onNotify('No se pudo eliminar el reporte.');
                        }
                      }}
                      className="text-red-600 cursor-pointer hover:underline"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Buzón seguro de filtraciones y pistas */}
      {tips.length > 0 && (
        <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-xl font-extrabold uppercase flex items-center gap-2">
            <Shield className="w-5 h-5 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Buzón seguro de pistas editoriales ({tips.length})</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {tips.map((tip) => (
              <div
                key={tip.id}
                className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs font-display font-bold uppercase">
                  <span className="text-[var(--editorial-primary)]">
                    {tip.status === 'new' ? 'Nueva pista' : tip.status === 'reviewing' ? 'En revisión' : 'Archivada'}
                    {tip.region ? ` · ${tip.region}` : ''}
                  </span>
                  <span className="font-tabular text-[var(--editorial-muted)]">
                    {formatDateEs(tip.createdAt, true)}
                  </span>
                </div>
                <p className="font-display text-base font-bold text-[var(--editorial-ink)]">{tip.subject}</p>
                <p className="text-xs leading-relaxed text-[var(--editorial-ink)]/90 whitespace-pre-line">
                  {tip.details}
                </p>
                {tip.attachmentNote && (
                  <p className="text-xs text-[var(--editorial-muted)]">Soporte / referencia: {tip.attachmentNote}</p>
                )}
                {tip.contactOptional && (
                  <p className="text-xs text-[var(--editorial-muted)]">Contacto: {tip.contactOptional}</p>
                )}
                <div className="flex flex-wrap gap-3 pt-1 text-xs font-display font-bold uppercase">
                  {tip.status !== 'reviewing' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'editorial_tips', tip.id), { status: 'reviewing' });
                        } catch {
                          onNotify('No se pudo actualizar la pista.');
                        }
                      }}
                      className="text-amber-700 dark:text-amber-300 cursor-pointer hover:underline"
                    >
                      Marcar en revisión
                    </button>
                  )}
                  {tip.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'editorial_tips', tip.id), { status: 'archived' });
                        } catch {
                          onNotify('No se pudo archivar la pista.');
                        }
                      }}
                      className="text-emerald-600 cursor-pointer hover:underline"
                    >
                      Archivar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteDoc(doc(db, 'editorial_tips', tip.id));
                      } catch {
                        onNotify('No se pudo eliminar la pista.');
                      }
                    }}
                    className="text-red-600 cursor-pointer hover:underline"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
