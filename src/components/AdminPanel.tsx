import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  FolderTree,
  History,
  KeyRound,
  LayoutGrid,
  Mail,
  MessageCircle,
  MessageSquare,
  Mic,
  Newspaper,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Type,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { logAdminActivity } from '../lib/activityLog';
import { openOrCreateDmRoom } from '../lib/chatService';
import { db } from '../lib/firebase';
import { FIRESTORE_NAMED_DATABASE_ID } from '../lib/postValidation';
import { buildCleanSiteConfigPayload } from '../lib/seedData';
import { sanitizeExternalUrl, toDate } from '../lib/utils';
import {
  AdminActivityLog,
  AdminIdentityId,
  AdminPrivateIdentity,
  AnalyticsEvent,
  BlockedCommenter,
  CollaboratorPublic,
  CommentItem,
  DeletedCollaboratorTrash,
  EditorialTip,
  InviteSecret,
  NewsletterSubscriber,
  Post,
  ReportRectification,
  SiteConfig,
  TerritoryVoice,
  WeeklyEdition,
} from '../types/editorial';
import { ActivityLogTab } from './admin/ActivityLogTab';
import { AdminProfilesTab } from './admin/AdminProfilesTab';
import { CollaboratorsAdminTab } from './admin/CollaboratorsAdminTab';
import { CommentsAdminTab } from './admin/CommentsAdminTab';
import { FrontpageAdminTab } from './admin/FrontpageAdminTab';
import { InactivityLifecyclePanel } from './admin/InactivityLifecyclePanel';
import { InboxAdminTab } from './admin/InboxAdminTab';
import { InviteTab } from './admin/InviteTab';
import { PostsAdminTab } from './admin/PostsAdminTab';
import { SettingsTab } from './admin/SettingsTab';
import { StatsTab } from './admin/StatsTab';
import { TaxonomyTab } from './admin/TaxonomyTab';
import { TerritoryVoicesAdminTab } from './admin/TerritoryVoicesAdminTab';
import { TextsAndModulesEditor } from './admin/TextsAndModulesEditor';
import { ThemesTab } from './admin/ThemesTab';
import { WeeklyEditionsAdminTab } from './admin/WeeklyEditionsAdminTab';
import {
  EDITORIAL_EASE,
  EditorialTabTransition,
  useEditorialMotionDisabled,
} from './ui/EditorialMotion';
import {
  EDITORIAL_CONTAINER_CLASS,
  EditorialButton,
  EditorialNotice,
  EditorialStatCard,
  editorialInputClass,
} from './ui/EditorialPrimitives';
import { VerifiedBadge } from './VerifiedBadge';

const BlockEditor = lazy(() => import('./BlockEditor').then((m) => ({ default: m.BlockEditor })));
const GoogleCalendarPanel = lazy(() =>
  import('./GoogleCalendarPanel').then((m) => ({ default: m.GoogleCalendarPanel }))
);
const ChatWorkspace = lazy(() =>
  import('./chat/ChatWorkspace').then((m) => ({ default: m.ChatWorkspace }))
);

type AdminTab =
  | 'posts'
  | 'frontpage'
  | 'editions'
  | 'texts'
  | 'admin_profiles'
  | 'invite'
  | 'collaborators'
  | 'voices'
  | 'chat'
  | 'taxonomy'
  | 'comments'
  | 'agenda'
  | 'stats'
  | 'inbox'
  | 'activity'
  | 'themes'
  | 'settings';

