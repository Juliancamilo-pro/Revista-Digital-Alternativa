import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  Archive,
  Ban,
  BarChart2,
  BellOff,
  Check,
  CheckCheck,
  Edit3,
  ExternalLink,
  FileText,
  Hash,
  Lock,
  MessageCircle,
  Newspaper,
  Paperclip,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSite } from '../../context/SiteContext';
import {
  CHAT_REACTION_EMOJIS,
  deleteMessageForAll,
  deleteMessageForMe,
  editOwnMessage,
  ensureDefaultChatRooms,
  markRoomRead,
  openOrCreateDmRoom,
  pinMessageInRoom,
  sendChatMessage,
  toggleDmBlockPair,
  toggleMessageReaction,
  toggleMessageStar,
  toggleRoomFlagArray,
  updateTypingIndicator,
  uploadChatAttachment,
  uploadChatAudioBlob,
  voteOnChatPoll,
} from '../../lib/chatService';
import { db } from '../../lib/firebase';
import { formatDateEs, sanitizeExternalUrl } from '../../lib/utils';
import { ChatMessage, ChatRoom, ChatSharedArticleCard } from '../../types/editorial';
import { EditorialButton, EditorialNotice, editorialInputClass } from '../ui/EditorialPrimitives';
import { VoiceRecorder } from './VoiceRecorder';

