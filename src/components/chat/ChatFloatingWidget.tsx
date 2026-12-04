import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { MessageSquare, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMediaPlayer } from '../../context/MediaPlayerContext';
import { db } from '../../lib/firebase';
import { ChatRoom } from '../../types/editorial';
import { ChatWorkspace } from './ChatWorkspace';

export const ChatFloatingWidget: React.FC = () => {
  const { firebaseUser, authReady, isAdmin, isActiveCollaborator } = useAuth();
  const { currentTrack } = useMediaPlayer();
  const [open, setOpen] = useState(false);
  const [rooms, setRooms] = useState<ChatRoom[]>([]);

  const allowed = Boolean(authReady && firebaseUser && (isAdmin || isActiveCollaborator));
  const uid = firebaseUser?.uid || '';

  useEffect(() => {
    if (!allowed || !uid) {
      setRooms([]);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'chat_rooms'),
      (snap) => setRooms(snap.docs.map((d) => d.data() as ChatRoom)),
      () => undefined
    );
    return () => unsub();
  }, [allowed, uid]);

  const totalUnread = useMemo(
    () =>
      rooms.reduce((sum, r) => {
        if ((r.mutedBy || []).includes(uid)) return sum;
        return sum + (r.unreadBy?.[uid] || 0);
      }, 0),
    [rooms, uid]
  );

  if (!allowed) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Cerrar chat interno de redacción' : 'Abrir chat interno de redacción'}
        className={`fixed ${currentTrack ? 'bottom-24' : 'bottom-5'} right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[var(--editorial-ink)] text-[var(--editorial-paper)] hover:bg-[var(--editorial-primary)] hover:text-white shadow-2xl font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors`}
      >
        {open ? <X className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
        <span className="hidden sm:inline">Redacción</span>
        {totalUnread > 0 && (
          <span className="font-tabular px-1.5 py-0.5 rounded-full bg-[var(--editorial-primary)] text-white text-[10px]">
            {totalUnread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Chat interno de redacción"
          className={`fixed ${
            currentTrack ? 'bottom-40' : 'bottom-20'
          } right-4 left-4 sm:left-auto sm:w-[92vw] sm:max-w-4xl z-50 shadow-2xl rounded-2xl`}
        >
          <ChatWorkspace compact onCloseDrawer={() => setOpen(false)} />
        </div>
      )}
    </>
  );
};
