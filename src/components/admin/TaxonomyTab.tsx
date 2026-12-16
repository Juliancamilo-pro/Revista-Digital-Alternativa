import React, { useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Calendar, Clock, ExternalLink, FileText, FolderOpen, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import { computeDaysWithoutResponse } from '../../lib/tolimaData';
import { generateId, slugify, uploadDocumentAsset } from '../../lib/utils';
import {
  Category,
  ExpedienteCaseStatus,
  ExpedienteDocument,
  ExpedienteTimelineEntry,
  SeriesItem,
} from '../../types/editorial';
import { EditorialButton, editorialInputClass } from '../ui/EditorialPrimitives';

interface TaxonomyTabProps {
  categories: Category[];
  seriesList: SeriesItem[];
  adminUid: string;
  adminActorName: string;
  onNotify: (msg: string) => void;
  onNavigate?: (path: string) => void;
}

export const TaxonomyTab: React.FC<TaxonomyTabProps> = ({
  categories,
  seriesList,
  adminUid,
  adminActorName,
  onNotify,
  onNavigate,
}) => {
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catParent, setCatParent] = useState('');

  // Crear / Editar Serie y Expediente abierto
  const [editingSeriesId, setEditingSeriesId] = useState<string | null>(null);
  const [serTitle, setSerTitle] = useState('');
  const [serDesc, setSerDesc] = useState('');
  const [caseStatus, setCaseStatus] = useState<ExpedienteCaseStatus>('open');
  const [subjectEntity, setSubjectEntity] = useState('');
  const [questionsSentAt, setQuestionsSentAt] = useState('');
  const [responseReceivedAt, setResponseReceivedAt] = useState('');
  const [timeline, setTimeline] = useState<ExpedienteTimelineEntry[]>([]);
  const [documents, setDocuments] = useState<ExpedienteDocument[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const resetSeriesForm = () => {
    setEditingSeriesId(null);
    setSerTitle('');
    setSerDesc('');
    setCaseStatus('open');
    setSubjectEntity('');
    setQuestionsSentAt('');
    setResponseReceivedAt('');
    setTimeline([]);
    setDocuments([]);
  };

  const startEditSeries = (s: SeriesItem) => {
    setEditingSeriesId(s.id);
    setSerTitle(s.title || '');
    setSerDesc(s.description || '');
    setCaseStatus(s.caseStatus || 'open');
    setSubjectEntity(s.subjectEntity || '');
    setQuestionsSentAt(s.questionsSentAt || '');
    setResponseReceivedAt(s.responseReceivedAt || '');
    setTimeline(Array.isArray(s.timeline) ? s.timeline : []);
    setDocuments(Array.isArray(s.documents) ? s.documents : []);
  };

  const liveCounter = computeDaysWithoutResponse(questionsSentAt, responseReceivedAt);

  const handleSaveSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = serTitle.trim().slice(0, 160);
    if (cleanTitle.length < 2) {
      onNotify('El título del expediente debe tener al menos 2 caracteres.');
      return;
    }

    const cleanTimeline = timeline
      .filter((t) => t.title.trim())
      .slice(0, 40)
      .map((t) => ({
        id: t.id || generateId('tl'),
        date: t.date.trim().slice(0, 40),
        title: t.title.trim().slice(0, 160),
        detail: t.detail.trim().slice(0, 800),
      }));

    const cleanDocuments = documents
      .filter((d) => d.title.trim() && d.url.trim())
      .slice(0, 30)
      .map((d) => ({
        id: d.id || generateId('doc'),
        title: d.title.trim().slice(0, 180),
        url: d.url.trim().slice(0, 600),
        kind: (d.kind || 'Documento').trim().slice(0, 60),
        date: (d.date || '').trim().slice(0, 40),
      }));

    const payloadFields: Record<string, unknown> = {
      title: cleanTitle,
      description: serDesc.trim().slice(0, 1200),
      featured: true,
      caseStatus,
      ...(subjectEntity.trim() ? { subjectEntity: subjectEntity.trim().slice(0, 180) } : { subjectEntity: '' }),
      ...(questionsSentAt.trim() ? { questionsSentAt: questionsSentAt.trim().slice(0, 20) } : { questionsSentAt: '' }),
      ...(responseReceivedAt.trim()
        ? { responseReceivedAt: responseReceivedAt.trim().slice(0, 20) }
        : { responseReceivedAt: '' }),
      timeline: cleanTimeline,
      documents: cleanDocuments,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingSeriesId) {
        const existing = seriesList.find((s) => s.id === editingSeriesId);
        await updateDoc(doc(db, 'series', editingSeriesId), {
          ...payloadFields,
          id: editingSeriesId,
          slug: existing?.slug || slugify(cleanTitle).slice(0, 160),
        });
        await logAdminActivity(
          adminUid,
          adminActorName,
          'Expediente actualizado',
          `Expediente: ${cleanTitle} (${caseStatus})`
        );
        onNotify('Expediente actualizado.');
      } else {
        const id = generateId('ser');
        await setDoc(doc(db, 'series', id), {
          id,
          slug: slugify(cleanTitle).slice(0, 160),
          ...payloadFields,
          createdAt: serverTimestamp(),
        });
        await logAdminActivity(
          adminUid,
          adminActorName,
          'Expediente / Serie creada',
          `Expediente: ${cleanTitle}`
        );
        onNotify('Expediente creado.');
      }
      resetSeriesForm();
    } catch {
      onNotify('No se pudo guardar el expediente. Verifica los campos o las reglas.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Categorías jerárquicas */}
      <div className="lg:col-span-5 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-xl font-extrabold uppercase">Categorías jerárquicas</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const cleanCat = catName.trim().slice(0, 80);
            if (cleanCat.length < 2) {
              onNotify('El nombre de la categoría debe tener al menos 2 caracteres.');
              return;
            }
            try {
              const id = generateId('cat');
              await setDoc(doc(db, 'categories', id), {
                id,
                name: cleanCat,
                slug: slugify(cleanCat).slice(0, 100),
                description: catDesc.trim().slice(0, 400),
                ...(catParent ? { parentId: catParent } : {}),
                order: Math.min(1000, categories.length + 1),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              await logAdminActivity(adminUid, adminActorName, 'Categoría creada', `Categoría: ${cleanCat}`);
              setCatName('');
              setCatDesc('');
              setCatParent('');
              onNotify('Categoría creada.');
            } catch {
              onNotify('No se pudo crear la categoría.');
            }
          }}
          className="space-y-3 border-b border-[var(--editorial-border)] pb-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nueva categoría"
              className={editorialInputClass}
            />
            <select
              value={catParent}
              onChange={(e) => setCatParent(e.target.value)}
              className={editorialInputClass}
            >
              <option value="">Categoría principal (raíz)</option>
              {categories
                .filter((c) => !c.parentId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    Subcategoría de: {c.name}
                  </option>
                ))}
            </select>
          </div>
          <input
            type="text"
            maxLength={400}
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Descripción breve"
            className={editorialInputClass}
          />
          <EditorialButton type="submit">Agregar categoría</EditorialButton>
        </form>

        <div className="divide-y divide-[var(--editorial-border)]">
          {categories.map((c) => (
            <div key={c.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
              <span>{c.parentId ? `↳ ${c.name}` : <strong>{c.name}</strong>}</span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await deleteDoc(doc(db, 'categories', c.id));
                    await logAdminActivity(adminUid, adminActorName, 'Categoría eliminada', `Categoría: ${c.name}`);
                    onNotify('Categoría eliminada.');
                  } catch {
                    onNotify('No se pudo eliminar la categoría.');
                  }
                }}
                className="text-xs text-red-600 font-display font-bold uppercase cursor-pointer hover:underline"
              >
                Eliminar
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Series y Expedientes abiertos (Fase 2) */}
      <div className="lg:col-span-7 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
              Fase 2 · Seguimiento documental
            </p>
            <h2 className="font-display text-xl font-extrabold uppercase">
              Series y Expedientes abiertos
            </h2>
          </div>
          {editingSeriesId && (
            <button
              type="button"
              onClick={resetSeriesForm}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-sm border border-[var(--editorial-border)] text-xs font-display font-bold uppercase cursor-pointer hover:border-[var(--editorial-primary)]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancelar edición</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSaveSeries} className="space-y-4 border-b border-[var(--editorial-border)] pb-5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-8">
              <label className="block font-display text-[11px] font-bold uppercase mb-1">
                Título del expediente o serie
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={serTitle}
                onChange={(e) => setSerTitle(e.target.value)}
                placeholder="EJEMPLO: Seguimiento a contratación vial (texto de ejemplo, no publicar)"
                className={editorialInputClass}
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block font-display text-[11px] font-bold uppercase mb-1">
                Estado del caso
              </label>
              <select
                value={caseStatus}
                onChange={(e) => setCaseStatus(e.target.value as ExpedienteCaseStatus)}
                className={editorialInputClass}
              >
                <option value="open">Abierto</option>
                <option value="answered">Respondido</option>
                <option value="closed">Cerrado</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-display text-[11px] font-bold uppercase mb-1">
              Descripción del caso
            </label>
            <textarea
              rows={2}
              required
              maxLength={1200}
              value={serDesc}
              onChange={(e) => setSerDesc(e.target.value)}
              placeholder="Resumen público de qué investiga este expediente y qué se está verificando..."
              className={editorialInputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-display text-[11px] font-bold uppercase mb-1">
                Entidad / señalado consultado
              </label>
              <input
                type="text"
                maxLength={180}
                value={subjectEntity}
                onChange={(e) => setSubjectEntity(e.target.value)}
                placeholder="Opcional"
                className={editorialInputClass}
              />
            </div>
            <div>
              <label className="block font-display text-[11px] font-bold uppercase mb-1">
                Preguntas enviadas (inicia contador)
              </label>
              <input
                type="date"
                value={questionsSentAt}
                onChange={(e) => setQuestionsSentAt(e.target.value)}
                className={editorialInputClass}
              />
            </div>
            <div>
              <label className="block font-display text-[11px] font-bold uppercase mb-1">
                Respuesta recibida (detiene contador)
              </label>
              <input
                type="date"
                value={responseReceivedAt}
                onChange={(e) => setResponseReceivedAt(e.target.value)}
                className={editorialInputClass}
              />
            </div>
          </div>

          {liveCounter.hasStartDate && (
            <div className="px-3.5 py-2.5 border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-display font-bold uppercase text-[var(--editorial-ink)]">
                <Clock className="w-3.5 h-3.5 text-[var(--editorial-primary)]" />
                <span>Contador Días sin respuesta:</span>
              </span>
              <span className="font-tabular font-bold text-[var(--editorial-primary)]">
                {liveCounter.active
                  ? `${liveCounter.days} días activos (desde ${liveCounter.sentDateLabel})`
                  : `Detenido en ${liveCounter.days} días (respuesta: ${liveCounter.responseDateLabel})`}
              </span>
            </div>
          )}

          {/* Línea de tiempo */}
          <div className="space-y-2 pt-2 border-t border-[var(--editorial-border)]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--editorial-primary)]" />
                <span>Línea de tiempo ({timeline.length})</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  setTimeline((prev) => [
                    ...prev,
                    { id: generateId('tl'), date: new Date().toISOString().slice(0, 10), title: '', detail: '' },
                  ])
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--editorial-border)] text-[11px] font-display font-bold uppercase cursor-pointer hover:border-[var(--editorial-primary)]"
              >
                <Plus className="w-3 h-3" />
                <span>Añadir hito</span>
              </button>
            </div>
            {timeline.map((item, idx) => (
              <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 border border-[var(--editorial-border)] bg-[var(--editorial-paper)]">
                <input
                  type="text"
                  value={item.date}
                  onChange={(e) =>
                    setTimeline((prev) => prev.map((x, i) => (i === idx ? { ...x, date: e.target.value } : x)))
                  }
                  placeholder="Fecha (ej. 2026-12-16)"
                  className="sm:col-span-3 px-2 py-1.5 bg-[var(--editorial-surface)] border border-[var(--editorial-border)] text-xs"
                />
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) =>
                    setTimeline((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                  }
                  placeholder="Título del hito"
                  className="sm:col-span-4 px-2 py-1.5 bg-[var(--editorial-surface)] border border-[var(--editorial-border)] text-xs font-semibold"
                />
                <input
                  type="text"
                  value={item.detail}
                  onChange={(e) =>
                    setTimeline((prev) => prev.map((x, i) => (i === idx ? { ...x, detail: e.target.value } : x)))
                  }
                  placeholder="Detalle breve"
                  className="sm:col-span-4 px-2 py-1.5 bg-[var(--editorial-surface)] border border-[var(--editorial-border)] text-xs"
                />
                <button
                  type="button"
                  onClick={() => setTimeline((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Quitar hito"
                  className="sm:col-span-1 text-red-600 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Documentos del expediente */}
          <div className="space-y-2 pt-2 border-t border-[var(--editorial-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[var(--editorial-primary)]" />
                <span>Documentos públicos ({documents.length})</span>
              </span>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--editorial-border)] text-[11px] font-display font-bold uppercase cursor-pointer hover:border-[var(--editorial-primary)]">
                  <Upload className="w-3 h-3" />
                  <span>{uploadingDoc ? 'Subiendo...' : 'Subir PDF'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf"
                    className="hidden"
                    disabled={uploadingDoc}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingDoc(true);
                      try {
                        const res = await uploadDocumentAsset(file, `documents/${adminUid}`);
                        setDocuments((prev) => [
                          ...prev,
                          {
                            id: generateId('doc'),
                            title: res.fileName,
                            url: res.url,
                            kind: `PDF (${res.sizeLabel})`,
                            date: new Date().toISOString().slice(0, 10),
                          },
                        ]);
                        onNotify('Documento subido al expediente.');
                      } catch {
                        onNotify('No se pudo subir el documento.');
                      } finally {
                        setUploadingDoc(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDocuments((prev) => [
                      ...prev,
                      {
                        id: generateId('doc'),
                        title: '',
                        url: '',
                        kind: 'Enlace oficial',
                        date: new Date().toISOString().slice(0, 10),
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--editorial-border)] text-[11px] font-display font-bold uppercase cursor-pointer hover:border-[var(--editorial-primary)]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Por URL</span>
                </button>
              </div>
            </div>
            {documents.map((docItem, idx) => (
              <div key={docItem.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 border border-[var(--editorial-border)] bg-[var(--editorial-paper)]">
                <input
                  type="text"
                  value={docItem.title}
                  onChange={(e) =>
                    setDocuments((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                  }
                  placeholder="Título del documento"
                  className="sm:col-span-4 px-2 py-1.5 bg-[var(--editorial-surface)] border border-[var(--editorial-border)] text-xs font-semibold"
                />
                <input
                  type="url"
                  value={docItem.url}
                  onChange={(e) =>
                    setDocuments((prev) => prev.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))
                  }
                  placeholder="https://..."
                  className="sm:col-span-5 px-2 py-1.5 bg-[var(--editorial-surface)] border border-[var(--editorial-border)] text-xs"
                />
                <input
                  type="text"
                  value={docItem.date || ''}
                  onChange={(e) =>
                    setDocuments((prev) => prev.map((x, i) => (i === idx ? { ...x, date: e.target.value } : x)))
                  }
                  placeholder="Fecha"
                  className="sm:col-span-2 px-2 py-1.5 bg-[var(--editorial-surface)] border border-[var(--editorial-border)] text-xs"
                />
                <button
                  type="button"
                  onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Quitar documento"
                  className="sm:col-span-1 text-red-600 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <EditorialButton type="submit">
            {editingSeriesId ? 'Guardar cambios del expediente' : 'Crear expediente / serie'}
          </EditorialButton>
        </form>

        {/* Lista de expedientes existentes */}
        <div className="divide-y divide-[var(--editorial-border)]">
          {seriesList.length === 0 ? (
            <p className="py-4 text-sm text-[var(--editorial-muted)]">No hay series ni expedientes creados todavía.</p>
          ) : (
            seriesList.map((s) => {
              const c = computeDaysWithoutResponse(s.questionsSentAt, s.responseReceivedAt);
              const statusLabel =
                s.caseStatus === 'answered'
                  ? 'Respondido'
                  : s.caseStatus === 'closed'
                  ? 'Cerrado'
                  : 'Abierto';
              return (
                <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold text-[var(--editorial-ink)] flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-[var(--editorial-primary)] shrink-0" />
                      <span className="truncate">{s.title}</span>
                    </p>
                    <p className="font-tabular text-[11px] text-[var(--editorial-muted)]">
                      Estado: {statusLabel}
                      {c.hasStartDate
                        ? c.active
                          ? ` · ${c.days} días sin respuesta`
                          : ` · Respondido en ${c.days}d`
                        : ''}
                      {Array.isArray(s.documents) && s.documents.length > 0 ? ` · ${s.documents.length} docs` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate(`/expediente/${s.slug}`)}
                        className="inline-flex items-center gap-1 text-xs font-display font-bold uppercase text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Ver</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEditSeries(s)}
                      className="inline-flex items-center gap-1 text-xs font-display font-bold uppercase text-[var(--editorial-primary)] hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteDoc(doc(db, 'series', s.id));
                          await logAdminActivity(adminUid, adminActorName, 'Serie eliminada', `Serie: ${s.title}`);
                          if (editingSeriesId === s.id) resetSeriesForm();
                          onNotify('Expediente eliminado.');
                        } catch {
                          onNotify('No se pudo eliminar el expediente.');
                        }
                      }}
                      className="text-xs text-red-600 font-display font-bold uppercase cursor-pointer hover:underline"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
