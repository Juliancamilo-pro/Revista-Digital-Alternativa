import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Crop,
  Eye,
  FileText,
  GripVertical,
  HelpCircle,
  Image as ImageIcon,
  Link2,
  PenLine,
  Trash2,
} from 'lucide-react';
import { inspectMediaUrl } from '../../lib/mediaEmbeds';
import { generateId, parseMediaUrlMeta } from '../../lib/utils';
import { ContentBlock, OtherVersionProofType, OtherVersionVerdict } from '../../types/editorial';
import { OtherVersionBlock } from '../editorial/OtherVersionBlock';
import { SmartEmbedPlayer } from '../media/SmartEmbedPlayer';

interface BlockItemEditorProps {
  block: ContentBlock;
  index: number;
  isFocused?: boolean;
  isDragOver?: boolean;
  setBlocks: React.Dispatch<React.SetStateAction<ContentBlock[]>>;
  onMoveBlock: (idx: number, dir: -1 | 1) => void;
  onFocusBlock?: (idx: number) => void;
  onDragStartBlock?: (idx: number) => void;
  onDragOverBlock?: (idx: number) => void;
  onDropOnBlock?: (idx: number) => void;
  onDragEndBlock?: () => void;
  onUploadAsset: (
    file: File,
    target:
      | { blockId: string; field: 'imageUrl' | 'beforeImageUrl' | 'afterImageUrl' | 'ovProofUrl' }
      | { blockId: string; carouselAdd?: boolean }
      | string
  ) => void;
  onUploadDocument: (
    file: File,
    target: { blockId: string; field: 'ovProofUrl'; labelField?: 'ovProofLabel' } | string
  ) => void;
  onRequestCropBlockImage: (blockId: string, srcUrl: string) => void;
}

