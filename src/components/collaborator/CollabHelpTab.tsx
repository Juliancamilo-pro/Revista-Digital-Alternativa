import React from 'react';
import { BookOpen, CheckSquare, Keyboard, Shield } from 'lucide-react';

export const CollabHelpTab: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-extrabold uppercase text-[var(--editorial-primary)] flex items-center gap-2">
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          <span>Criterios editoriales (Colombia)</span>
        </h3>
        <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--editorial-ink)]/90">
          <li>
            <strong>Verificación y contexto:</strong> Contrasta cifras oficiales y testimonios territoriales. Usa la etiqueta de estado editorial (<em>Verificado</em>, <em>Contrastado</em>, <em>Opinión</em> o <em>En desarrollo</em>) con honestidad frente a la audiencia.
          </li>
          <li>
            <strong>Transparencia de fuentes:</strong> Adjunta enlaces públicos en la sección <em>Fuentes consultadas</em> y protege la identidad de fuentes reservadas evitando datos personales identificables.
          </li>
          <li>
            <strong>Redacción clara:</strong> Incluye un <em>Resumen en 30 segundos</em> en notas extensas y utiliza subtítulos (H2/H3) para facilitar la lectura en teléfonos móviles.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-extrabold uppercase text-[var(--editorial-primary)] flex items-center gap-2">
          <Keyboard className="w-4 h-4" aria-hidden="true" />
          <span>Atajos del editor por bloques</span>
        </h3>
        <dl className="divide-y divide-[var(--editorial-border)] text-sm">
          <div className="py-2 flex justify-between gap-2">
            <dt className="font-semibold">Guardar borrador e historial</dt>
            <dd className="font-mono text-xs text-[var(--editorial-muted)]">Ctrl / Cmd + S</dd>
          </div>
          <div className="py-2 flex justify-between gap-2">
            <dt className="font-semibold">Alternar vista previa</dt>
            <dd className="font-mono text-xs text-[var(--editorial-muted)]">Ctrl / Cmd + Shift + P</dd>
          </div>
          <div className="py-2 flex justify-between gap-2">
            <dt className="font-semibold">Mover bloque enfocado arriba/abajo</dt>
            <dd className="font-mono text-xs text-[var(--editorial-muted)]">Alt + Flecha Arriba / Abajo</dd>
          </div>
          <div className="py-2 flex justify-between gap-2">
            <dt className="font-semibold">Reordenar bloques visualmente</dt>
            <dd className="font-mono text-xs text-[var(--editorial-muted)]">Arrastrar desde el icono lateral</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-3">
        <h3 className="font-display text-lg font-extrabold uppercase text-[var(--editorial-primary)] flex items-center gap-2">
          <CheckSquare className="w-4 h-4" aria-hidden="true" />
          <span>Lista de chequeo de accesibilidad (texto alt)</span>
        </h3>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--editorial-muted)]">
          <li>Toda fotografía de portada e imagen en el cuerpo debe incluir texto alternativo descriptivo (<code>alt</code>) y crédito fotográfico.</li>
          <li>Evita usar únicamente mayúsculas sostenidas dentro de párrafos largos; resérvalas para cintillos cortos.</li>
          <li>Usa el verificador de enlaces y legibilidad del editor para detectar párrafos superiores a 150 palabras o enlaces rotos antes de publicar.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-3">
        <h3 className="font-display text-lg font-extrabold uppercase text-[var(--editorial-primary)] flex items-center gap-2">
          <Shield className="w-4 h-4" aria-hidden="true" />
          <span>Protección de datos (Ley 1581 de 2012)</span>
        </h3>
        <p className="text-sm leading-relaxed text-[var(--editorial-muted)]">
          Tus datos privados en <em>Mi perfil y privacidad</em> permanecen cifrados y ocultos al público salvo los campos que marques expresamente como <strong>Visible</strong>. Si tu cuenta permanece sin actividad durante el período configurado por la dirección editorial (por defecto 60 días), recibirás avisos con 30 días y 7 días de antelación antes de la depuración automática.
        </p>
      </section>
    </div>
  );
};
