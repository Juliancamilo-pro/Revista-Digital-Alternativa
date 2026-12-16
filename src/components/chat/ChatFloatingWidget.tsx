import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { MessageSquare, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { useMediaPlayer } from '../../context/MediaPlayerContext';
import { db } from '../../lib/firebase';
import { ChatRoom } from '../../types/editorial';
import { EDITORIAL_EASE, useEditorialMotionDisabled } from '../ui/EditorialMotion';
import { ChatWorkspace } from './ChatWorkspace';

export const ChatFloatingWidget: React.FC = () => {
  const { firebaseUser, authReady, isAdmin, isActiveCollaborator } = useAuth();
  const { currentTrack } = useMediaPlayer();
  const [open, setOpen] = useState(false);
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const motionDisabled = useEditorialMotionDisabled();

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
        className={`fixed ${
          currentTrack ? 'bottom-24' : 'bottom-5'
        } right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[var(--editorial-ink)] text-[var(--editorial-paper)] border border-white/15 hover:bg-[var(--editorial-primary)] hover:text-white hover:-translate-y-0.5 active:scale-[0.98] shadow-2xl font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-all`}
      >
        {open ? <X className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
        <span className="hidden sm:inline">Redacción</span>
        {totalUnread > 0 && (
          <span className="font-tabular px-1.5 py-0.5 rounded-full bg-[var(--editorial-primary)] text-white text-[10px]">
            {totalUnread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="redaccion-chat-drawer"
            role="dialog"
            aria-label="Chat interno de redacción"
            initial={motionDisabled ? false : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={motionDisabled ? undefined : { opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: motionDisabled ? 0 : 0.2, ease: EDITORIAL_EASE }}
            className={`fixed ${
              currentTrack ? 'bottom-40' : 'bottom-20'
            } right-4 left-4 sm:left-auto sm:w-[92vw] sm:max-w-4xl z-50 shadow-2xl rounded-2xl origin-bottom-right`}
          >
            <ChatWorkspace compact onCloseDrawer={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
