import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  EyeOff,
  Newspaper,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import { formatIsoDateEs } from '../../lib/tolimaData';
import { generateId, slugify } from '../../lib/utils';
import {
  Post,
  SiteConfig,
  WeeklyEdition,
  WeeklyEditionTheme,
} from '../../types/editorial';

type WeeklyEditionStatus = WeeklyEdition['status'];
import { TypographicCover } from '../editorial/TypographicCover';
import {
  EditorialButton,
  EditorialNotice,
  EmptyState,
  SectionHeader,
  editorialInputClass,
} from '../ui/EditorialPrimitives';

interface WeeklyEditionsAdminTabProps {
  editions: WeeklyEdition[];
  allPostsForAdmin: Post[];
  siteConfig: SiteConfig;
  adminUid: string;
  adminActorName: string;
  onNavigate: (path: string) => void;
  onNotify: (msg: string) => void;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const WeeklyEditionsAdminTab: React.FC<WeeklyEditionsAdminTabProps> = ({
  editions,
  allPostsForAdmin,
  siteConfig,
  adminUid,
  adminActorName,
  onNavigate,
  onNotify,
}) => {
  const sortedEditions = useMemo(
    () => [...editions].sort((a, b) => (b.editionNumber || 0) - (a.editionNumber || 0)),
    [editions]
  );

  const publishedPosts = useMemo(
    () => allPostsForAdmin.filter((p) => p.status === 'published'),
    [allPostsForAdmin]
  );

  const nextEditionNumber = useMemo(() => {
    const maxNum = editions.reduce((acc, item) => Math.max(acc, item.editionNumber || 0), 0);
    return maxNum + 1;
  }, [editions]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editionNumber, setEditionNumber] = useState<number>(nextEditionNumber);
  const [headline, setHeadline] = useState('');
  const [subheadline, setSubheadline] = useState('');
  const [publishedDate, setPublishedDate] = useState(todayIso());
  const [dateLabel, setDateLabel] = useState('');
  const [themeStyle, setThemeStyle] = useState<WeeklyEditionTheme>('ink');
  const [featuredPostId, setFeaturedPostId] = useState('');
  const [postIds, setPostIds] = useState<string[]>([]);
  const [editorNote, setEditorNote] = useState('');
  const [status, setStatus] = useState<WeeklyEditionStatus>('draft');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const resetForm = (suggestedNum?: number) => {
    setEditingId(null);
    setEditionNumber(suggestedNum ?? nextEditionNumber);
    setHeadline('');
    setSubheadline('');
    setPublishedDate(todayIso());
    setDateLabel('');
    setThemeStyle('ink');
    setFeaturedPostId('');
    setPostIds([]);
    setEditorNote('');
    setStatus('draft');
    setFormError('');
  };

  const loadForEdit = (ed: WeeklyEdition) => {
    setEditingId(ed.id);
    setEditionNumber(ed.editionNumber || 1);
    setHeadline(ed.headline || '');
    setSubheadline(ed.subheadline || '');
    setPublishedDate(ed.publishedDate || todayIso());
    setDateLabel(ed.dateLabel || '');
    setThemeStyle(ed.themeStyle || 'ink');
    setFeaturedPostId(ed.featuredPostId || '');
    setPostIds(Array.isArray(ed.postIds) ? ed.postIds : []);
    setEditorNote(ed.editorNote || '');
    setStatus(ed.status || 'draft');
    setFormError('');
  };

  const togglePostInEdition = (postId: string) => {
    setPostIds((prev) =>
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId].slice(0, 20)
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanHeadline = headline.trim();
    if (cleanHeadline.length < 4) {
      setFormError('Escribe un titular principal de al menos 4 caracteres para la portada.');
      return;
    }
    const safeNumber = Math.max(1, Math.min(9999, Math.round(Number(editionNumber) || 1)));
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(publishedDate) ? publishedDate : todayIso();
    const resolvedDateLabel = (dateLabel.trim() || formatIsoDateEs(safeDate)).slice(0, 80);

    const existing = editingId ? editions.find((ed) => ed.id === editingId) : null;
    const id = existing?.id || generateId('ed');
    const slug =
      existing?.slug ||
      `edicion-${String(safeNumber).padStart(3, '0')}-${slugify(cleanHeadline).slice(0, 50) || id}`;

    const mergedPostIds = Array.from(
      new Set([...(featuredPostId ? [featuredPostId] : []), ...postIds])
    ).slice(0, 20);

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        id,
        editionNumber: safeNumber,
        slug,
        headline: cleanHeadline.slice(0, 180),
        subheadline: subheadline.trim().slice(0, 280),
        dateLabel: resolvedDateLabel,
        publishedDate: safeDate,
        themeStyle,
        featuredPostId: featuredPostId || '',
        postIds: mergedPostIds,
        editorNote: editorNote.trim().slice(0, 1200),
        status,
        updatedAt: serverTimestamp(),
      };
      if (!existing) {
        payload.createdAt = serverTimestamp();
        await setDoc(doc(db, 'weekly_editions', id), payload);
      } else {
        await updateDoc(doc(db, 'weekly_editions', id), payload);
      }

      await logAdminActivity(
        adminUid,
        adminActorName,
        existing ? 'Actualizar edición semanal' : 'Crear edición semanal',
        `Edición N.º ${String(safeNumber).padStart(3, '0')} (${status}): ${cleanHeadline}`
      );
      onNotify(
        status === 'published'
          ? `Edición N.º ${String(safeNumber).padStart(3, '0')} guardada y publicada.`
          : `Edición N.º ${String(safeNumber).padStart(3, '0')} guardada como borrador.`
      );
      resetForm(existing ? nextEditionNumber : safeNumber + 1);
    } catch (err) {
      console.error('Error guardando edición semanal:', err);
      setFormError('No se pudo guardar la edición semanal. Verifica tu conexión y permisos.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublishStatus = async (ed: WeeklyEdition) => {
    const nextStatus: WeeklyEditionStatus = ed.status === 'published' ? 'draft' : 'published';
    try {
      await updateDoc(doc(db, 'weekly_editions', ed.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity(
        adminUid,
        adminActorName,
        `Edición semanal → ${nextStatus}`,
        `N.º ${String(ed.editionNumber).padStart(3, '0')}: ${ed.headline}`
      );
      onNotify(
        nextStatus === 'published'
          ? `Edición N.º ${String(ed.editionNumber).padStart(3, '0')} publicada en el portal.`
          : `Edición N.º ${String(ed.editionNumber).padStart(3, '0')} pasada a borrador.`
      );
    } catch {
      onNotify('No se pudo cambiar el estado de la edición.');
    }
  };

  const handleDelete = async (ed: WeeklyEdition) => {
    try {
      await deleteDoc(doc(db, 'weekly_editions', ed.id));
      if (editingId === ed.id) resetForm();
      await logAdminActivity(
        adminUid,
        adminActorName,
        'Eliminar edición semanal',
        `N.º ${String(ed.editionNumber).padStart(3, '0')}: ${ed.headline}`
      );
      onNotify('Edición eliminada.');
    } catch {
      onNotify('No se pudo eliminar la edición.');
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="Ediciones numeradas · Fase 4"
        title="Portada de la semana"
        subtitle="Genera automáticamente la portada tipográfica de cada número semanal y administra el archivo de ediciones anteriores."
        action={
          <EditorialButton variant="secondary" size="sm" onClick={() => onNavigate('/ediciones')}>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver archivo público</span>
          </EditorialButton>
        }
      />

      {/* Editor + Vista previa en tiempo real */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSave}
          className="xl:col-span-7 rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--editorial-border)]">
            <h3 className="font-display text-base font-extrabold uppercase tracking-wider text-[var(--editorial-ink)] flex items-center gap-2">
              {editingId ? <Edit3 className="w-4 h-4 text-[var(--editorial-primary)]" /> : <Plus className="w-4 h-4 text-[var(--editorial-primary)]" />}
              <span>{editingId ? `Editando edición N.º ${String(editionNumber).padStart(3, '0')}` : 'Nueva edición semanal'}</span>
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={() => resetForm()}
                className="inline-flex items-center gap-1 text-xs font-display font-bold uppercase text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar edición</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block font-display text-xs font-bold uppercase tracking-wider">
                Número *
              </label>
              <input
                type="number"
                min={1}
                max={9999}
                value={editionNumber}
                onChange={(e) => setEditionNumber(Number(e.target.value) || 1)}
                className={editorialInputClass}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block font-display text-xs font-bold uppercase tracking-wider">
                Fecha *
              </label>
              <input
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className={editorialInputClass}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block font-display text-xs font-bold uppercase tracking-wider">
                Estado
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as WeeklyEditionStatus)}
                className={editorialInputClass}
              >
                <option value="draft">Borrador (privado)</option>
                <option value="published">Publicada (visible)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block font-display text-xs font-bold uppercase tracking-wider">
              Titular principal de portada *
            </label>
            <input
              type="text"
              maxLength={180}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="EJEMPLO: El agua del Magdalena y las cuentas pendientes en el Tolima"
              className={editorialInputClass}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="block font-display text-xs font-bold uppercase tracking-wider">
              Subtítulo o sumario de portada (opcional)
            </label>
            <input
              type="text"
              maxLength={280}
              value={subheadline}
              onChange={(e) => setSubheadline(e.target.value)}
              placeholder="EJEMPLO: Especial con documentos oficiales, voces de Flandes y seguimiento a contratos."
              className={editorialInputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block font-display text-xs font-bold uppercase tracking-wider">
                Etiqueta de fecha personalizada (opcional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder={`Por defecto: ${formatIsoDateEs(publishedDate)}`}
                className={editorialInputClass}
              />
            </div>

            <div className="space-y-1">
              <label className="block font-display text-xs font-bold uppercase tracking-wider">
                Paleta tipográfica
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['ink', 'Tinta'],
                    ['paper', 'Papel'],
                    ['crimson', 'Rojo'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setThemeStyle(val)}
                    className={`min-h-[42px] rounded-sm border font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      themeStyle === val
                        ? 'bg-[var(--editorial-primary)] border-[var(--editorial-primary)] text-white'
                        : 'border-[var(--editorial-border)] bg-[var(--editorial-paper)] text-[var(--editorial-ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block font-display text-xs font-bold uppercase tracking-wider">
              Artículo principal enlazado (opcional)
            </label>
            <select
              value={featuredPostId}
              onChange={(e) => setFeaturedPostId(e.target.value)}
              className={editorialInputClass}
            >
              <option value="">Sin artículo principal seleccionado</option>
              {publishedPosts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.categoryName})
                </option>
              ))}
            </select>
          </div>

          {publishedPosts.length > 0 && (
            <div className="space-y-1.5">
              <label className="block font-display text-xs font-bold uppercase tracking-wider">
                Artículos incluidos en esta edición ({postIds.length})
              </label>
              <div className="max-h-40 overflow-y-auto rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] divide-y divide-[var(--editorial-border)]">
                {publishedPosts.slice(0, 30).map((p) => {
                  const checked = postIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer hover:bg-[var(--editorial-surface-subtle)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePostInEdition(p.id)}
                        className="accent-[var(--editorial-primary)]"
                      />
                      <span className="truncate font-medium text-[var(--editorial-ink)] flex-1">
                        {p.title}
                      </span>
                      <span className="text-[10px] font-display uppercase text-[var(--editorial-muted)] shrink-0">
                        {p.categoryName}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="block font-display text-xs font-bold uppercase tracking-wider">
              Nota de la dirección editorial (opcional)
            </label>
            <textarea
              rows={3}
              maxLength={1200}
              value={editorNote}
              onChange={(e) => setEditorNote(e.target.value)}
              placeholder="EJEMPLO: Por qué dedicamos esta edición a revisar los contratos y testimonios recibidos desde Flandes..."
              className={editorialInputClass}
            />
          </div>

          {formError && <EditorialNotice tone="error">{formError}</EditorialNotice>}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <EditorialButton type="submit" variant="primary" size="md" loading={saving}>
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{editingId ? 'Guardar cambios' : 'Crear edición semanal'}</span>
            </EditorialButton>
          </div>
        </form>

        {/* Vista previa en vivo de la portada tipográfica */}
        <div className="xl:col-span-5 space-y-2.5">
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
            Vista previa automática de portada
          </p>
          <div className="rounded-xl overflow-hidden border border-[var(--editorial-border-strong)] shadow-md aspect-[4/5] flex">
            <TypographicCover
              variant="edition"
              editionNumber={editionNumber || 1}
              kicker="Portada de la semana"
              headline={headline.trim() || 'EJEMPLO: Titular principal de la edición semanal'}
              subheadline={
                subheadline.trim() ||
                'EJEMPLO: Subtítulo o bajada editorial generada automáticamente con el folio de Flandes, Tolima.'
              }
              dateLabel={dateLabel.trim() || formatIsoDateEs(publishedDate)}
              siteName={siteConfig.siteName}
              logoUrl={siteConfig.logoUrl}
              themeStyle={themeStyle}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Archivo de ediciones creadas */}
      <div className="space-y-4">
        <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-[var(--editorial-ink)]">
          Ediciones registradas ({sortedEditions.length})
        </h3>
        {sortedEditions.length === 0 ? (
          <EmptyState
            icon={<Newspaper className="w-6 h-6" aria-hidden="true" />}
            kicker="Hemeroteca"
            title="Aún no hay ediciones numeradas"
            description="Crea la primera edición en el formulario superior. Puedes guardarla como borrador o publicarla directamente en /ediciones."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedEditions.map((ed) => (
              <article
                key={ed.id}
                className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-display font-bold uppercase tracking-wider">
                    <span className="text-[var(--editorial-primary)] font-tabular">
                      Edición N.º {String(ed.editionNumber).padStart(3, '0')} ·{' '}
                      {ed.dateLabel || formatIsoDateEs(ed.publishedDate)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-sm text-[10px] border ${
                        ed.status === 'published'
                          ? 'border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {ed.status === 'published' ? 'Publicada' : 'Borrador'}
                    </span>
                  </div>
                  <h4 className="font-display text-lg font-extrabold uppercase tracking-tight text-[var(--editorial-ink)]">
                    {ed.headline}
                  </h4>
                  {ed.subheadline && (
                    <p className="text-xs font-editorial text-[var(--editorial-muted)] line-clamp-2">
                      {ed.subheadline}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--editorial-border)]">
                  <EditorialButton variant="secondary" size="sm" onClick={() => loadForEdit(ed)}>
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Editar</span>
                  </EditorialButton>
                  <EditorialButton
                    variant={ed.status === 'published' ? 'ghost' : 'primary'}
                    size="sm"
                    onClick={() => togglePublishStatus(ed)}
                  >
                    {ed.status === 'published' ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pasar a borrador</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Publicar</span>
                      </>
                    )}
                  </EditorialButton>
                  {ed.status === 'published' && (
                    <button
                      type="button"
                      onClick={() => onNavigate(`/edicion/${ed.slug}`)}
                      className="inline-flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-display font-bold uppercase text-[var(--editorial-primary)] hover:underline cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ver</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(ed)}
                    className="ml-auto inline-flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-display font-bold uppercase text-red-600 hover:bg-red-500/10 rounded-sm cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