interface ChatWorkspaceProps {
  initialRoomId?: string;
  compact?: boolean;
  onCloseDrawer?: () => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  initialRoomId,
  compact = false,
  onCloseDrawer,
}) => {
  const { firebaseUser, authReady, isAdmin, isActiveCollaborator, collaboratorProfile, userAccount } = useAuth();
  const {
    siteConfig,
    collaborators,
    adminIdentities,
    publishedPosts,
    myPosts,
    allPostsForAdmin,
    navigate,
  } = useSite();

  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoomId || 'editorial');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sidebarTab, setSidebarTab] = useState<'all' | 'channels' | 'dms' | 'starred' | 'archived'>('all');
  const [roomSearch, setRoomSearch] = useState('');
  const [msgSearch, setMsgSearch] = useState('');
  const [showMsgSearch, setShowMsgSearch] = useState(false);

  const [composerText, setComposerText] = useState('');
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [showDmPicker, setShowDmPicker] = useState(false);
  const [showArticlePicker, setShowArticlePicker] = useState(false);
  const [articlePickerQuery, setArticlePickerQuery] = useState('');
  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [reactionTargetId, setReactionTargetId] = useState<string | null>(null);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  const myUid = firebaseUser?.uid || '';
  const myName = isAdmin
    ? adminIdentities.owner.name || userAccount?.displayName || 'Dirección'
    : collaboratorProfile?.name || userAccount?.displayName || firebaseUser?.displayName || 'Colaborador';
  const myAvatar = isAdmin ? adminIdentities.owner.avatarUrl : collaboratorProfile?.avatarUrl;
  const senderRole: 'admin' | 'collaborator' = isAdmin ? 'admin' : 'collaborator';

  useEffect(() => {
    if (initialRoomId) setSelectedRoomId(initialRoomId);
  }, [initialRoomId]);

  useEffect(() => {
    if (!authReady || !myUid || (!isAdmin && !isActiveCollaborator)) return;
    ensureDefaultChatRooms({
      uid: myUid,
      isAdmin,
      generalChatEnabled: siteConfig.generalChatEnabled !== false,
    }).catch(() => undefined);
  }, [authReady, myUid, isAdmin, isActiveCollaborator, siteConfig.generalChatEnabled]);

  useEffect(() => {
    if (!authReady || !myUid || (!isAdmin && !isActiveCollaborator)) return;
    const unsub = onSnapshot(
      collection(db, 'chat_rooms'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ChatRoom);
        setRooms(list);
      },
      (err) => console.warn('chat_rooms listener:', err)
    );
    return () => unsub();
  }, [authReady, myUid, isAdmin, isActiveCollaborator]);

  const visibleRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    return rooms
      .filter((r) => {
        if (r.type === 'general' && siteConfig.generalChatEnabled === false && !isAdmin) {
          return false;
        }
        const archived = (r.archivedBy || []).includes(myUid);
        if (sidebarTab === 'archived') return archived;
        if (archived) return false;
        if (sidebarTab === 'channels') return r.type !== 'dm';
        if (sidebarTab === 'dms') return r.type === 'dm';
        if (r.type === 'dm' && !(r.participantUids || []).includes(myUid) && !isAdmin) {
          return false;
        }
        if (q && !r.title.toLowerCase().includes(q) && !(r.lastMessageText || '').toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = (r: ChatRoom) =>
          r.id === 'announcements' ? 0 : r.id === 'editorial' ? 1 : r.id === 'general' ? 2 : 3;
        const ra = rank(a);
        const rb = rank(b);
        if (ra !== rb) return ra - rb;
        return 0;
      });
  }, [rooms, sidebarTab, roomSearch, myUid, isAdmin, siteConfig.generalChatEnabled]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) || visibleRooms[0] || null,
    [rooms, selectedRoomId, visibleRooms]
  );

  useEffect(() => {
    if (!authReady || !activeRoom || !myUid || (!isAdmin && !isActiveCollaborator)) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'chat_rooms', activeRoom.id, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(150)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ChatMessage);
        setMessages(list);
        markRoomRead(activeRoom, list, myUid).catch(() => undefined);
      },
      (err) => console.warn('chat messages listener:', err)
    );
    return () => unsub();
  }, [authReady, activeRoom?.id, myUid, isAdmin, isActiveCollaborator]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeRoom?.id]);

  const filteredMessages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase();
    return messages.filter((m) => {
      if ((m.deletedForUids || []).includes(myUid)) return false;
      if (sidebarTab === 'starred' && !(m.starredBy || []).includes(myUid)) return false;
      if (q && !m.text.toLowerCase().includes(q) && !m.senderName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [messages, msgSearch, myUid, sidebarTab]);

  const dmContacts = useMemo(() => {
    const list: Array<{ uid: string; name: string; role: string; avatar?: string }> = [];
    for (const c of collaborators) {
      if (c.status === 'active' && c.uid !== myUid) {
        list.push({
          uid: c.uid,
          name: c.name,
          role: c.outletType === 'medio' ? 'Medio aliado' : 'Colaborador/a',
          avatar: c.showAvatar ? c.avatarUrl : undefined,
        });
      }
    }
    return list;
  }, [collaborators, myUid]);

  const shareablePosts = useMemo(() => {
    const pool = [...allPostsForAdmin, ...myPosts, ...publishedPosts];
    const seen = new Map<string, (typeof pool)[number]>();
    for (const p of pool) {
      if (!seen.has(p.id)) seen.set(p.id, p);
    }
    const q = articlePickerQuery.trim().toLowerCase();
    return Array.from(seen.values())
      .filter((p) => !q || p.title.toLowerCase().includes(q))
      .slice(0, 12);
  }, [allPostsForAdmin, myPosts, publishedPosts, articlePickerQuery]);

  const activeTypers = useMemo(() => {
    if (!activeRoom?.typingBy) return [];
    const now = Date.now();
    return Object.entries(activeRoom.typingBy)
      .filter(([uid, ts]) => uid !== myUid && now - Number(ts) < 6000)
      .map(([uid]) => activeRoom.participantNames?.[uid] || 'Alguien');
  }, [activeRoom, myUid]);

  if (!firebaseUser || (!isAdmin && !isActiveCollaborator)) {
    return (
      <EditorialNotice tone="info">
        El chat interno de redacción es exclusivo para el administrador y colaboradores activos.
      </EditorialNotice>
    );
  }

  const getRoomDisplayTitle = (room: ChatRoom): string => {
    if (room.type !== 'dm') return room.title;
    const otherUid = (room.participantUids || []).find((u) => u !== myUid);
    if (otherUid && room.participantNames?.[otherUid]) {
      return room.participantNames[otherUid];
    }
    return room.title;
  };

  const isAnnouncementsReadOnly = Boolean(activeRoom?.id === 'announcements' && !isAdmin);
  const isGeneralDisabled = Boolean(
    activeRoom?.id === 'general' && siteConfig.generalChatEnabled === false && !isAdmin
  );
  const isDmBlocked = Boolean(
    activeRoom?.type === 'dm' &&
      Object.values(activeRoom.blockedPairs || {}).some(Boolean)
  );
  const canPostHere = Boolean(activeRoom && !isAnnouncementsReadOnly && !isGeneralDisabled && !isDmBlocked);

  const handleComposerChange = (val: string) => {
    setComposerText(val);
    if (!activeRoom || !canPostHere) return;
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    updateTypingIndicator(activeRoom, myUid, val.trim().length > 0).catch(() => undefined);
    if (val.trim().length > 0) {
      typingTimerRef.current = window.setTimeout(() => {
        updateTypingIndicator(activeRoom, myUid, false).catch(() => undefined);
      }, 4500);
    }
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !canPostHere) return;
    const clean = composerText.trim();
    if (!clean) return;
    setErrorMsg('');
    try {
      await sendChatMessage({
        room: activeRoom,
        senderUid: myUid,
        senderName: myName,
        senderRole,
        senderAvatar: myAvatar,
        kind: 'text',
        text: clean,
        ...(replyingTo
          ? {
              replyToId: replyingTo.id,
              replySnapshot: {
                messageId: replyingTo.id,
                senderName: replyingTo.senderName,
                textPreview: replyingTo.text.slice(0, 100),
              },
            }
          : {}),
      });
      setComposerText('');
      setReplyingTo(null);
      updateTypingIndicator(activeRoom, myUid, false).catch(() => undefined);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.');
    }
  };

  const handleAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeRoom || !canPostHere) return;
    setUploadingAttachment(true);
    setErrorMsg('');
    try {
      const uploaded = await uploadChatAttachment(file, myUid, activeRoom.id);
      await sendChatMessage({
        room: activeRoom,
        senderUid: myUid,
        senderName: myName,
        senderRole,
        senderAvatar: myAvatar,
        kind: uploaded.kind,
        text: uploaded.kind === 'pdf' ? `Documento PDF: ${uploaded.mediaName}` : `Imagen: ${uploaded.mediaName}`,
        mediaUrl: uploaded.url,
        mediaName: uploaded.mediaName,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo adjuntar el archivo.');
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleSendVoice = async (blob: Blob, durationSec: number) => {
    if (!activeRoom || !canPostHere) return;
    const url = await uploadChatAudioBlob(blob, myUid, activeRoom.id);
    await sendChatMessage({
      room: activeRoom,
      senderUid: myUid,
      senderName: myName,
      senderRole,
      senderAvatar: myAvatar,
      kind: 'audio',
      text: `Nota de voz (${durationSec} s)`,
      mediaUrl: url,
      mediaDurationSec: durationSec,
    });
  };

  const handleShareArticle = async (p: typeof shareablePosts[number]) => {
    if (!activeRoom || !canPostHere) return;
    setShowArticlePicker(false);
    const card: ChatSharedArticleCard = {
      postId: p.id,
      slug: p.slug,
      title: p.title,
      status: p.status,
      categoryName: p.categoryName,
    };
    await sendChatMessage({
      room: activeRoom,
      senderUid: myUid,
      senderName: myName,
      senderRole,
      senderAvatar: myAvatar,
      kind: 'article_card',
      text: `Nota compartida: ${p.title}`,
      articleCard: card,
    });
  };

  const handleSendPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !canPostHere) return;
    const cleanOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!pollQuestion.trim() || cleanOpts.length < 2) {
      setErrorMsg('La encuesta necesita una pregunta y al menos 2 opciones.');
      return;
    }
    await sendChatMessage({
      room: activeRoom,
      senderUid: myUid,
      senderName: myName,
      senderRole,
      senderAvatar: myAvatar,
      kind: 'poll',
      text: pollQuestion.trim(),
      pollData: {
        question: pollQuestion.trim(),
        options: cleanOpts.slice(0, 6),
        votes: {},
      },
    });
    setPollQuestion('');
    setPollOptions(['', '']);
    setShowPollModal(false);
  };

  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden ${
        compact ? 'h-[72vh] min-h-[500px]' : 'h-[660px]'
      }`}
    >
      {/* Left Sidebar */}
      <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[var(--editorial-border)] flex flex-col bg-[var(--editorial-surface-subtle)] min-h-0">
        <div className="p-3 border-b border-[var(--editorial-border)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wider flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-[var(--editorial-primary)]" />
              <span>Sala de redacción</span>
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowDmPicker((s) => !s)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--editorial-primary)] text-white text-[10px] font-display font-bold uppercase cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Nuevo DM
              </button>
              {onCloseDrawer && (
                <button
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Cerrar chat"
                  className="p-1 rounded-full hover:bg-[var(--editorial-surface)] cursor-pointer lg:hidden"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-paper)] px-2.5">
            <Search className="w-3.5 h-3.5 text-[var(--editorial-muted)]" />
            <input
              type="search"
              value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
              placeholder="Buscar salas o chats..."
              className="w-full px-2 py-1.5 bg-transparent text-xs focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1 text-[10px] font-display font-bold uppercase">
            {(
              [
                ['all', 'Todos'],
                ['channels', 'Canales'],
                ['dms', 'Directos'],
                ['starred', 'Destacados'],
                ['archived', 'Archivados'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSidebarTab(id)}
                className={`px-2 py-1 rounded-full cursor-pointer transition-colors ${
                  sidebarTab === id
                    ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)]'
                    : 'text-[var(--editorial-muted)] hover:bg-[var(--editorial-surface)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {showDmPicker && (
          <div className="p-3 border-b border-[var(--editorial-border)] bg-[var(--editorial-surface)] space-y-2 max-h-48 overflow-y-auto">
            <div className="flex items-center justify-between text-[10px] font-display font-bold uppercase text-[var(--editorial-primary)]">
              <span>Iniciar conversación privada</span>
              <button type="button" onClick={() => setShowDmPicker(false)} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {dmContacts.length === 0 ? (
              <p className="text-xs text-[var(--editorial-muted)]">No hay otros colaboradores activos disponibles.</p>
            ) : (
              dmContacts.map((c) => (
                <button
                  key={c.uid}
                  type="button"
                  onClick={async () => {
                    try {
                      const roomId = await openOrCreateDmRoom({
                        myUid,
                        myName,
                        myAvatar,
                        peerUid: c.uid,
                        peerName: c.name,
                        peerAvatar: c.avatar,
                      });
                      setSelectedRoomId(roomId);
                      setShowDmPicker(false);
                      setSidebarTab('all');
                    } catch {
                      setErrorMsg('No se pudo abrir la conversación privada.');
                    }
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--editorial-surface-subtle)] flex items-center justify-between text-xs cursor-pointer"
                >
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-[10px] text-[var(--editorial-muted)]">{c.role}</span>
                </button>
              ))
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {visibleRooms.length === 0 ? (
            <p className="text-center text-xs text-[var(--editorial-muted)] py-8 px-3">
              No hay salas que coincidan con tu búsqueda.
            </p>
          ) : (
            visibleRooms.map((r) => {
              const active = activeRoom?.id === r.id;
              const unread = r.unreadBy?.[myUid] || 0;
              const isMuted = (r.mutedBy || []).includes(myUid);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRoomId(r.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border flex items-start justify-between gap-2 transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--editorial-primary)]/12 border-[var(--editorial-primary)]/40 shadow-xs'
                      : 'border-transparent hover:bg-[var(--editorial-surface)] hover:border-[var(--editorial-border)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`font-display text-xs font-extrabold uppercase tracking-wide flex items-center gap-1.5 truncate ${
                        active ? 'text-[var(--editorial-primary)]' : 'text-[var(--editorial-ink)]'
                      }`}
                    >
                      {r.type === 'dm' ? (
                        <Users className="w-3.5 h-3.5 text-[var(--editorial-primary)] shrink-0" />
                      ) : r.id === 'announcements' ? (
                        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      ) : (
                        <Hash className="w-3.5 h-3.5 text-[var(--editorial-primary)] shrink-0" />
                      )}
                      <span className="truncate">{getRoomDisplayTitle(r)}</span>
                      {isMuted && <BellOff className="w-3 h-3 text-[var(--editorial-muted)] shrink-0" />}
                    </p>
                    <p className="text-[11px] text-[var(--editorial-muted)] truncate mt-0.5">
                      {r.lastMessageText || r.description || 'Sin mensajes aún'}
                    </p>
                  </div>
                  {unread > 0 && (
                    <span className="font-tabular text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--editorial-primary)] text-white shrink-0">
                      {unread}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Main Chat Pane */}
      <section className="lg:col-span-8 flex flex-col min-h-0 bg-[var(--editorial-paper)]">
        {!activeRoom ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-2 text-sm text-[var(--editorial-muted)]">
            <MessageCircle className="w-8 h-8 text-[var(--editorial-primary)]/45" aria-hidden="true" />
            <p className="font-display font-bold uppercase tracking-wider text-xs text-[var(--editorial-ink)]">
              Mesa de conversación interna
            </p>
            <p className="text-xs max-w-xs">Selecciona una sala o inicia un chat directo con la redacción.</p>
          </div>
        ) : (
          <>
            {/* Room Header */}
            <header className="px-4 py-3 border-b border-[var(--editorial-border)] bg-[var(--editorial-surface)] tolima-weave-bg flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display text-sm font-extrabold uppercase tracking-wide truncate text-[var(--editorial-ink)]">
                  {getRoomDisplayTitle(activeRoom)}
                </h3>
                <p
                  className={`text-[11px] truncate ${
                    activeTypers.length > 0
                      ? 'text-[var(--editorial-primary)] font-semibold'
                      : 'text-[var(--editorial-muted)]'
                  }`}
                >
                  {activeTypers.length > 0
                    ? `${activeTypers.join(', ')} escribiendo...`
                    : activeRoom.description || 'Conversación interna verificada'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowMsgSearch((s) => !s)}
                  title="Buscar mensajes en este chat"
                  className={`p-1.5 rounded-full hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors ${
                    showMsgSearch ? 'bg-[var(--editorial-primary)]/12 text-[var(--editorial-primary)]' : ''
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleRoomFlagArray(activeRoom, 'mutedBy', myUid)}
                  title={(activeRoom.mutedBy || []).includes(myUid) ? 'Activar notificaciones' : 'Silenciar sala'}
                  className={`p-1.5 rounded-full hover:bg-[var(--editorial-surface-subtle)] cursor-pointer ${
                    (activeRoom.mutedBy || []).includes(myUid) ? 'text-[var(--editorial-primary)]' : ''
                  }`}
                >
                  <BellOff className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleRoomFlagArray(activeRoom, 'archivedBy', myUid)}
                  title={(activeRoom.archivedBy || []).includes(myUid) ? 'Desarchivar' : 'Archivar sala'}
                  className="p-1.5 rounded-full hover:bg-[var(--editorial-surface-subtle)] cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" />
                </button>
                {activeRoom.type === 'dm' && (
                  <button
                    type="button"
                    onClick={() => toggleDmBlockPair(activeRoom, myUid)}
                    title={activeRoom.blockedPairs?.[myUid] ? 'Desbloquear DM' : 'Bloquear DM'}
                    className={`p-1.5 rounded-full hover:bg-[var(--editorial-surface-subtle)] cursor-pointer ${
                      activeRoom.blockedPairs?.[myUid] ? 'text-red-600' : ''
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                )}
                {onCloseDrawer && (
                  <button
                    type="button"
                    onClick={onCloseDrawer}
                    aria-label="Cerrar chat"
                    className="p-1.5 rounded-full hover:bg-[var(--editorial-surface-subtle)] cursor-pointer hidden lg:inline-flex"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </header>

            {showMsgSearch && (
              <div className="px-4 py-2 border-b border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-[var(--editorial-muted)]" />
                <input
                  type="search"
                  value={msgSearch}
                  onChange={(e) => setMsgSearch(e.target.value)}
                  placeholder="Filtrar mensajes en esta conversación..."
                  className="flex-1 bg-transparent text-xs focus:outline-none"
                />
                {msgSearch && (
                  <button type="button" onClick={() => setMsgSearch('')} className="text-xs cursor-pointer">
                    Limpiar
                  </button>
                )}
              </div>
            )}

            {activeRoom.pinnedPreview && (
              <div className="px-4 py-2 border-b border-[var(--editorial-border)] bg-amber-500/10 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Pin className="w-3.5 h-3.5 text-[var(--editorial-primary)] shrink-0" />
                  <strong className="uppercase font-display text-[10px]">Fijado:</strong>
                  <span className="truncate">{activeRoom.pinnedPreview}</span>
                </span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => pinMessageInRoom(activeRoom.id, null)}
                    className="text-[10px] font-display font-bold uppercase text-[var(--editorial-muted)] hover:underline cursor-pointer shrink-0"
                  >
                    Desfijar
                  </button>
                )}
              </div>
            )}

            {/* Message List */}
            <div aria-live="polite" className="flex-1 overflow-y-auto p-4 space-y-3">
              {filteredMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-14 gap-2 text-[var(--editorial-muted)]">
                  <MessageCircle className="w-7 h-7 opacity-40" aria-hidden="true" />
                  <p className="text-xs font-medium">No hay mensajes para mostrar en esta vista.</p>
                </div>
              ) : (
                filteredMessages.map((m) => {
                  const isMine = m.senderUid === myUid;
                  const isStarred = (m.starredBy || []).includes(myUid);
                  const readByOthers = (m.readBy || []).some((u) => u !== m.senderUid);
                  const safeMedia = sanitizeExternalUrl(m.mediaUrl || '');

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[86%] sm:max-w-[76%] rounded-2xl border px-3.5 py-2.5 space-y-1.5 shadow-xs transition-colors ${
                          isMine
                            ? 'bg-[var(--editorial-primary)]/10 border-[var(--editorial-primary)]/30'
                            : 'bg-[var(--editorial-surface)] border-[var(--editorial-border)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 text-[11px]">
                          <span className="font-display font-bold uppercase tracking-wide text-[var(--editorial-ink)]">
                            {m.senderName}{' '}
                            {m.senderRole === 'admin' && (
                              <span className="text-[var(--editorial-primary)]">· Dirección</span>
                            )}
                          </span>
                          <span className="font-tabular text-[10px] text-[var(--editorial-muted)]">
                            {formatDateEs(m.createdAt, true)}
                          </span>
                        </div>

                        {m.replySnapshot && (
                          <div className="rounded-lg bg-[var(--editorial-surface-subtle)] border border-[var(--editorial-border)] px-2.5 py-1 text-[11px] text-[var(--editorial-muted)]">
                            <p className="font-bold text-[var(--editorial-ink)]">{m.replySnapshot.senderName}</p>
                            <p className="truncate">{m.replySnapshot.textPreview}</p>
                          </div>
                        )}

                        {m.deletedForAll ? (
                          <p className="text-xs italic text-[var(--editorial-muted)]">{m.text}</p>
                        ) : (
                          <>
                            {m.kind === 'image' && safeMedia && (
                              <a href={safeMedia} target="_blank" rel="noopener noreferrer" className="block">
                                <img
                                  src={safeMedia}
                                  alt={m.mediaName || 'Imagen adjunta'}
                                  className="max-h-60 rounded-xl object-cover border border-[var(--editorial-border)]"
                                />
                              </a>
                            )}

                            {m.kind === 'pdf' && safeMedia && (
                              <a
                                href={safeMedia}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-paper)] px-3 py-2 text-xs font-semibold hover:border-[var(--editorial-primary)]"
                              >
                                <FileText className="w-4 h-4 text-[var(--editorial-primary)] shrink-0" />
                                <span className="truncate">{m.mediaName || 'Documento PDF'}</span>
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              </a>
                            )}

                            {m.kind === 'audio' && m.mediaUrl && (
                              <div className="space-y-1">
                                <audio controls src={m.mediaUrl} className="max-w-full h-9" />
                              </div>
                            )}

                            {m.kind === 'article_card' && m.articleCard && (
                              <button
                                type="button"
                                onClick={() => {
                                  navigate(`/articulo/${m.articleCard?.slug}`);
                                  onCloseDrawer?.();
                                }}
                                className="w-full text-left rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-3 hover:border-[var(--editorial-primary)] cursor-pointer space-y-1"
                              >
                                <p className="text-[10px] font-display font-bold uppercase text-[var(--editorial-primary)]">
                                  {m.articleCard.categoryName} · {m.articleCard.status}
                                </p>
                                <p className="font-display font-bold text-sm">{m.articleCard.title}</p>
                              </button>
                            )}

                            {m.kind === 'poll' && m.pollData && (
                              <div className="space-y-2 pt-1">
                                <p className="font-display font-bold text-sm">{m.pollData.question}</p>
                                <div className="space-y-1.5">
                                  {m.pollData.options.map((opt, idx) => {
                                    const votes = Object.values(m.pollData?.votes || {});
                                    const total = votes.length;
                                    const count = votes.filter((v) => v === idx).length;
                                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                                    const myChoice = m.pollData?.votes?.[myUid] === idx;
                                    return (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => voteOnChatPoll(activeRoom.id, m, myUid, idx)}
                                        className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-xs relative overflow-hidden cursor-pointer ${
                                          myChoice
                                            ? 'border-[var(--editorial-primary)] font-bold'
                                            : 'border-[var(--editorial-border)]'
                                        }`}
                                      >
                                        <span
                                          className="absolute inset-0 origin-left bg-[var(--editorial-primary)]/14 transition-transform duration-300 will-change-transform"
                                          style={{ transform: `scaleX(${pct / 100})` }}
                                        />
                                        <span className="relative flex items-center justify-between gap-2">
                                          <span>{opt}</span>
                                          <span className="font-tabular text-[11px] text-[var(--editorial-muted)]">
                                            {count} ({pct}%)
                                          </span>
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {editingMsg?.id === m.id ? (
                              <div className="flex items-center gap-1.5 pt-1">
                                <input
                                  type="text"
                                  value={editDraft}
                                  onChange={(e) => setEditDraft(e.target.value)}
                                  className={editorialInputClass}
                                />
                                <EditorialButton
                                  size="sm"
                                  onClick={async () => {
                                    await editOwnMessage(activeRoom.id, m.id, editDraft);
                                    setEditingMsg(null);
                                  }}
                                >
                                  Guardar
                                </EditorialButton>
                              </div>
                            ) : (
                              m.kind === 'text' && (
                                <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                  {m.text}
                                  {m.editedAt ? (
                                    <span className="ml-1.5 text-[10px] text-[var(--editorial-muted)]">(editado)</span>
                                  ) : null}
                                </p>
                              )
                            )}
                          </>
                        )}

                        {/* Reactions */}
                        {m.reactions && Object.keys(m.reactions).length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {Object.entries(m.reactions).map(([emoji, uids]) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => toggleMessageReaction(activeRoom.id, m, emoji, myUid)}
                                className={`px-1.5 py-0.5 rounded-full text-[11px] border cursor-pointer ${
                                  uids.includes(myUid)
                                    ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)]/15'
                                    : 'border-[var(--editorial-border)] bg-[var(--editorial-paper)]'
                                }`}
                              >
                                {emoji} <span className="font-tabular">{uids.length}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Action bar */}
                        <div className="flex items-center justify-between gap-2 pt-1 text-[10px] text-[var(--editorial-muted)]">
                          <div className="flex items-center gap-2">
                            {!m.deletedForAll && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setReplyingTo(m)}
                                  title="Responder"
                                  className="hover:text-[var(--editorial-primary)] cursor-pointer"
                                >
                                  <Reply className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReactionTargetId(reactionTargetId === m.id ? null : m.id)
                                  }
                                  title="Reaccionar"
                                  className="hover:text-[var(--editorial-primary)] cursor-pointer font-bold"
                                >
                                  +😊
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleMessageStar(activeRoom.id, m, myUid)}
                                  title="Destacar"
                                  className={`cursor-pointer ${
                                    isStarred ? 'text-amber-500' : 'hover:text-[var(--editorial-primary)]'
                                  }`}
                                >
                                  <Star className="w-3 h-3" />
                                </button>
                              </>
                            )}
                            {isAdmin && !m.deletedForAll && (
                              <button
                                type="button"
                                onClick={() => pinMessageInRoom(activeRoom.id, m)}
                                title="Fijar en el canal"
                                className="hover:text-[var(--editorial-primary)] cursor-pointer"
                              >
                                <Pin className="w-3 h-3" />
                              </button>
                            )}
                            {isMine && m.kind === 'text' && !m.deletedForAll && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMsg(m);
                                  setEditDraft(m.text);
                                }}
                                title="Editar"
                                className="hover:text-[var(--editorial-primary)] cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteMessageForMe(activeRoom.id, m, myUid)}
                              title="Ocultar para mí"
                              className="hover:text-red-600 cursor-pointer"
                            >
                              Ocultar
                            </button>
                            {(isMine || isAdmin) && !m.deletedForAll && (
                              <button
                                type="button"
                                onClick={() => deleteMessageForAll(activeRoom.id, m.id)}
                                title="Eliminar para todos"
                                className="hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>

                          {isMine && (
                            <span title={readByOthers ? 'Leído' : 'Enviado'}>
                              {readByOthers ? (
                                <CheckCheck className="w-3.5 h-3.5 text-sky-600" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                            </span>
                          )}
                        </div>

                        {reactionTargetId === m.id && (
                          <div className="flex items-center gap-1 pt-1">
                            {CHAT_REACTION_EMOJIS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={async () => {
                                  await toggleMessageReaction(activeRoom.id, m, emoji, myUid);
                                  setReactionTargetId(null);
                                }}
                                className="px-1.5 py-0.5 rounded-full hover:bg-[var(--editorial-surface-subtle)] cursor-pointer text-sm"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {errorMsg && (
              <div className="px-4 py-1.5 text-xs text-red-600 bg-red-500/10 border-t border-red-500/20">
                {errorMsg}
              </div>
            )}

            {/* Reply / Pickers */}
            {replyingTo && (
              <div className="px-4 py-2 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] flex items-center justify-between gap-2 text-xs">
                <span className="truncate">
                  Respondiendo a <strong>{replyingTo.senderName}</strong>: {replyingTo.text.slice(0, 80)}
                </span>
                <button type="button" onClick={() => setReplyingTo(null)} className="cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {showArticlePicker && (
              <div className="px-4 py-3 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface)] space-y-2 max-h-48 overflow-y-auto">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="search"
                    value={articlePickerQuery}
                    onChange={(e) => setArticlePickerQuery(e.target.value)}
                    placeholder="Buscar nota para compartir..."
                    className={`${editorialInputClass} text-xs py-1.5`}
                  />
                  <button type="button" onClick={() => setShowArticlePicker(false)} className="cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-1">
                  {shareablePosts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleShareArticle(p)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--editorial-surface-subtle)] text-xs font-semibold truncate cursor-pointer"
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showPollModal && (
              <form
                onSubmit={handleSendPoll}
                className="px-4 py-3 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface)] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold uppercase">Nueva encuesta rápida</span>
                  <button type="button" onClick={() => setShowPollModal(false)} className="cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Pregunta..."
                  className={`${editorialInputClass} text-xs py-1.5`}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pollOptions.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      placeholder={`Opción ${idx + 1}`}
                      className={`${editorialInputClass} text-xs py-1.5`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2">
                  {pollOptions.length < 5 ? (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ''])}
                      className="text-xs font-display font-bold uppercase text-[var(--editorial-primary)] cursor-pointer"
                    >
                      + Opción
                    </button>
                  ) : (
                    <span />
                  )}
                  <EditorialButton type="submit" size="sm">
                    Enviar encuesta
                  </EditorialButton>
                </div>
              </form>
            )}

            {/* Composer */}
            {!canPostHere ? (
              <div className="px-4 py-3 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] text-xs text-[var(--editorial-muted)] text-center">
                {isAnnouncementsReadOnly
                  ? 'Solo la administración publica en Avisos Oficiales.'
                  : isGeneralDisabled
                  ? 'La Charla General está temporalmente deshabilitada por la administración.'
                  : 'Esta conversación directa está bloqueada.'}
              </div>
            ) : (
              <form
                onSubmit={handleSendText}
                className="p-3 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface)] flex flex-wrap items-center gap-2"
              >
                <label
                  title="Adjuntar imagen o PDF"
                  className="p-2 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] cursor-pointer"
                >
                  <Paperclip className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    disabled={uploadingAttachment}
                    onChange={handleAttachment}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setShowArticlePicker((s) => !s)}
                  title="Compartir nota"
                  className="p-2 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] cursor-pointer"
                >
                  <Newspaper className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowPollModal((s) => !s)}
                  title="Crear encuesta rápida"
                  className="p-2 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] cursor-pointer"
                >
                  <BarChart2 className="w-4 h-4" />
                </button>

                <VoiceRecorder
                  disabled={uploadingAttachment}
                  onSendAudio={handleSendVoice}
                  onError={setErrorMsg}
                />

                <input
                  type="text"
                  value={composerText}
                  onChange={(e) => handleComposerChange(e.target.value)}
                  placeholder="Escribe un mensaje a redacción..."
                  maxLength={4000}
                  className="flex-1 min-w-[160px] rounded-full border border-[var(--editorial-border)] bg-[var(--editorial-paper)] px-4 py-2 text-sm focus:outline-none focus:border-[var(--editorial-primary)]"
                />

                <EditorialButton type="submit" size="sm" disabled={!composerText.trim()}>
                  <Send className="w-3.5 h-3.5" />
                </EditorialButton>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );
};
