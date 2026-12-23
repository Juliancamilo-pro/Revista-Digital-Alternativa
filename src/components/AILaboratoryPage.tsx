import React, { useState } from 'react';
import {
  FileText,
  Gauge,
  Languages,
  Lock,
  MessageSquare,
  Mic,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { AudioTranscribePanel } from './ai/AudioTranscribePanel';
import { DecisionEvaluatorPanel } from './ai/DecisionEvaluatorPanel';
import { DocumentAnalyzerPanel } from './ai/DocumentAnalyzerPanel';
import { EditorialChatPanel } from './ai/EditorialChatPanel';
import { LiveTranslatePanel } from './ai/LiveTranslatePanel';
import {
  EDITORIAL_CONTAINER_CLASS,
  EditorialButton,
  EditorialNotice,
  SectionHeader,
} from './ui/EditorialPrimitives';

type LabTabId = 'chat' | 'decision' | 'docs' | 'transcribe' | 'translate';

const TABS: Array<{ id: LabTabId; label: string; icon: React.ReactNode }> = [
  { id: 'chat', label: 'Asistente', icon: <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'decision', label: 'Evaluador', icon: <Gauge className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'docs', label: 'Documentos', icon: <FileText className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'transcribe', label: 'Transcribir', icon: <Mic className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'translate', label: 'Traductor', icon: <Languages className="w-3.5 h-3.5" aria-hidden="true" /> },
];

export const AILaboratoryPage: React.FC = () => {
  const { firebaseUser, isAdmin, isActiveCollaborator } = useAuth();
  const { setAuthModalOpen, navigate } = useSite();
  const [activeTab, setActiveTab] = useState<LabTabId>('chat');

  const canUseLab = Boolean(firebaseUser && (isAdmin || isActiveCollaborator));

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-10 sm:py-14 space-y-8`}>
      <SectionHeader
        kicker="Mesa de apoyo · Flandes, Tolima"
        title="Laboratorio Editorial IA"
        subtitle="Herramientas de apoyo para investigación, revisión de documentos, transcripción de entrevistas y traducción en vivo. Todas las decisiones de publicación siguen siendo humanas."
      />

      {!firebaseUser ? (
        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-8 sm:p-10 text-center space-y-4 max-w-2xl mx-auto">
          <div className="w-11 h-11 rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] text-[var(--editorial-primary)] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[var(--editorial-ink)]">
            Acceso exclusivo de redacción
          </h2>
          <p className="text-sm font-editorial text-[var(--editorial-muted)] max-w-md mx-auto leading-relaxed">
            Inicia sesión con tu cuenta de colaborador activo o dirección editorial para utilizar el asistente, el analizador de documentos, el transcriptor y el traductor en vivo.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <EditorialButton variant="ink" onClick={() => setAuthModalOpen(true)}>
              Ingresar
            </EditorialButton>
            <EditorialButton variant="secondary" onClick={() => navigate('/unete')}>
              Postularme como colaborador
            </EditorialButton>
          </div>
        </div>
      ) : !canUseLab ? (
        <div className="max-w-2xl mx-auto space-y-4">
          <EditorialNotice tone="warning">
            <p className="font-display font-bold uppercase tracking-wider">
              Rol editorial requerido
            </p>
            <p className="mt-1">
              Tu cuenta de lector no tiene permisos de mesa de redacción. Como lector puedes seguir disfrutando la narración con voz natural directamente en los artículos publicados.
            </p>
          </EditorialNotice>
          <div className="flex flex-wrap gap-3">
            <EditorialButton variant="primary" onClick={() => navigate('/')}>
              Volver a portada
            </EditorialButton>
            <EditorialButton variant="secondary" onClick={() => navigate('/unete')}>
              Unirme a la redacción
            </EditorialButton>
          </div>
        </div>
      ) : (
        <section className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden">
          <div
            role="tablist"
            aria-label="Herramientas del laboratorio editorial"
            className="flex items-center gap-1 overflow-x-auto px-4 pt-3 border-b border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)]/70"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-display font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--editorial-primary)] text-[var(--editorial-primary)] bg-[var(--editorial-surface)] rounded-t-lg'
                      : 'border-transparent text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6">
            {activeTab === 'chat' && <EditorialChatPanel />}
            {activeTab === 'decision' && <DecisionEvaluatorPanel />}
            {activeTab === 'docs' && <DocumentAnalyzerPanel />}
            {activeTab === 'transcribe' && <AudioTranscribePanel />}
            {activeTab === 'translate' && <LiveTranslatePanel />}
          </div>
        </section>
      )}

      <p className="text-xs font-editorial text-[var(--editorial-muted)] max-w-3xl leading-relaxed">
        Las funciones de apoyo se ejecutan exclusivamente con modelos estándar en el servidor y no almacenan borradores ni entrevistas. Los módulos de generación de video y capas SVG editables requieren una clave API con facturación activa, por lo que no están habilitados en esta edición.
      </p>
    </main>
  );
};
