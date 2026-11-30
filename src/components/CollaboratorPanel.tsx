import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FileEdit,
  HelpCircle,
  KeyRound,
  Lock,
  MessageCircle,
  MessageSquare,
  Plus,
  Reply,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { db } from '../lib/firebase';
import { computeInactivityState } from '../lib/inactivityLifecycle';
import { generateId, toDate } from '../lib/utils';
import { AnalyticsEvent, CommentItem, Post, UserNotification } from '../types/editorial';
import { CollabCalendarTab } from './collaborator/CollabCalendarTab';
import { CollabHelpTab } from './collaborator/CollabHelpTab';
import { CollabNotificationsTab } from './collaborator/CollabNotificationsTab';
import { CollabPermissionsTab } from './collaborator/CollabPermissionsTab';
import { CollabPostsTab } from './collaborator/CollabPostsTab';
import { CollabProfileTab } from './collaborator/CollabProfileTab';
import { CollabStatsTab } from './collaborator/CollabStatsTab';
import {
  EditorialButton,
  EditorialNotice,
  EditorialStatCard,
  EmptyState,
  FilterChip,
  editorialInputClass,
} from './ui/EditorialPrimitives';
import { VerifiedBadge } from './VerifiedBadge';

const BlockEditor = lazy(() => import('./BlockEditor').then((m) => ({ default: m.BlockEditor })));
const ChatWorkspace = lazy(() =>
  import('./chat/ChatWorkspace').then((m) => ({ default: m.ChatWorkspace }))
);

type CollabTab =
  | 'posts'
  | 'comments'
  | 'chat'
  | 'calendar'
  | 'notifications'
  | 'profile'
  | 'stats'
  | 'permissions'
  | 'help';

