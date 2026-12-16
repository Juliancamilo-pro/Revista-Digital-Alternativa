import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  EyeOff,
  MapPin,
  Mic,
  Trash2,
  UserX,
  Volume2,
  XCircle,
} from 'lucide-react';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import { formatDateEs, sanitizeExternalUrl } from '../../lib/utils';
import { TerritoryVoice, TerritoryVoiceStatus } from '../../types/editorial';
import {
  EditorialButton,
  EmptyState,
  FilterChip,
  SectionHeader,
} from '../ui/EditorialPrimitives';

interface TerritoryVoicesAdminTabProps {
  voices: TerritoryVoice[];
  adminUid: string;
  adminActorName: string;
  onNotify: (msg: string) => void;
}

const STATUS_LABELS: Record<TerritoryVoiceStatus, { label: string; tone: string }> = {
  pending: {
    label: 'Pendiente de revisión',
    tone: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  approved: {
    label: 'Publicado',
    tone: 'border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300',
  },
  rejected: {
    label: 'Rechazado',
    tone: 'border-neutral-400/40 bg-neutral-500/10 text-neutral-600 dark:text-neutral-300',
  },
  withdrawn: {
    label: 'Retirado',
    tone: 'border-red-600/40 bg-red-600/10 text-red-700 dark:text-red-300',
  },
};

export const TerritoryVoicesAdminTab: React.FC<TerritoryVoicesAdminTabProps> = ({
  voices,
  adminUid,
  adminActorName,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | TerritoryVoiceStatus>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: voices.length,
      pending: voices.filter((v) => v.status === 'pending').length,
      approved: voices.filter((v) => v.status === 'approved').length,
      rejected: voices.filter((v) => v.status === 'rejected').length,
      withdrawn: voices.filter((v) => v.status === 'withdrawn').length,
    }),
    [voices]
  );

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return voices;
    return voices.filter((v) => v.status === statusFilter);
  }, [voices, statusFilter]);

  const updateVoiceStatus = async (voice: TerritoryVoice, nextStatus: TerritoryVoiceStatus) => {
    setBusyId(voice.id);
    try {
      const patch: Record<string, unknown> = {
        status: nextStatus,
        reviewedByUid: adminUid,
        reviewedAt: serverTimestamp(),
      };
      await updateDoc(doc(db, 'territory_voices', voice.id), patch);
      await logAdminActivity(
        adminUid,
        adminActorName,
        `Voz del territorio → ${nextStatus}`,
        `${voice.municipality} (${voice.withdrawalCode || voice.id})`
      );
      onNotify(
        nextStatus === 'approved'
          ? 'Testimonio aprobado y publicado en Voces del territorio.'
          : nextStatus === 'withdrawn'
          ? 'Testimonio retirado del portal público.'
          : 'Estado del testimonio actualizado.'
      );
    } catch {
      onNotify('No se pudo actualizar el estado del testimonio.');
    } finally {
      setBusyId(null);
    }
  };

  const deleteVoice = async (voice: TerritoryVoice) => {
    setBusyId(voice.id);
    try {
      await deleteDoc(doc(db, 'territory_voices', voice.id));
      await logAdminActivity(
        adminUid,
        adminActorName,
        'Eliminar voz del territorio',
        `${voice.municipality} (${voice.withdrawalCode || voice.id})`
      );
      onNotify('Testimonio eliminado definitivamente.');
    } catch {
      onNotify('No se pudo eliminar el testimonio.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Moderación territorial · Fase 3"
        title="Voces del territorio"
        subtitle="Ningún testimonio enviado desde los municipios del Tolima se publica sin tu aprobación explícita."
      />

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['pending', `Pendientes (${counts.pending})`],
            ['approved', `Publicados (${counts.approved})`],
            ['withdrawn', `Retirados (${counts.withdrawn})`],
            ['rejected', `Rechazados (${counts.rejected})`],
            ['all', `Todos (${counts.all})`],
          ] as const
        ).map(([val, label]) => (
          <FilterChip
            key={val}
            active={statusFilter === val}
            onClick={() => setStatusFilter(val)}
          >
            {label}
          </FilterChip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Mic className="w-6 h-6" aria-hidden="true" />}
          kicker="Bandeja limpia"
          title="No hay testimonios en este estado"
          description="Cuando lectoras o lectores envíen testimonios en texto o audio desde la página del Tolima, aparecerán aquí para revisión."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((voice) => {
            const st = STATUS_LABELS[voice.status] || STATUS_LABELS.pending;
            const safeAudio =
              voice.audioUrl &&
              (voice.audioUrl.startsWith('data:audio/')
                ? voice.audioUrl
                : sanitizeExternalUrl(voice.audioUrl));
            const isBusy = busyId === voice.id;
            return (
              <article
                key={voice.id}
                className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-display font-bold uppercase tracking-wider">
                      <span className="inline-flex items-center gap-1 text-[var(--editorial-primary)]">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        {voice.municipality}
                      </span>
                      {voice.subregion && (
                        <span className="text-[var(--editorial-muted)]">· {voice.subregion}</span>
                      )}
                      <span className={`px-2 py-0.5 rounded-sm border text-[10px] ${st.tone}`}>
                        {st.label}
                      </span>
                      <span className="font-tabular text-[11px] px-2 py-0.5 rounded-sm bg-[var(--editorial-surface-subtle)] text-[var(--editorial-muted)]">
                        Ref: {voice.withdrawalCode || voice.id}
                      </span>
                    </div>
                    {voice.title && (
                      <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-[var(--editorial-ink)]">
                        {voice.title}
                      </h3>
                    )}
                    <p className="text-xs text-[var(--editorial-muted)] flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--editorial-ink)]">
                        {!voice.publishName && <UserX className="w-3.5 h-3.5" aria-hidden="true" />}
                        {voice.publishName && voice.authorName
                          ? `Firma pública: ${voice.authorName}`
                          : 'Anónimo (no publicar nombre)'}
                      </span>
                      <span>·</span>
                      <span>Recibido: {formatDateEs(voice.createdAt, true)}</span>
                      <span>·</span>
                      <span>Consentimiento Ley 1581: {voice.consentAccepted ? 'Sí' : 'No'}</span>
                    </p>
                  </div>
                </div>

                {voice.format === 'audio' && safeAudio && (
                  <div className="rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-3 space-y-1.5">
                    <p className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-primary)]">
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Audio adjunto</span>
                    </p>
                    <audio controls src={safeAudio} className="w-full h-10" />
                  </div>
                )}

                {voice.bodyText && (
                  <p className="font-editorial text-sm text-[var(--editorial-ink)] leading-relaxed whitespace-pre-line bg-[var(--editorial-paper)] rounded-lg border border-[var(--editorial-border)] p-4">
                    {voice.bodyText}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {voice.status !== 'approved' && (
                    <EditorialButton
                      variant="primary"
                      size="sm"
                      loading={isBusy}
                      onClick={() => updateVoiceStatus(voice, 'approved')}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Aprobar y publicar</span>
                    </EditorialButton>
                  )}
                  {voice.status === 'approved' && (
                    <EditorialButton
                      variant="secondary"
                      size="sm"
                      loading={isBusy}
                      onClick={() => updateVoiceStatus(voice, 'withdrawn')}
                    >
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Retirar del sitio</span>
                    </EditorialButton>
                  )}
                  {voice.status !== 'rejected' && voice.status !== 'withdrawn' && (
                    <EditorialButton
                      variant="ghost"
                      size="sm"
                      loading={isBusy}
                      onClick={() => updateVoiceStatus(voice, 'rejected')}
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Rechazar</span>
                    </EditorialButton>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => deleteVoice(voice)}
                    className="ml-auto inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-sm text-xs font-display font-bold uppercase tracking-wider text-red-600 hover:bg-red-500/10 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