export const BlockItemEditor: React.FC<BlockItemEditorProps> = ({
  block,
  index,
  isFocused = false,
  isDragOver = false,
  setBlocks,
  onMoveBlock,
  onFocusBlock,
  onDragStartBlock,
  onDragOverBlock,
  onDropOnBlock,
  onDragEndBlock,
  onUploadAsset,
  onUploadDocument,
  onRequestCropBlockImage,
}) => {
  const [showOtherVersionPreview, setShowOtherVersionPreview] = useState(false);

  const socialInspection =
    block.type === 'social_embed' && block.embedUrl?.trim()
      ? inspectMediaUrl(block.embedUrl.trim(), 'social')
      : null;

  return (
    <div
      id={`editor-block-${index}`}
      draggable={Boolean(onDragStartBlock)}
      onFocus={() => onFocusBlock?.(index)}
      onClick={() => onFocusBlock?.(index)}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        onDragStartBlock?.(index);
      }}
      onDragOver={(e) => {
        if (!onDragOverBlock) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragOverBlock(index);
      }}
      onDrop={(e) => {
        if (!onDropOnBlock) return;
        e.preventDefault();
        onDropOnBlock(index);
      }}
      onDragEnd={() => onDragEndBlock?.()}
      className={`rounded-xl border p-3.5 space-y-2.5 bg-[#F8F6F1]/50 dark:bg-[#181818] transition-colors ${
        isDragOver
          ? 'border-[var(--editorial-primary)] ring-2 ring-[var(--editorial-primary)]/30'
          : isFocused
          ? 'border-[var(--editorial-primary)]/70'
          : 'border-neutral-300 dark:border-neutral-800'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-display uppercase tracking-wider">
        <span className="inline-flex items-center gap-1.5 font-bold text-[var(--editorial-primary)]">
          <GripVertical
            className="w-3.5 h-3.5 text-[var(--editorial-muted)] cursor-grab active:cursor-grabbing shrink-0"
            aria-hidden="true"
          />
          <span>
            {index + 1}. {block.type === 'paragraph' && 'Párrafo'}
            {block.type === 'heading' && 'Subtítulo'}
            {block.type === 'quote' && 'Cita destacada'}
            {block.type === 'speaker_quote' && 'Cita de entrevistado'}
            {block.type === 'image' && 'Imagen intercalada'}
            {block.type === 'callout' && 'Recuadro destacado'}
            {block.type === 'context_box' && 'Caja de contexto'}
            {block.type === 'list' && 'Lista'}
            {block.type === 'document' && 'Documento / PDF adjunto'}
            {block.type === 'footnote' && `Nota al pie [${block.footnoteNumber || 1}]`}
            {block.type === 'timeline' && 'Línea de tiempo'}
            {block.type === 'table' && 'Tabla de datos'}
            {block.type === 'columns' && 'Columnas paralelas'}
            {block.type === 'before_after' && 'Comparativa Antes / Después'}
            {block.type === 'metrics' && 'Métricas / Cifras clave'}
            {block.type === 'carousel' && 'Carrusel fotográfico'}
            {block.type === 'divider' && 'Separador'}
            {block.type === 'social_embed' && 'Incrustación social / video'}
            {block.type === 'poll' && 'Encuesta lectora'}
            {block.type === 'other_version' && 'La otra versión'}
          </span>
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMoveBlock(index, -1)}
            aria-label="Subir bloque"
            className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMoveBlock(index, 1)}
            aria-label="Bajar bloque"
            className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setBlocks((prev) => prev.filter((_, i) => i !== index))}
            aria-label="Eliminar bloque"
            className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-950 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {(block.type === 'paragraph' || block.type === 'footnote') && (
        <textarea
          rows={block.type === 'paragraph' ? 4 : 2}
          value={block.text || ''}
          onChange={(e) =>
            setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
          }
          placeholder={block.type === 'paragraph' ? 'Escribe el párrafo aquí...' : 'Texto de la fuente o nota al pie...'}
          className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-sm"
        />
      )}

      {block.type === 'heading' && (
        <div className="flex gap-2">
          <select
            value={block.level || 2}
            onChange={(e) =>
              setBlocks((prev) =>
                prev.map((b, i) => (i === index ? { ...b, level: Number(e.target.value) as 2 | 3 | 4 } : b))
              )
            }
            className="px-2 py-2 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
          >
            <option value={2}>H2</option>
            <option value={3}>H3</option>
            <option value={4}>H4</option>
          </select>
          <input
            type="text"
            value={block.text || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
            }
            placeholder="Subtítulo de sección"
            className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 font-display text-lg font-bold"
          />
        </div>
      )}

      {block.type === 'quote' && (
        <div className="space-y-2">
          <textarea
            rows={2}
            value={block.text || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
            }
            placeholder="Texto de la cita destacada..."
            className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-sm italic"
          />
          <input
            type="text"
            value={block.author || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, author: e.target.value } : b)))
            }
            placeholder="Autoría o fuente de la cita (opcional)"
            className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
          />
        </div>
      )}

      {block.type === 'speaker_quote' && (
        <div className="space-y-2">
          <textarea
            rows={2}
            value={block.text || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
            }
            placeholder="Declaración textual de la persona..."
            className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={block.author || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, author: e.target.value } : b)))
              }
              placeholder="Nombre completo"
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
            <input
              type="text"
              value={block.speakerRole || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, speakerRole: e.target.value } : b)))
              }
              placeholder="Cargo o rol"
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={block.imageUrl || ''}
                onChange={(e) =>
                  setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, imageUrl: e.target.value } : b)))
                }
                placeholder="URL retrato"
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              <label className="px-2.5 py-1.5 rounded-full bg-[#111111] text-white text-[11px] font-display font-bold uppercase cursor-pointer">
                Foto
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadAsset(f, block.id);
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {block.type === 'callout' && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={block.calloutTone || 'info'}
              onChange={(e) =>
                setBlocks((prev) =>
                  prev.map((b, i) =>
                    i === index ? { ...b, calloutTone: e.target.value as 'info' | 'key_fact' | 'warning' } : b
                  )
                )
              }
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
            >
              <option value="info">Contexto / Nota</option>
              <option value="key_fact">Dato clave</option>
              <option value="warning">Advertencia</option>
            </select>
            <input
              type="text"
              value={block.calloutTitle || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, calloutTitle: e.target.value } : b)))
              }
              placeholder="Título del recuadro"
              className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
            />
          </div>
          <textarea
            rows={3}
            value={block.text || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
            }
            placeholder="Contenido del recuadro..."
            className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-sm"
          />
        </div>
      )}

      {block.type === 'context_box' && (
        <div className="space-y-2">
          <input
            type="text"
            value={block.calloutTitle || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, calloutTitle: e.target.value } : b)))
            }
            placeholder="Título de la caja de contexto"
            className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
          />
          <textarea
            rows={3}
            value={block.text || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
            }
            placeholder="Antecedentes, glosario o metodología..."
            className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-sm"
          />
        </div>
      )}

      {block.type === 'columns' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setBlocks((prev) =>
                  prev.map((b, i) =>
                    i === index
                      ? {
                          ...b,
                          columns: [
                            b.columns?.[0] || { title: 'Columna 1', body: '' },
                            b.columns?.[1] || { title: 'Columna 2', body: '' },
                          ],
                        }
                      : b
                  )
                )
              }
              className="px-2.5 py-1 rounded-full border border-neutral-300 dark:border-neutral-700 text-[11px] font-bold uppercase cursor-pointer"
            >
              2 columnas
            </button>
            <button
              type="button"
              onClick={() =>
                setBlocks((prev) =>
                  prev.map((b, i) =>
                    i === index
                      ? {
                          ...b,
                          columns: [
                            b.columns?.[0] || { title: 'Columna 1', body: '' },
                            b.columns?.[1] || { title: 'Columna 2', body: '' },
                            b.columns?.[2] || { title: 'Columna 3', body: '' },
                          ],
                        }
                      : b
                  )
                )
              }
              className="px-2.5 py-1 rounded-full border border-neutral-300 dark:border-neutral-700 text-[11px] font-bold uppercase cursor-pointer"
            >
              3 columnas
            </button>
          </div>
          <div className={`grid grid-cols-1 ${(block.columns?.length || 2) === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-2`}>
            {(block.columns || []).map((col, ci) => (
              <div key={ci} className="space-y-1.5">
                <input
                  type="text"
                  value={col.title || ''}
                  onChange={(e) =>
                    setBlocks((prev) =>
                      prev.map((b, i) =>
                        i === index
                          ? {
                              ...b,
                              columns: (b.columns || []).map((c, j) =>
                                j === ci ? { ...c, title: e.target.value } : c
                              ),
                            }
                          : b
                      )
                    )
                  }
                  placeholder={`Título col. ${ci + 1}`}
                  className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
                />
                <textarea
                  rows={3}
                  value={col.body}
                  onChange={(e) =>
                    setBlocks((prev) =>
                      prev.map((b, i) =>
                        i === index
                          ? {
                              ...b,
                              columns: (b.columns || []).map((c, j) =>
                                j === ci ? { ...c, body: e.target.value } : c
                              ),
                            }
                          : b
                      )
                    )
                  }
                  placeholder={`Contenido col. ${ci + 1}`}
                  className="w-full p-2 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {block.type === 'before_after' && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={block.beforeImageUrl || ''}
                  onChange={(e) =>
                    setBlocks((prev) =>
                      prev.map((b, i) => (i === index ? { ...b, beforeImageUrl: e.target.value } : b))
                    )
                  }
                  placeholder="URL imagen Antes"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
                />
                <label className="px-2.5 py-1.5 rounded-full bg-[#111111] text-white text-[11px] font-bold uppercase cursor-pointer">
                  Subir
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadAsset(f, { blockId: block.id, field: 'beforeImageUrl' });
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={block.beforeLabel || ''}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) => (i === index ? { ...b, beforeLabel: e.target.value } : b))
                  )
                }
                placeholder="Etiqueta Antes"
                className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={block.afterImageUrl || ''}
                  onChange={(e) =>
                    setBlocks((prev) =>
                      prev.map((b, i) => (i === index ? { ...b, afterImageUrl: e.target.value } : b))
                    )
                  }
                  placeholder="URL imagen Después"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
                />
                <label className="px-2.5 py-1.5 rounded-full bg-[#111111] text-white text-[11px] font-bold uppercase cursor-pointer">
                  Subir
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadAsset(f, { blockId: block.id, field: 'afterImageUrl' });
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={block.afterLabel || ''}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) => (i === index ? { ...b, afterLabel: e.target.value } : b))
                  )
                }
                placeholder="Etiqueta Después"
                className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
            </div>
          </div>
          <input
            type="text"
            value={block.text || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
            }
            placeholder="Pie comparativo (opcional)"
            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
          />
        </div>
      )}

      {block.type === 'metrics' && (
        <div className="space-y-2">
          <input
            type="text"
            value={block.text || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
            }
            placeholder="Título del panel de cifras (opcional)"
            className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
          />
          {(block.metricItems || []).map((m, mi) => (
            <div key={mi} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={m.value}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            metricItems: (b.metricItems || []).map((x, j) =>
                              j === mi ? { ...x, value: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="Cifra (ej. 42%)"
                className="sm:col-span-3 px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
              />
              <input
                type="text"
                value={m.label}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            metricItems: (b.metricItems || []).map((x, j) =>
                              j === mi ? { ...x, label: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="Etiqueta"
                className="sm:col-span-4 px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              <input
                type="text"
                value={m.detail || ''}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            metricItems: (b.metricItems || []).map((x, j) =>
                              j === mi ? { ...x, detail: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="Fuente o aclaración"
                className="sm:col-span-4 px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? { ...b, metricItems: (b.metricItems || []).filter((_, j) => j !== mi) }
                        : b
                    )
                  )
                }
                className="sm:col-span-1 text-xs text-red-600 font-bold cursor-pointer"
              >
                Quitar
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setBlocks((prev) =>
                prev.map((b, i) =>
                  i === index
                    ? { ...b, metricItems: [...(b.metricItems || []), { value: '', label: '', detail: '' }] }
                    : b
                )
              )
            }
            className="text-xs font-display font-bold uppercase text-[var(--editorial-primary)] cursor-pointer"
          >
            + Añadir métrica
          </button>
        </div>
      )}

      {block.type === 'carousel' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-neutral-500">Diapositivas: {(block.carouselItems || []).length}</span>
            <div className="flex gap-2">
              <label className="px-3 py-1 rounded-full bg-[#111111] text-white text-[11px] font-display font-bold uppercase cursor-pointer">
                + Subir foto
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadAsset(f, { blockId: block.id, carouselAdd: true });
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            carouselItems: [
                              ...(b.carouselItems || []),
                              { id: generateId('car'), url: '', alt: '', caption: '', credit: '' },
                            ],
                          }
                        : b
                    )
                  )
                }
                className="px-2.5 py-1 rounded-full border border-neutral-400 text-[11px] font-bold uppercase cursor-pointer"
              >
                + URL
              </button>
            </div>
          </div>
          {(block.carouselItems || []).map((item, ci) => (
            <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={item.url}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            carouselItems: (b.carouselItems || []).map((x, j) =>
                              j === ci ? { ...x, url: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="URL imagen"
                className="sm:col-span-3 px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              <input
                type="text"
                value={item.alt || ''}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            carouselItems: (b.carouselItems || []).map((x, j) =>
                              j === ci ? { ...x, alt: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="Texto alt (obligatorio)"
                className={`sm:col-span-3 px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border text-xs ${
                  item.url.trim() && !item.alt.trim()
                    ? 'border-amber-500'
                    : 'border-neutral-300 dark:border-neutral-700'
                }`}
              />
              <input
                type="text"
                value={item.caption}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            carouselItems: (b.carouselItems || []).map((x, j) =>
                              j === ci ? { ...x, caption: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="Pie de foto"
                className="sm:col-span-3 px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              <input
                type="text"
                value={item.credit}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            carouselItems: (b.carouselItems || []).map((x, j) =>
                              j === ci ? { ...x, credit: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="Crédito"
                className="sm:col-span-2 px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? { ...b, carouselItems: (b.carouselItems || []).filter((_, j) => j !== ci) }
                        : b
                    )
                  )
                }
                className="sm:col-span-1 text-xs text-red-600 font-bold cursor-pointer"
              >
                Quitar
              </button>
            </div>
          ))}
        </div>
      )}

      {block.type === 'divider' && (
        <select
          value={block.dividerVariant || 'line'}
          onChange={(e) =>
            setBlocks((prev) =>
              prev.map((b, i) =>
                i === index
                  ? { ...b, dividerVariant: e.target.value as 'line' | 'asterisks' | 'red_rule' }
                  : b
              )
            )
          }
          className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
        >
          <option value="line">Línea sutil centrada</option>
          <option value="asterisks">Asteriscos editoriales (* * *)</option>
          <option value="red_rule">Trazo rojo editorial</option>
        </select>
      )}

      {block.type === 'list' && (
        <div className="space-y-2">
          <select
            value={block.listStyle || 'unordered'}
            onChange={(e) =>
              setBlocks((prev) =>
                prev.map((b, i) =>
                  i === index ? { ...b, listStyle: e.target.value as 'unordered' | 'ordered' } : b
                )
              )
            }
            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
          >
            <option value="unordered">Lista con viñetas</option>
            <option value="ordered">Lista numerada</option>
          </select>
          <textarea
            rows={4}
            value={(block.listItems || []).join('\n')}
            onChange={(e) =>
              setBlocks((prev) =>
                prev.map((b, i) => (i === index ? { ...b, listItems: e.target.value.split('\n') } : b))
              )
            }
            placeholder="Escribe un elemento por línea..."
            className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-sm"
          />
        </div>
      )}

      {block.type === 'document' && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={block.documentUrl || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, documentUrl: e.target.value } : b)))
              }
              placeholder="URL del documento PDF o anexo"
              className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
            <label className="px-3 py-1.5 rounded-full bg-[#111111] text-white text-xs font-display font-bold uppercase cursor-pointer">
              Subir PDF
              <input
                type="file"
                accept="application/pdf,.pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadDocument(f, block.id);
                }}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={block.documentTitle || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, documentTitle: e.target.value } : b)))
              }
              placeholder="Nombre del documento"
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
            <input
              type="text"
              value={block.documentDescription || ''}
              onChange={(e) =>
                setBlocks((prev) =>
                  prev.map((b, i) => (i === index ? { ...b, documentDescription: e.target.value } : b))
                )
              }
              placeholder="Descripción breve o contexto"
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
          </div>
        </div>
      )}

      {block.type === 'image' && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={block.imageUrl || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, imageUrl: e.target.value } : b)))
              }
              placeholder="URL de imagen"
              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
            {block.imageUrl && parseMediaUrlMeta(block.imageUrl).cleanUrl && (
              <button
                type="button"
                onClick={() => onRequestCropBlockImage(block.id, parseMediaUrlMeta(block.imageUrl).cleanUrl)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-neutral-400 dark:border-neutral-700 text-xs font-display font-bold uppercase cursor-pointer"
              >
                <Crop className="w-3 h-3" />
                <span>Recortar</span>
              </button>
            )}
            <label className="px-3 py-1.5 rounded-full bg-[#111111] text-white text-xs font-display font-bold uppercase cursor-pointer">
              Subir
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadAsset(f, block.id);
                }}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={block.imageAlt || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, imageAlt: e.target.value } : b)))
              }
              placeholder="Texto alternativo (obligatorio)"
              className={`px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border text-xs ${
                block.imageUrl?.trim() && !block.imageAlt?.trim()
                  ? 'border-amber-500'
                  : 'border-neutral-300 dark:border-neutral-700'
              }`}
            />
            <input
              type="text"
              value={block.imageCaption || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, imageCaption: e.target.value } : b)))
              }
              placeholder="Pie de foto o nota de figura"
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
            <input
              type="text"
              value={block.imageCredit || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, imageCredit: e.target.value } : b)))
              }
              placeholder="Crédito fotográfico"
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
          </div>
        </div>
      )}

      {block.type === 'timeline' && (
        <div className="space-y-2">
          <input
            type="text"
            value={block.text || ''}
            onChange={(e) =>
              setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
            }
            placeholder="Título de la línea de tiempo"
            className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
          />
          {(block.timelineEntries || []).map((te, ti) => (
            <div key={ti} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={te.date}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            timelineEntries: (b.timelineEntries || []).map((x, j) =>
                              j === ti ? { ...x, date: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="Fecha / Hora"
                className="px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              <input
                type="text"
                value={te.title}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            timelineEntries: (b.timelineEntries || []).map((x, j) =>
                              j === ti ? { ...x, title: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="Evento"
                className="px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              <input
                type="text"
                value={te.detail}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            timelineEntries: (b.timelineEntries || []).map((x, j) =>
                              j === ti ? { ...x, detail: e.target.value } : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder="Detalle"
                className="px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setBlocks((prev) =>
                prev.map((b, i) =>
                  i === index
                    ? {
                        ...b,
                        timelineEntries: [
                          ...(b.timelineEntries || []),
                          { date: '', title: '', detail: '' },
                        ],
                      }
                    : b
                )
              )
            }
            className="text-xs font-display font-bold uppercase text-[var(--editorial-primary)] cursor-pointer"
          >
            + Añadir hito
          </button>
        </div>
      )}

      {block.type === 'table' && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={block.text || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, text: e.target.value } : b)))
              }
              placeholder="Título de la tabla"
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
            />
            <input
              type="text"
              value={block.tableCaption || ''}
              onChange={(e) =>
                setBlocks((prev) =>
                  prev.map((b, i) => (i === index ? { ...b, tableCaption: e.target.value } : b))
                )
              }
              placeholder="Nota / pie de tabla (ej. Fuente: DANE)"
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
          </div>
          <input
            type="text"
            value={(block.tableHeaders || []).join(' | ')}
            onChange={(e) =>
              setBlocks((prev) =>
                prev.map((b, i) =>
                  i === index
                    ? { ...b, tableHeaders: e.target.value.split('|').map((s) => s.trim()) }
                    : b
                )
              )
            }
            placeholder="Encabezados separados por |"
            className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
          />
          <textarea
            rows={3}
            value={(block.tableRows || []).map((r) => r.join(' | ')).join('\n')}
            onChange={(e) =>
              setBlocks((prev) =>
                prev.map((b, i) =>
                  i === index
                    ? {
                        ...b,
                        tableRows: e.target.value
                          .split('\n')
                          .filter(Boolean)
                          .map((line) => line.split('|').map((s) => s.trim())),
                      }
                    : b
                )
              )
            }
            placeholder="Una fila por línea, columnas separadas por |"
            className="w-full p-2 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-tabular"
          />
        </div>
      )}

      {block.type === 'social_embed' && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={block.embedPlatform || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, embedPlatform: e.target.value } : b)))
              }
              placeholder="Plataforma (YouTube, Spotify, TikTok...)"
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
            <input
              type="url"
              value={block.embedUrl || ''}
              onChange={(e) =>
                setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, embedUrl: e.target.value } : b)))
              }
              placeholder="https://youtube.com/..., instagram.com/p/..., tiktok.com/..."
              className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
            />
          </div>
          {socialInspection && (
            <p
              className={`inline-flex items-center gap-1.5 text-[11px] ${
                !socialInspection.isValid
                  ? 'text-red-600 dark:text-red-400'
                  : socialInspection.warning
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {!socialInspection.isValid || socialInspection.warning ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {!socialInspection.isValid
                  ? socialInspection.errorReason
                  : socialInspection.warning || `${socialInspection.platformLabel} detectado`}
              </span>
            </p>
          )}
          {socialInspection?.isValid && (
            <SmartEmbedPlayer
              url={block.embedUrl || ''}
              platformLabelOverride={block.embedPlatform}
              kindHint="social"
              compact
            />
          )}
        </div>
      )}

      {block.type === 'poll' && (
        <div className="space-y-2">
          <input
            type="text"
            maxLength={180}
            value={block.pollQuestion || ''}
            onChange={(e) =>
              setBlocks((prev) =>
                prev.map((b, i) =>
                  i === index
                    ? {
                        ...b,
                        pollId: b.pollId || generateId('poll'),
                        pollQuestion: e.target.value,
                      }
                    : b
                )
              )
            }
            placeholder="Pregunta de la encuesta para lectores..."
            className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs font-bold"
          />
          {(block.pollOptions || []).map((opt, oi) => (
            <div key={oi} className="flex gap-2 items-center">
              <input
                type="text"
                maxLength={100}
                value={opt}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) =>
                      i === index
                        ? {
                            ...b,
                            pollOptions: (b.pollOptions || []).map((x, j) =>
                              j === oi ? e.target.value : x
                            ),
                          }
                        : b
                    )
                  )
                }
                placeholder={`Opción ${oi + 1}`}
                className="flex-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              {(block.pollOptions || []).length > 2 && (
                <button
                  type="button"
                  onClick={() =>
                    setBlocks((prev) =>
                      prev.map((b, i) =>
                        i === index
                          ? {
                              ...b,
                              pollOptions: (b.pollOptions || []).filter((_, j) => j !== oi),
                            }
                          : b
                      )
                    )
                  }
                  className="text-xs text-red-600 font-bold cursor-pointer"
                >
                  Quitar
                </button>
              )}
            </div>
          ))}
          {(block.pollOptions || []).length < 6 && (
            <button
              type="button"
              onClick={() =>
                setBlocks((prev) =>
                  prev.map((b, i) =>
                    i === index
                      ? {
                          ...b,
                          pollId: b.pollId || generateId('poll'),
                          pollOptions: [...(b.pollOptions || []), ''],
                        }
                      : b
                  )
                )
              }
              className="text-xs font-display font-bold uppercase text-[var(--editorial-primary)] cursor-pointer"
            >
              + Añadir opción (máx. 6)
            </button>
          )}
        </div>
      )}

      {block.type === 'other_version' && (
        <div className="space-y-3.5 pt-1">
          {/* Selector de calificación / veredicto */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
                Calificación editorial
              </span>
              <button
                type="button"
                onClick={() => setShowOtherVersionPreview((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111111] font-display text-[11px] font-bold uppercase tracking-wider hover:border-[var(--editorial-primary)] cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[var(--editorial-primary)]" />
                <span>{showOtherVersionPreview ? 'Ocultar vista previa' : 'Ver sello visual'}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  {
                    value: 'false' as OtherVersionVerdict,
                    label: 'Falsa',
                    hint: 'Aplica tachado con lápiz rojo',
                    icon: PenLine,
                    activeClass:
                      'border-[var(--editorial-primary)] bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)] dark:text-[#FCA5A5]',
                  },
                  {
                    value: 'unconfirmed' as OtherVersionVerdict,
                    label: 'Sin confirmar',
                    hint: 'Sin tachado',
                    icon: HelpCircle,
                    activeClass:
                      'border-amber-600 bg-amber-500/10 text-amber-900 dark:text-amber-300',
                  },
                  {
                    value: 'true' as OtherVersionVerdict,
                    label: 'Cierta',
                    hint: 'Sin tachado',
                    icon: CheckCircle2,
                    activeClass:
                      'border-emerald-600 bg-emerald-600/10 text-emerald-900 dark:text-emerald-300',
                  },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = (block.ovVerdict || 'unconfirmed') === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setBlocks((prev) =>
                        prev.map((b, i) => (i === index ? { ...b, ovVerdict: opt.value } : b))
                      )
                    }
                    className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? opt.activeClass
                        : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111111] text-neutral-700 dark:text-neutral-300 hover:border-neutral-500'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{opt.label}</span>
                    </span>
                    <span className="block text-[11px] opacity-80 mt-0.5">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. Lo que se dijo & 2. Lo que encontramos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
                1. Lo que se dijo
              </label>
              <textarea
                rows={4}
                maxLength={1200}
                value={block.ovSaid || ''}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) => (i === index ? { ...b, ovSaid: e.target.value } : b))
                  )
                }
                placeholder="EJEMPLO: Declaración oficial o afirmación pública que se contrasta (texto de ejemplo, no publicar)."
                className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs leading-relaxed"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-primary)]">
                2. Lo que encontramos
              </label>
              <textarea
                rows={4}
                maxLength={1600}
                value={block.ovFound || ''}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) => (i === index ? { ...b, ovFound: e.target.value } : b))
                  )
                }
                placeholder="EJEMPLO: Dato verificado con documentos públicos, contratos o reportería en terreno (texto de ejemplo, no publicar)."
                className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs leading-relaxed"
              />
            </div>
          </div>

          {/* 3. La prueba (enlace, documento o imagen) */}
          <div className="rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111111] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                3. La prueba (enlace, documento o imagen)
              </span>
              <div className="inline-flex rounded-md border border-neutral-300 dark:border-neutral-700 overflow-hidden">
                {(
                  [
                    ['link', 'Enlace', Link2],
                    ['document', 'Documento', FileText],
                    ['image', 'Imagen', ImageIcon],
                  ] as const
                ).map(([pType, pLabel, PIcon]) => {
                  const active = (block.ovProofType || 'link') === pType;
                  return (
                    <button
                      key={pType}
                      type="button"
                      onClick={() =>
                        setBlocks((prev) =>
                          prev.map((b, i) =>
                            i === index ? { ...b, ovProofType: pType as OtherVersionProofType } : b
                          )
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--editorial-primary)] text-white'
                          : 'bg-transparent text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <PIcon className="w-3 h-3 shrink-0" />
                      <span>{pLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              <input
                type="url"
                maxLength={600}
                value={block.ovProofUrl || ''}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) => (i === index ? { ...b, ovProofUrl: e.target.value } : b))
                  )
                }
                placeholder={
                  block.ovProofType === 'image'
                    ? 'URL de la imagen de respaldo o súbela con el botón...'
                    : block.ovProofType === 'document'
                    ? 'URL del documento PDF/anexo o súbelo con el botón...'
                    : 'https://... (enlace a fuente oficial, SECOP, acta o registro)'
                }
                className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg bg-[#F8F6F1] dark:bg-[#1A1A1A] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              {block.ovProofType === 'image' && (
                <label className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-[#F8F6F1] dark:bg-[#1A1A1A] hover:border-[var(--editorial-primary)] text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer shrink-0">
                  Subir imagen
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadAsset(file, { blockId: block.id, field: 'ovProofUrl' });
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
              {block.ovProofType === 'document' && (
                <label className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-[#F8F6F1] dark:bg-[#1A1A1A] hover:border-[var(--editorial-primary)] text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer shrink-0">
                  Subir documento
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        onUploadDocument(file, {
                          blockId: block.id,
                          field: 'ovProofUrl',
                          labelField: 'ovProofLabel',
                        });
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={220}
                value={block.ovProofLabel || ''}
                onChange={(e) =>
                  setBlocks((prev) =>
                    prev.map((b, i) => (i === index ? { ...b, ovProofLabel: e.target.value } : b))
                  )
                }
                placeholder="EJEMPLO: Nombre del documento, folio o descripción de la prueba"
                className="px-2.5 py-1.5 rounded-lg bg-[#F8F6F1] dark:bg-[#1A1A1A] border border-neutral-300 dark:border-neutral-700 text-xs"
              />
              {block.ovProofType === 'image' && (
                <input
                  type="text"
                  maxLength={280}
                  value={block.ovProofAlt || ''}
                  onChange={(e) =>
                    setBlocks((prev) =>
                      prev.map((b, i) => (i === index ? { ...b, ovProofAlt: e.target.value } : b))
                    )
                  }
                  placeholder="Texto alternativo (alt) de la imagen de prueba"
                  className={`px-2.5 py-1.5 rounded-lg bg-[#F8F6F1] dark:bg-[#1A1A1A] border text-xs ${
                    block.ovProofUrl?.trim() && !block.ovProofAlt?.trim()
                      ? 'border-amber-500'
                      : 'border-neutral-300 dark:border-neutral-700'
                  }`}
                />
              )}
            </div>
          </div>

          {/* 4. Respuesta del señalado */}
          <div className="space-y-1">
            <label className="block font-display text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
              4. Respuesta del señalado
            </label>
            <textarea
              rows={2}
              maxLength={1200}
              value={block.ovResponse || ''}
              onChange={(e) =>
                setBlocks((prev) =>
                  prev.map((b, i) => (i === index ? { ...b, ovResponse: e.target.value } : b))
                )
              }
              placeholder="EJEMPLO: Respuesta recibida o constancia de la fecha en que se enviaron preguntas (texto de ejemplo, no publicar)."
              className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 text-xs leading-relaxed"
            />
          </div>

          {showOtherVersionPreview && (
            <div className="pt-1">
              <OtherVersionBlock block={block} compact />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