export const CollaboratorPanel: React.FC = () => {
  const {
    firebaseUser,
    userAccount,
    collaboratorProfile,
    isActiveCollaborator,
    isCollaborator,
    refreshUserDocs,
    keepAccountActive,
  } = useAuth();
  const { myPosts, siteConfig, navigate, setAuthModalOpen } = useSite();

  const [tab, setTab] = useState<CollabTab>('posts');
  const [editingPost, setEditingPost] = useState<Post | null | undefined>(undefined);
  const [ownComments, setOwnComments] = useState<CommentItem[]>([]);
  const [ownAnalytics, setOwnAnalytics] = useState<AnalyticsEvent[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [panelError, setPanelError] = useState('');
  const [panelNotice, setPanelNotice] = useState('');
  const [keepingActive, setKeepingActive] = useState(false);

  useEffect(() => {
    if (!firebaseUser || !isActiveCollaborator) return;
    const unsubComments = onSnapshot(
      query(collection(db, 'comments'), where('postAuthorId', '==', firebaseUser.uid)),
      (snap) => setOwnComments(snap.docs.map((d) => d.data() as CommentItem)),
      (err) => console.warn('Collab comments:', err)
    );
    const unsubStats = onSnapshot(
      query(collection(db, 'analytics_events'), where('authorId', '==', firebaseUser.uid)),
      (snap) => setOwnAnalytics(snap.docs.map((d) => d.data() as AnalyticsEvent)),
      (err) => console.warn('Collab stats:', err)
    );
    const unsubNotifs = onSnapshot(
      query(collection(db, 'user_notifications'), where('recipientUid', '==', firebaseUser.uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as UserNotification)
          .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime());
        setNotifications(list);
      },
      (err) => console.warn('Collab notifications:', err)
    );
    return () => {
      unsubComments();
      unsubStats();
      unsubNotifs();
    };
  }, [firebaseUser, isActiveCollaborator]);

  if (!firebaseUser) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon={<User className="w-6 h-6" />}
          kicker="Redacción colaborativa"
          title="Panel de Colaboradores"
          description="Inicia sesión con tu cuenta de colaborador o regístrate con tu código de invitación."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <EditorialButton onClick={() => setAuthModalOpen(true)}>Iniciar sesión</EditorialButton>
              <EditorialButton variant="secondary" onClick={() => navigate('/unete')}>
                Registrarme con código
              </EditorialButton>
            </div>
          }
        />
      </main>
    );
  }

  if (!isCollaborator) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon={<Lock className="w-6 h-6" />}
          kicker="Acceso restringido"
          title="Cuenta de lector"
          description="Tu cuenta actual tiene rol de lector. Para publicar contenidos necesitas registrarte mediante código de invitación."
          action={<EditorialButton onClick={() => navigate('/unete')}>Ir a registro de colaborador</EditorialButton>}
        />
      </main>
    );
  }

  if (!isActiveCollaborator) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon={<Clock className="w-6 h-6" />}
          kicker="Estado de verificación"
          title={`Cuenta: ${userAccount?.status === 'suspended' ? 'Suspendida' : 'Pendiente de aprobación'}`}
          description={
            userAccount?.status === 'suspended'
              ? 'Tu acceso editorial se encuentra temporalmente suspendido por la administración.'
              : 'Tu solicitud fue verificada con el código de invitación y está en revisión por la administración del medio.'
          }
        />
      </main>
    );
  }

  const publishedCount = myPosts.filter((p) => p.status === 'published').length;
  const reviewCount = myPosts.filter((p) => p.status === 'in_review').length;
  const draftCount = myPosts.filter((p) => p.status === 'draft').length;
  const totalViews = myPosts.reduce((acc, p) => acc + (p.viewCount || 0), 0);
  const avgReadSec = ownAnalytics.length
    ? Math.round(ownAnalytics.reduce((a, e) => a + (e.readDurationSec || 0), 0) / ownAnalytics.length)
    : 0;
  const unreadNotifsCount = notifications.filter((n) => !n.read).length;
  const isVerifiedCollab = userAccount?.status === 'active' && collaboratorProfile?.status === 'active';

  const handleReplyToComment = async (parent: CommentItem) => {
    const clean = replyText.trim().slice(0, 2000);
    if (!clean) return;
    setPanelError('');
    try {
      const id = generateId('cmt');
      const authorDisplay = (collaboratorProfile?.name || userAccount?.displayName || 'Colaborador')
        .trim()
        .slice(0, 80);
      await setDoc(doc(db, 'comments', id), {
        id,
        postId: parent.postId,
        postTitle: parent.postTitle.slice(0, 220),
        postAuthorId: parent.postAuthorId,
        parentId: parent.id,
        authorId: firebaseUser.uid,
        authorName: authorDisplay || 'Colaborador',
        authorIsAnonymous: false,
        authorIsAdmin: false,
        authorProfileId: firebaseUser.uid,
        ...(collaboratorProfile?.showAvatar && collaboratorProfile?.avatarUrl
          ? { authorAvatar: collaboratorProfile.avatarUrl.slice(0, 400000) }
          : {}),
        text: clean,
        status: siteConfig.commentModerationMode === 'pre' ? 'pending' : 'approved',
        likesCount: 0,
        reportCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReplyTargetId(null);
      setReplyText('');
    } catch {
      setPanelError('No se pudo publicar tu respuesta.');
    }
  };

  const handleMarkNotificationRead = async (notifId: string) => {
    try {
      await updateDoc(doc(db, 'user_notifications', notifId), {
        read: true,
        readAt: serverTimestamp(),
      });
    } catch {
      setPanelError('No se pudo marcar la notificación como leída.');
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.slice(0, 200).forEach((n) => {
        batch.update(doc(db, 'user_notifications', n.id), {
          read: true,
          readAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch {
      setPanelError('No se pudieron actualizar las notificaciones.');
    }
  };

  if (editingPost !== undefined) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-[var(--editorial-muted)]">
              Cargando editor editorial...
            </div>
          }
        >
          <BlockEditor
            initialPost={editingPost}
            onSaved={() => setEditingPost(undefined)}
            onCancel={() => setEditingPost(undefined)}
          />
        </Suspense>
      </main>
    );
  }

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-up">
      <header className="border-b-2 border-[var(--editorial-ink)]/85 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
            Panel autónomo de colaborador
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight flex items-center gap-2 text-[var(--editorial-ink)]">
            <span>{collaboratorProfile?.name || userAccount?.displayName}</span>
            {isVerifiedCollab && <VerifiedBadge size="md" />}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <EditorialButton variant="secondary" size="md" onClick={() => navigate(`/colaborador/${firebaseUser.uid}`)}>
            Ver perfil público
          </EditorialButton>
          <EditorialButton size="md" onClick={() => setEditingPost(null)}>
            <Plus className="w-4 h-4" />
            <span>Nueva publicación</span>
          </EditorialButton>
        </div>
      </header>

      {/* Alerta de inactividad si aplica */}
      {collaboratorProfile &&
        (() => {
          const inactivity = computeInactivityState(collaboratorProfile, siteConfig);
          const showWarn =
            collaboratorProfile.inactivityStatus === 'notice_30d' ||
            collaboratorProfile.inactivityStatus === 'warning_7d' ||
            inactivity.stage === 'notice_30d' ||
            inactivity.stage === 'warning_7d' ||
            inactivity.stage === 'due_for_deletion';
          if (!showWarn || collaboratorProfile.protectedAccount) return null;
          return (
            <div className="rounded-2xl border border-amber-500/45 bg-amber-500/10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-display text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Aviso de permanencia por actividad
                </p>
                <p className="text-sm text-[var(--editorial-ink)]">
                  Tu cuenta registra {inactivity.daysInactive} días sin actividad nueva (límite: {inactivity.deletionDays} días). Confirma que sigues activo para reiniciar el contador.
                </p>
              </div>
              <EditorialButton
                size="sm"
                disabled={keepingActive}
                onClick={async () => {
                  setKeepingActive(true);
                  setPanelError('');
                  try {
                    await keepAccountActive();
                    setPanelNotice('Tu actividad fue confirmada y el contador de inactividad se reinició.');
                  } catch {
                    setPanelError('No se pudo actualizar tu registro de actividad.');
                  } finally {
                    setKeepingActive(false);
                  }
                }}
              >
                {keepingActive ? 'Confirmando...' : 'Mantener mi cuenta activa'}
              </EditorialButton>
            </div>
          );
        })()}

      {panelNotice && <EditorialNotice tone="success">{panelNotice}</EditorialNotice>}

      {/* Resumen KPI */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Resumen editorial">
        <EditorialStatCard label="Publicadas" value={publishedCount} accent icon={<CheckCircle2 className="w-4 h-4" />} />
        <EditorialStatCard label="En revisión" value={reviewCount} icon={<Clock className="w-4 h-4" />} />
        <EditorialStatCard label="Borradores" value={draftCount} icon={<FileEdit className="w-4 h-4" />} />
        <EditorialStatCard
          label="Lecturas totales"
          value={totalViews.toLocaleString('es-CO')}
          hint={`Promedio ${avgReadSec} s por visita`}
          icon={<BarChart3 className="w-4 h-4" />}
        />
      </section>

      {/* Pestañas */}
      <nav aria-label="Secciones del panel" className="flex flex-wrap gap-2 border-b border-[var(--editorial-border)] pb-3">
        {(
          [
            ['posts', `Publicaciones (${myPosts.length})`, Edit3],
            ['comments', `Comentarios (${ownComments.length})`, MessageSquare],
            ['chat', 'Chat interno', MessageCircle],
            ['calendar', 'Calendario', Calendar],
            [
              'notifications',
              unreadNotifsCount > 0 ? `Avisos (${unreadNotifsCount})` : 'Avisos',
              Bell,
            ],
            ['stats', 'Estadísticas', BarChart3],
            ['profile', 'Mi perfil y privacidad', User],
            ['permissions', 'Solicitar permisos', KeyRound],
            ['help', 'Guía editorial', HelpCircle],
          ] as const
        ).map(([key, label, Icon]) => (
          <FilterChip key={key} active={tab === key} onClick={() => setTab(key)}>
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{label}</span>
          </FilterChip>
        ))}
      </nav>

      {panelError && <EditorialNotice tone="error">{panelError}</EditorialNotice>}

      {tab === 'posts' && (
        <CollabPostsTab
          myPosts={myPosts}
          authorUid={firebaseUser.uid}
          onEditPost={(p) => setEditingPost(p)}
          onNavigate={navigate}
          onError={setPanelError}
        />
      )}

      {tab === 'comments' && (
        <div className="space-y-3">
          {ownComments.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="w-6 h-6" />}
              title="Sin comentarios recibidos"
              description="Cuando los lectores comenten tus publicaciones aparecerán aquí para moderación y respuesta."
            />
          ) : (
            ownComments.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[var(--editorial-muted)]">
                      En <strong className="text-[var(--editorial-ink)]">{c.postTitle}</strong> · {c.authorName} · Estado: {c.status}
                    </p>
                    <p className="text-sm mt-1 text-[var(--editorial-ink)]">{c.text}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-display font-bold uppercase shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTargetId(replyTargetId === c.id ? null : c.id);
                        setReplyText('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--editorial-border)] cursor-pointer hover:border-[var(--editorial-primary)]"
                    >
                      <Reply className="w-3 h-3" /> Responder
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setPanelError('');
                        try {
                          await updateDoc(doc(db, 'comments', c.id), {
                            status: 'approved',
                            updatedAt: serverTimestamp(),
                          });
                        } catch {
                          setPanelError('No se pudo aprobar el comentario.');
                        }
                      }}
                      className="px-2.5 py-1 rounded-full border border-emerald-600/50 text-emerald-700 dark:text-emerald-400 cursor-pointer"
                    >
                      Aprobar
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setPanelError('');
                        try {
                          await updateDoc(doc(db, 'comments', c.id), {
                            status: 'hidden',
                            updatedAt: serverTimestamp(),
                          });
                        } catch {
                          setPanelError('No se pudo ocultar el comentario.');
                        }
                      }}
                      className="px-2.5 py-1 rounded-full border border-[var(--editorial-border)] cursor-pointer"
                    >
                      Ocultar
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setPanelError('');
                        try {
                          await deleteDoc(doc(db, 'comments', c.id));
                        } catch {
                          setPanelError('No se pudo eliminar el comentario.');
                        }
                      }}
                      className="px-2.5 py-1 text-red-600 cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
                {replyTargetId === c.id && (
                  <div className="flex gap-2 pt-2 border-t border-[var(--editorial-border)]">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Escribe una respuesta pública..."
                      className={editorialInputClass}
                    />
                    <EditorialButton size="sm" onClick={() => handleReplyToComment(c)}>
                      Enviar
                    </EditorialButton>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'chat' && (
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-[var(--editorial-muted)]">
              Cargando sala de redacción...
            </div>
          }
        >
          <ChatWorkspace />
        </Suspense>
      )}

      {tab === 'calendar' && (
        <CollabCalendarTab myPosts={myPosts} onEditPost={(p) => setEditingPost(p)} />
      )}

      {tab === 'notifications' && (
        <CollabNotificationsTab
          notifications={notifications}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onNavigate={navigate}
        />
      )}

      {tab === 'profile' && (
        <CollabProfileTab
          uid={firebaseUser.uid}
          userAccount={userAccount}
          collaboratorProfile={collaboratorProfile}
          refreshUserDocs={refreshUserDocs}
        />
      )}

      {tab === 'stats' && (
        <CollabStatsTab myPosts={myPosts} ownAnalytics={ownAnalytics} totalViews={totalViews} />
      )}

      {tab === 'permissions' && (
        <CollabPermissionsTab
          uid={firebaseUser.uid}
          reporterName={collaboratorProfile?.name || userAccount?.displayName || 'Colaborador'}
          reporterEmail={firebaseUser.email || userAccount?.email || 'colaborador@revista.local'}
        />
      )}

      {tab === 'help' && <CollabHelpTab />}
    </main>
  );
};