export const AdminPanel: React.FC = () => {
  const {
    firebaseUser,
    isAdmin,
    authReady,
    adminDiagnostics,
    refreshUserDocs,
    sendCurrentUserVerificationEmail,
    logout,
  } = useAuth();
  const {
    siteConfig,
    allPostsForAdmin,
    categories,
    seriesList,
    adminIdentities,
    navigate,
    setAuthModalOpen,
    setCommandPaletteOpen,
  } = useSite();

  const motionDisabled = useEditorialMotionDisabled();
  const [tab, setTab] = useState<AdminTab>('posts');
  const [postsPresetFilter, setPostsPresetFilter] = useState<'all' | 'published' | 'in_review'>('all');
  const [commentsPresetFilter, setCommentsPresetFilter] = useState<'all' | 'pending'>('all');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [editingPost, setEditingPost] = useState<Post | null | undefined>(undefined);
  const [dmTargetRoomId, setDmTargetRoomId] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState('');
  const [diagActionMsg, setDiagActionMsg] = useState('');
  const [diagCopied, setDiagCopied] = useState(false);

  // Admin-only collections state
  const [inviteSecret, setInviteSecret] = useState<InviteSecret | null>(null);
  const [allCollaborators, setAllCollaborators] = useState<CollaboratorPublic[]>([]);
  const [allComments, setAllComments] = useState<CommentItem[]>([]);
  const [blockedList, setBlockedList] = useState<BlockedCommenter[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [tickets, setTickets] = useState<ReportRectification[]>([]);
  const [tips, setTips] = useState<EditorialTip[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsEvent[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([]);
  const [trashList, setTrashList] = useState<DeletedCollaboratorTrash[]>([]);
  const [territoryVoices, setTerritoryVoices] = useState<TerritoryVoice[]>([]);
  const [weeklyEditionsAdmin, setWeeklyEditionsAdmin] = useState<WeeklyEdition[]>([]);
  const [adminPrivateMap, setAdminPrivateMap] = useState<
    Partial<Record<AdminIdentityId, AdminPrivateIdentity>>
  >({});

  // Local editable site config
  const [cfgDraft, setCfgDraft] = useState<SiteConfig>(siteConfig);

  useEffect(() => {
    setCfgDraft(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;

    const u0 = onSnapshot(
      collection(db, 'admin_private'),
      (snap) => {
        const next: Partial<Record<AdminIdentityId, AdminPrivateIdentity>> = {};
        snap.docs.forEach((d) => {
          const idKey = d.id as AdminIdentityId;
          if (idKey === 'owner' || idKey === 'magazine') {
            next[idKey] = d.data() as AdminPrivateIdentity;
          }
        });
        setAdminPrivateMap(next);
      },
      (err) => console.warn('admin_private listener:', err)
    );

    const u1 = onSnapshot(
      doc(db, 'site_secrets', 'invite'),
      (snap) => {
        setInviteSecret(snap.exists() ? (snap.data() as InviteSecret) : null);
      },
      (err) => console.warn('invite listener:', err)
    );
    const u2 = onSnapshot(
      collection(db, 'collaborators_public'),
      (snap) => {
        setAllCollaborators(snap.docs.map((d) => d.data() as CollaboratorPublic));
      },
      (err) => console.warn('collaborators_public listener:', err)
    );
    const u3 = onSnapshot(
      collection(db, 'comments'),
      (snap) => {
        setAllComments(
          snap.docs
            .map((d) => d.data() as CommentItem)
            .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime())
        );
      },
      (err) => console.warn('comments listener:', err)
    );
    const u4 = onSnapshot(
      collection(db, 'blocked_commenters'),
      (snap) => {
        setBlockedList(snap.docs.map((d) => d.data() as BlockedCommenter));
      },
      (err) => console.warn('blocked_commenters listener:', err)
    );
    const u5 = onSnapshot(
      collection(db, 'newsletter_subscribers'),
      (snap) => {
        setSubscribers(snap.docs.map((d) => d.data() as NewsletterSubscriber));
      },
      (err) => console.warn('newsletter_subscribers listener:', err)
    );
    const u6 = onSnapshot(
      collection(db, 'reports_and_rectifications'),
      (snap) => {
        setTickets(
          snap.docs
            .map((d) => d.data() as ReportRectification)
            .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime())
        );
      },
      (err) => console.warn('reports_and_rectifications listener:', err)
    );
    const u7 = onSnapshot(
      collection(db, 'analytics_events'),
      (snap) => {
        setAnalytics(snap.docs.map((d) => d.data() as AnalyticsEvent));
      },
      (err) => console.warn('analytics_events listener:', err)
    );
    const u8 = onSnapshot(
      collection(db, 'admin_activity_logs'),
      (snap) => {
        setActivityLogs(
          snap.docs
            .map((d) => d.data() as AdminActivityLog)
            .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime())
        );
      },
      (err) => console.warn('admin_activity_logs listener:', err)
    );
    const u9 = onSnapshot(
      collection(db, 'deleted_collaborators_trash'),
      (snap) => {
        setTrashList(snap.docs.map((d) => d.data() as DeletedCollaboratorTrash));
      },
      (err) => console.warn('deleted_collaborators_trash listener:', err)
    );
    const u10 = onSnapshot(
      collection(db, 'editorial_tips'),
      (snap) => {
        setTips(
          snap.docs
            .map((d) => d.data() as EditorialTip)
            .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime())
        );
      },
      (err) => console.warn('editorial_tips listener:', err)
    );
    const u11 = onSnapshot(
      collection(db, 'territory_voices'),
      (snap) => {
        setTerritoryVoices(
          snap.docs
            .map((d) => d.data() as TerritoryVoice)
            .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime())
        );
      },
      (err) => console.warn('territory_voices admin listener:', err)
    );
    const u12 = onSnapshot(
      collection(db, 'weekly_editions'),
      (snap) => {
        setWeeklyEditionsAdmin(
          snap.docs
            .map((d) => d.data() as WeeklyEdition)
            .sort((a, b) => (b.editionNumber || 0) - (a.editionNumber || 0))
        );
      },
      (err) => console.warn('weekly_editions admin listener:', err)
    );

    return () => {
      u0();
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
      u8();
      u9();
      u10();
      u11();
      u12();
    };
  }, [authReady, isAdmin]);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const pendingCommentsCount = allComments.filter((c) => c.status === 'pending').length;
  const pendingVoicesCount = territoryVoices.filter((v) => v.status === 'pending').length;
  const pendingTicketsCount = tickets.filter((t) => t.status === 'pending').length;
  const newTipsCount = tips.filter((t) => t.status === 'new').length;
  const inboxAlertCount = pendingTicketsCount + newTipsCount;
  const publishedPostsCount = allPostsForAdmin.filter((p) => p.status === 'published').length;
  const reviewQueueCount = allPostsForAdmin.filter((p) => p.status === 'in_review').length;

  const navGroups = useMemo<
    Array<{
      title: string;
      items: Array<{
        id: AdminTab;
        label: string;
        badge?: number;
        alert?: boolean;
        icon: React.ComponentType<{ className?: string }>;
      }>;
    }>
  >(
    () => [
      {
        title: 'Editorial',
        items: [
          {
            id: 'posts' as AdminTab,
            label: 'Publicaciones',
            badge: allPostsForAdmin.length,
            icon: FileText,
          },
          { id: 'frontpage' as AdminTab, label: 'Portada y vitrina', icon: LayoutGrid },
          {
            id: 'editions' as AdminTab,
            label: 'Portada de la semana',
            badge: weeklyEditionsAdmin.length > 0 ? weeklyEditionsAdmin.length : undefined,
            icon: Newspaper,
          },
          { id: 'texts' as AdminTab, label: 'Textos y módulos', icon: Type },
          { id: 'taxonomy' as AdminTab, label: 'Categorías y expedientes', icon: FolderTree },
        ],
      },
      {
        title: 'Comunidad',
        items: [
          {
            id: 'voices' as AdminTab,
            label: 'Voces del territorio',
            badge: pendingVoicesCount > 0 ? pendingVoicesCount : territoryVoices.length || undefined,
            alert: pendingVoicesCount > 0,
            icon: Mic,
          },
          {
            id: 'collaborators' as AdminTab,
            label: 'Colaboradores',
            badge: allCollaborators.length,
            icon: Users,
          },
          { id: 'chat' as AdminTab, label: 'Chat de redacción', icon: MessageCircle },
          { id: 'invite' as AdminTab, label: 'Código de invitación', icon: KeyRound },
          {
            id: 'comments' as AdminTab,
            label: 'Comentarios',
            badge: pendingCommentsCount > 0 ? pendingCommentsCount : undefined,
            alert: pendingCommentsCount > 0,
            icon: MessageSquare,
          },
          {
            id: 'inbox' as AdminTab,
            label: 'Boletín y denuncias',
            badge: inboxAlertCount > 0 ? inboxAlertCount : undefined,
            alert: inboxAlertCount > 0,
            icon: Mail,
          },
        ],
      },
      {
        title: 'Identidad y arte',
        items: [
          { id: 'admin_profiles' as AdminTab, label: 'Perfiles del admin', icon: UserCheck },
          { id: 'themes' as AdminTab, label: 'Temas y decoración', icon: Palette },
          { id: 'agenda' as AdminTab, label: 'Agenda editorial', icon: Calendar },
        ],
      },
      {
        title: 'Sistema',
        items: [
          { id: 'stats' as AdminTab, label: 'Estadísticas', icon: BarChart3 },
          {
            id: 'activity' as AdminTab,
            label: 'Bitácora',
            badge: activityLogs.length,
            icon: History,
          },
          { id: 'settings' as AdminTab, label: 'Configuración', icon: Settings },
        ],
      },
    ],
    [
      allPostsForAdmin.length,
      weeklyEditionsAdmin.length,
      pendingVoicesCount,
      territoryVoices.length,
      allCollaborators.length,
      pendingCommentsCount,
      inboxAlertCount,
      activityLogs.length,
    ]
  );

  const activeTabLabel = useMemo(() => {
    for (const g of navGroups) {
      const found = g.items.find((i) => i.id === tab);
      if (found) return found.label;
    }
    return 'Publicaciones';
  }, [navGroups, tab]);

  const filteredNavGroups = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return navGroups;
    return navGroups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) || g.title.toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [navGroups, sidebarSearch]);

  if (!firebaseUser || !isAdmin) {
    const diagnosticPayload = JSON.stringify(
      {
        databaseId: FIRESTORE_NAMED_DATABASE_ID,
        uid: adminDiagnostics.uid,
        email: adminDiagnostics.email,
        emailMatchesOwner: adminDiagnostics.emailMatchesOwner,
        emailVerified: adminDiagnostics.emailVerified,
        hasAdminDoc: adminDiagnostics.hasAdminDoc,
        userRole: adminDiagnostics.userRole,
        userStatus: adminDiagnostics.userStatus,
        bootstrapClaimed: adminDiagnostics.bootstrapClaimed,
        bootstrapAdminUid: adminDiagnostics.bootstrapAdminUid,
        bootstrapError: adminDiagnostics.bootstrapError,
        reason: adminDiagnostics.reason,
      },
      null,
      2
    );

    const handleCopyDiag = async () => {
      try {
        await navigator.clipboard.writeText(diagnosticPayload);
        setDiagCopied(true);
        setTimeout(() => setDiagCopied(false), 2500);
      } catch {
        setDiagActionMsg('No se pudo copiar al portapapeles automáticamente.');
      }
    };

    const handleResyncAdmin = async () => {
      setDiagActionMsg('Sincronizando permisos y perfil de administrador...');
      await refreshUserDocs();
      setDiagActionMsg('Sincronización completada. Si el problema persiste, verifica las reglas en Firebase.');
    };

    const handleSendVerification = async () => {
      try {
        await sendCurrentUserVerificationEmail();
        setDiagActionMsg(
          'Correo de verificación enviado. Revisa tu bandeja de entrada y vuelve a sincronizar.'
        );
      } catch (err) {
        setDiagActionMsg(err instanceof Error ? err.message : 'No se pudo enviar el correo de verificación.');
      }
    };

    return (
      <main className={`${EDITORIAL_CONTAINER_CLASS} py-14 sm:py-20`}>
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center space-y-3">
            <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
              Sala de control editorial
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight headline-balance">
              Acceso exclusivo de administración
            </h1>
            <p className="text-[var(--editorial-muted)] text-sm max-w-md mx-auto">
              {firebaseUser
                ? adminDiagnostics.reason
                : 'Inicia sesión con la cuenta de administrador para gestionar la revista.'}
            </p>
          </div>

          {!firebaseUser ? (
            <div className="text-center">
              <EditorialButton size="lg" onClick={() => setAuthModalOpen(true)}>
                Iniciar sesión
              </EditorialButton>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4 text-left">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--editorial-border)] pb-3">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-primary)]">
                Diagnóstico de permisos de administrador
              </span>
              <span className="text-xs font-mono text-[var(--editorial-muted)]">
                DB: {FIRESTORE_NAMED_DATABASE_ID}
              </span>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
              <div>
                <dt className="text-[var(--editorial-muted)] uppercase font-display">Correo actual</dt>
                <dd className="font-mono break-all">{adminDiagnostics.email || 'Sin correo'}</dd>
              </div>
              <div>
                <dt className="text-[var(--editorial-muted)] uppercase font-display">UID</dt>
                <dd className="font-mono break-all">{adminDiagnostics.uid}</dd>
              </div>
              <div>
                <dt className="text-[var(--editorial-muted)] uppercase font-display">Correo verificado</dt>
                <dd>{adminDiagnostics.emailVerified ? 'Sí' : 'No'}</dd>
              </div>
              <div>
                <dt className="text-[var(--editorial-muted)] uppercase font-display">Rol / Estado en users</dt>
                <dd>{`${adminDiagnostics.userRole || 'sin doc'} / ${adminDiagnostics.userStatus || 'sin estado'}`}</dd>
              </div>
              <div>
                <dt className="text-[var(--editorial-muted)] uppercase font-display">Documento /admins</dt>
                <dd>{adminDiagnostics.hasAdminDoc ? 'Presente' : 'Ausente'}</dd>
              </div>
              <div>
                <dt className="text-[var(--editorial-muted)] uppercase font-display">Bootstrap reclamado</dt>
                <dd>
                  {adminDiagnostics.bootstrapClaimed
                    ? `Sí (${adminDiagnostics.bootstrapAdminUid || 'uid'})`
                    : 'No reclamado'}
                </dd>
              </div>
            </dl>

            {adminDiagnostics.bootstrapError && (
              <EditorialNotice tone="error">
                <strong>Error de bootstrap:</strong> {adminDiagnostics.bootstrapError}
              </EditorialNotice>
            )}

            {diagActionMsg && <EditorialNotice tone="info">{diagActionMsg}</EditorialNotice>}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <EditorialButton onClick={handleResyncAdmin}>
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reintentar sincronización</span>
              </EditorialButton>

              {!firebaseUser.emailVerified && (
                <EditorialButton variant="secondary" onClick={handleSendVerification}>
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Enviar verificación</span>
                </EditorialButton>
              )}

              <EditorialButton variant="secondary" onClick={handleCopyDiag}>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{diagCopied ? 'Diagnóstico copiado' : 'Copiar diagnóstico'}</span>
              </EditorialButton>

              <EditorialButton variant="ghost" onClick={() => logout()}>
                <span>Cerrar sesión</span>
              </EditorialButton>
            </div>
          </div>
        )}
        </div>
      </main>
    );
  }

  const adminActorName = firebaseUser.displayName || 'Administrador';

  const cleanSocialLinks = (raw: SiteConfig['socialLinks'] | undefined): SiteConfig['socialLinks'] => {
    const out: SiteConfig['socialLinks'] = {};
    const fields: Array<keyof SiteConfig['socialLinks']> = [
      'instagram',
      'twitter',
      'facebook',
      'youtube',
      'telegram',
    ];
    for (const key of fields) {
      const sanitized = sanitizeExternalUrl(raw?.[key] || '');
      if (sanitized) {
        out[key] = sanitized;
      }
    }
    return out;
  };

  const saveSiteConfig = async (next: SiteConfig, msg = 'Configuración guardada.', logAction?: string) => {
    const cleanSiteName = (next.siteName || '').trim().slice(0, 100);
    if (cleanSiteName.length < 2) {
      notify('El nombre de la revista debe tener al menos 2 caracteres.');
      return;
    }
    try {
      const { setDoc } = await import('firebase/firestore');
      await setDoc(
        doc(db, 'site_config', 'main'),
        buildCleanSiteConfigPayload({
          ...next,
          siteName: cleanSiteName,
          socialLinks: cleanSocialLinks(next.socialLinks),
        })
      );
      if (logAction) {
        await logAdminActivity(firebaseUser.uid, adminActorName, logAction, msg);
      }
      notify(msg);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo guardar la configuración.');
    }
  };

  if (editingPost !== undefined) {
    return (
      <main className={`${EDITORIAL_CONTAINER_CLASS} py-8 sm:py-10`}>
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-[var(--editorial-muted)]">
              Cargando editor editorial...
            </div>
          }
        >
          <BlockEditor
            initialPost={editingPost}
            onSaved={() => {
              logAdminActivity(
                firebaseUser.uid,
                adminActorName,
                editingPost ? 'Publicación editada' : 'Publicación creada',
                editingPost
                  ? `Editada la nota "${editingPost.title}".`
                  : 'Nueva publicación guardada desde el editor.'
              );
              setEditingPost(undefined);
              notify('Publicación guardada correctamente.');
            }}
            onCancel={() => setEditingPost(undefined)}
          />
        </Suspense>
      </main>
    );
  }

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-6 sm:py-8 space-y-6`}>
      {/* Cabecera de estudio editorial */}
      <section className="relative overflow-hidden rounded-md editorial-double-rule border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] p-5 sm:p-7">
        <div className="tricolor-hairline absolute top-0 left-0 right-0" aria-hidden="true" />
        <div className="tolima-weave-bg absolute inset-0 opacity-20 pointer-events-none" aria-hidden="true" />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
              <span>Sala de dirección</span>
              <span aria-hidden="true" className="text-[var(--editorial-muted)]">/</span>
              <span className="text-[var(--editorial-ink)]">{activeTabLabel}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight flex flex-wrap items-center gap-2 text-[var(--editorial-ink)]">
              <span>{siteConfig.siteName}</span>
              <VerifiedBadge size="md" />
            </h1>
            <p className="text-xs sm:text-sm text-[var(--editorial-muted)] max-w-2xl">
              Control integral de edición, moderación comunitaria, identidad visual y archivo del medio.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {reviewQueueCount > 0 && (
              <EditorialButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setPostsPresetFilter('in_review');
                  setTab('posts');
                }}
              >
                <Clock className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                <span>Cola de revisión ({reviewQueueCount})</span>
              </EditorialButton>
            )}
            <EditorialButton
              variant="secondary"
              size="sm"
              onClick={() => setCommandPaletteOpen(true)}
            >
              <Search className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
              <span>Explorar ⌘K</span>
            </EditorialButton>
            <EditorialButton variant="secondary" size="sm" onClick={() => navigate('/')}>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ver portada pública</span>
            </EditorialButton>
            <EditorialButton onClick={() => setEditingPost(null)}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nueva publicación</span>
            </EditorialButton>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <EditorialStatCard
          label="Notas publicadas"
          value={publishedPostsCount}
          hint={`${allPostsForAdmin.length} en total · clic para filtrar`}
          icon={<FileText className="w-4 h-4" aria-hidden="true" />}
          accent
          active={tab === 'posts' && postsPresetFilter === 'published'}
          onClick={() => {
            setPostsPresetFilter('published');
            setTab('posts');
          }}
        />
        <EditorialStatCard
          label="Cola de revisión"
          value={reviewQueueCount}
          hint="Por aprobar · clic para revisar"
          icon={<Clock className="w-4 h-4" aria-hidden="true" />}
          active={tab === 'posts' && postsPresetFilter === 'in_review'}
          onClick={() => {
            setPostsPresetFilter('in_review');
            setTab('posts');
          }}
        />
        <EditorialStatCard
          label="Comentarios pend."
          value={pendingCommentsCount}
          hint={`${allComments.length} en moderación`}
          icon={<MessageSquare className="w-4 h-4" aria-hidden="true" />}
          active={tab === 'comments' && commentsPresetFilter === 'pending'}
          onClick={() => {
            setCommentsPresetFilter('pending');
            setTab('comments');
          }}
        />
        <EditorialStatCard
          label="Denuncias / Pistas"
          value={inboxAlertCount}
          hint={`${subscribers.length} suscriptores al boletín`}
          icon={<AlertTriangle className="w-4 h-4" aria-hidden="true" />}
          active={tab === 'inbox'}
          onClick={() => setTab('inbox')}
        />
      </div>

      {feedback && <EditorialNotice tone="success">{feedback}</EditorialNotice>}

      <div className="lg:hidden space-y-2">
        <label
          htmlFor="admin-mobile-nav"
          className="block font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]"
        >
          Sección administrativa
        </label>
        <select
          id="admin-mobile-nav"
          value={tab}
          onChange={(e) => setTab(e.target.value as AdminTab)}
          className={editorialInputClass}
        >
          {navGroups.map((group) => (
            <optgroup key={group.title} label={group.title}>
              {group.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                  {item.badge !== undefined ? ` (${item.badge})` : ''}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="flex flex-col lg:flex-row items-start gap-6 xl:gap-8">
        <aside
          aria-label="Navegación administrativa"
          className="hidden lg:block w-68 shrink-0 sticky top-24 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-4 shadow-xs"
        >
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[var(--editorial-muted)] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Filtrar sección..."
              aria-label="Filtrar herramientas de administración"
              className="w-full pl-8 pr-7 py-2 rounded-xl bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs text-[var(--editorial-ink)] placeholder:text-[var(--editorial-muted)]/75 focus:outline-none focus:border-[var(--editorial-primary)] transition-colors"
            />
            {sidebarSearch && (
              <button
                type="button"
                aria-label="Limpiar filtro"
                onClick={() => setSidebarSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {filteredNavGroups.length === 0 ? (
            <p className="text-xs text-[var(--editorial-muted)] px-2 py-3 text-center">
              Sin secciones coincidentes.
            </p>
          ) : (
            filteredNavGroups.map((group) => (
              <div key={group.title} className="space-y-1.5">
                <p className="px-2.5 font-display text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                  {group.title}
                </p>
                <nav className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.id === 'posts') setPostsPresetFilter('all');
                          if (item.id === 'comments') setCommentsPresetFilter('all');
                          setTab(item.id);
                        }}
                        className={`relative w-full flex items-center justify-between gap-2 px-3 min-h-[40px] rounded-xl text-left text-xs font-display font-bold uppercase tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--editorial-primary)] ${
                          active
                            ? 'text-white'
                            : 'text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)]'
                        }`}
                      >
                        {active &&
                          (motionDisabled ? (
                            <span
                              aria-hidden="true"
                              className="absolute inset-0 rounded-xl bg-[var(--editorial-primary)] shadow-xs"
                            />
                          ) : (
                            <motion.span
                              layoutId="admin-nav-active"
                              aria-hidden="true"
                              transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                              className="absolute inset-0 rounded-xl bg-[var(--editorial-primary)] shadow-xs"
                            />
                          ))}
                        <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            className={`relative z-10 font-tabular text-[10px] px-2 py-0.5 rounded-full shrink-0 ${
                              active
                                ? 'bg-white/20 text-white'
                                : item.alert
                                ? 'bg-[var(--editorial-primary)]/15 text-[var(--editorial-primary)]'
                                : 'bg-[var(--editorial-surface-subtle)] text-[var(--editorial-muted)]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            ))
          )}
        </aside>

        <div className="flex-1 min-w-0 w-full">
          <EditorialTabTransition tabKey={tab} className="space-y-6">
          {tab === 'posts' && (
            <PostsAdminTab
              allPostsForAdmin={allPostsForAdmin}
              categories={categories}
              adminUid={firebaseUser.uid}
              adminActorName={adminActorName}
              initialStatusFilter={postsPresetFilter}
              onEditPost={(p) => setEditingPost(p)}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}

          {tab === 'frontpage' && (
            <FrontpageAdminTab
              cfgDraft={cfgDraft}
              setCfgDraft={setCfgDraft}
              allPostsForAdmin={allPostsForAdmin}
              onSaveConfig={saveSiteConfig}
            />
          )}

          {tab === 'texts' && (
            <TextsAndModulesEditor
              cfgDraft={cfgDraft}
              setCfgDraft={setCfgDraft}
              onSave={(next, msg, logAction) => saveSiteConfig(next, msg, logAction)}
            />
          )}

          {tab === 'invite' && (
            <InviteTab
              inviteSecret={inviteSecret}
              cfgDraft={cfgDraft}
              setCfgDraft={setCfgDraft}
              adminUid={firebaseUser.uid}
              adminActorName={adminActorName}
              onSaveConfig={saveSiteConfig}
              onNotify={notify}
            />
          )}

          {tab === 'collaborators' && (
            <CollaboratorsAdminTab
              allCollaborators={allCollaborators}
              allPostsForAdmin={allPostsForAdmin}
              adminUid={firebaseUser.uid}
              adminActorName={adminActorName}
              onNavigate={navigate}
              onNotify={notify}
              onOpenDm={async (collab) => {
                try {
                  const roomId = await openOrCreateDmRoom({
                    myUid: firebaseUser.uid,
                    myName: adminIdentities.owner.name || adminActorName,
                    myAvatar: adminIdentities.owner.avatarUrl,
                    peerUid: collab.uid,
                    peerName: collab.name,
                    peerAvatar: collab.showAvatar ? collab.avatarUrl : undefined,
                  });
                  setDmTargetRoomId(roomId);
                  setTab('chat');
                } catch {
                  notify('No se pudo abrir la conversación privada.');
                }
              }}
              extraLifecycleNode={
                <InactivityLifecyclePanel
                  collaborators={allCollaborators}
                  trashList={trashList}
                  siteConfig={siteConfig}
                  adminUid={firebaseUser.uid}
                  adminActorName={adminActorName}
                  onNotify={notify}
                />
              }
            />
          )}

          {tab === 'chat' && (
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[var(--editorial-muted)]">
                  Cargando chat de redacción...
                </div>
              }
            >
              <ChatWorkspace initialRoomId={dmTargetRoomId} />
            </Suspense>
          )}

          {tab === 'editions' && (
            <WeeklyEditionsAdminTab
              editions={weeklyEditionsAdmin}
              allPostsForAdmin={allPostsForAdmin}
              siteConfig={siteConfig}
              adminUid={firebaseUser.uid}
              adminActorName={adminActorName}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}

          {tab === 'voices' && (
            <TerritoryVoicesAdminTab
              voices={territoryVoices}
              adminUid={firebaseUser.uid}
              adminActorName={adminActorName}
              onNotify={notify}
            />
          )}

          {tab === 'taxonomy' && (
            <TaxonomyTab
              categories={categories}
              seriesList={seriesList}
              adminUid={firebaseUser.uid}
              adminActorName={adminActorName}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}

          {tab === 'comments' && (
            <CommentsAdminTab
              allComments={allComments}
              blockedList={blockedList}
              cfgDraft={cfgDraft}
              setCfgDraft={setCfgDraft}
              adminUid={firebaseUser.uid}
              adminActorName={adminActorName}
              initialFilter={commentsPresetFilter}
              onSaveConfig={saveSiteConfig}
              onNotify={notify}
              onAiModerateComment={async (comment) => {
                const token = await firebaseUser.getIdToken();
                const res = await fetch('/api/ai/moderate-comment', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({
                    authorName: comment.authorName,
                    postTitle: comment.postTitle,
                    text: comment.text,
                  }),
                });
                if (res.status === 503) return null;
                const data = (await res.json().catch(() => ({}))) as {
                  error?: string;
                  label?: string;
                  reason?: string;
                  suggestedAction?: 'approved' | 'hidden' | 'spam';
                };
                if (!res.ok) {
                  return {
                    label: 'Error',
                    reason: data.error || 'No se pudo consultar el asistente de moderación.',
                  };
                }
                return {
                  label: data.label || 'Revisión sugerida',
                  reason: data.reason || 'Sin observaciones adicionales.',
                  suggestedAction: data.suggestedAction,
                };
              }}
            />
          )}

          {tab === 'admin_profiles' && (
            <AdminProfilesTab
              adminIdentities={adminIdentities}
              adminPrivateMap={adminPrivateMap}
              adminUid={firebaseUser.uid}
              adminActorName={adminActorName}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}

          {tab === 'agenda' && (
            <div className="space-y-4">
              <Suspense
                fallback={
                  <div className="py-12 text-center text-sm text-[var(--editorial-muted)]">
                    Cargando agenda editorial...
                  </div>
                }
              >
                <GoogleCalendarPanel />
              </Suspense>
            </div>
          )}

          {tab === 'stats' && (
            <StatsTab
              allPostsForAdmin={allPostsForAdmin}
              analytics={analytics}
              totalCommentsCount={allComments.length}
              subscribersCount={subscribers.length}
              onOpenArticle={(slug) => navigate(`/articulo/${slug}`)}
            />
          )}

          {tab === 'inbox' && (
            <InboxAdminTab
              subscribers={subscribers}
              tickets={tickets}
              tips={tips}
              onNotify={notify}
            />
          )}

          {tab === 'activity' && <ActivityLogTab activityLogs={activityLogs} />}

          {tab === 'themes' && (
            <ThemesTab cfgDraft={cfgDraft} setCfgDraft={setCfgDraft} onSaveConfig={saveSiteConfig} />
          )}

          {tab === 'settings' && (
            <SettingsTab
              cfgDraft={cfgDraft}
              setCfgDraft={setCfgDraft}
              onSaveConfig={saveSiteConfig}
              onNotify={notify}
            />
          )}
          </EditorialTabTransition>
        </div>
      </div>
    </main>
  );
};
