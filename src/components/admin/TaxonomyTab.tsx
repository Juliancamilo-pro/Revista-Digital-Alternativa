import React, { useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import { generateId, slugify } from '../../lib/utils';
import { Category, SeriesItem } from '../../types/editorial';
import { EditorialButton, editorialInputClass } from '../ui/EditorialPrimitives';

interface TaxonomyTabProps {
  categories: Category[];
  seriesList: SeriesItem[];
  adminUid: string;
  adminActorName: string;
  onNotify: (msg: string) => void;
}

export const TaxonomyTab: React.FC<TaxonomyTabProps> = ({
  categories,
  seriesList,
  adminUid,
  adminActorName,
  onNotify,
}) => {
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catParent, setCatParent] = useState('');
  const [serTitle, setSerTitle] = useState('');
  const [serDesc, setSerDesc] = useState('');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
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

      <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-xl font-extrabold uppercase">Series y especiales</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const cleanTitle = serTitle.trim().slice(0, 160);
            if (cleanTitle.length < 2) {
              onNotify('El título de la serie debe tener al menos 2 caracteres.');
              return;
            }
            try {
              const id = generateId('ser');
              await setDoc(doc(db, 'series', id), {
                id,
                title: cleanTitle,
                slug: slugify(cleanTitle).slice(0, 160),
                description: serDesc.trim().slice(0, 1200),
                featured: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              await logAdminActivity(adminUid, adminActorName, 'Serie/Especial creado', `Serie: ${cleanTitle}`);
              setSerTitle('');
              setSerDesc('');
              onNotify('Serie creada.');
            } catch {
              onNotify('No se pudo crear la serie.');
            }
          }}
          className="space-y-3 border-b border-[var(--editorial-border)] pb-4"
        >
          <input
            type="text"
            required
            minLength={2}
            maxLength={160}
            value={serTitle}
            onChange={(e) => setSerTitle(e.target.value)}
            placeholder="Título del especial o dossier"
            className={editorialInputClass}
          />
          <textarea
            rows={2}
            required
            maxLength={1200}
            value={serDesc}
            onChange={(e) => setSerDesc(e.target.value)}
            placeholder="Descripción"
            className={editorialInputClass}
          />
          <EditorialButton type="submit">Crear serie</EditorialButton>
        </form>
        <div className="divide-y divide-[var(--editorial-border)]">
          {seriesList.length === 0 ? (
            <p className="py-4 text-sm text-[var(--editorial-muted)]">No hay series creadas todavía.</p>
          ) : (
            seriesList.map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span>{s.title}</span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await deleteDoc(doc(db, 'series', s.id));
                      await logAdminActivity(adminUid, adminActorName, 'Serie eliminada', `Serie: ${s.title}`);
                      onNotify('Serie eliminada.');
                    } catch {
                      onNotify('No se pudo eliminar la serie.');
                    }
                  }}
                  className="text-xs text-red-600 font-display font-bold uppercase cursor-pointer hover:underline"
                >
                  Eliminar
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
