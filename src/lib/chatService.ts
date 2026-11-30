import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { db, storage } from './firebase';
import { generateId, uploadDocumentAsset, uploadMediaAsset } from './utils';
import {
  ChatMessage,
  ChatPollData,
  ChatReplySnapshot,
  ChatRoom,
  ChatRoomType,
  ChatSharedArticleCard,
} from '../types/editorial';

export const CHAT_REACTION_EMOJIS = ['👍', '❤️', '🔥', '👏', '🤔', '📰'] as const;

export function buildDmRoomId(uidA: string, uidB: string): string {
  const sorted = [uidA, uidB].sort();
  return `dm_${sorted[0]}_${sorted[1]}`;
}

export async function ensureDefaultChatRooms(opts: {
  uid: string;
  isAdmin: boolean;
  generalChatEnabled?: boolean;
}): Promise<void> {
  const defaults: Array<{
    id: string;
    type: ChatRoomType;
    title: string;
    description: string;
    adminOnlyCreate?: boolean;
  }> = [
    {
      id: 'editorial',
      type: 'editorial',
      title: 'Sala de Redacción',
      description: 'Coordinación periodística, verificación de fuentes, coberturas y cierres.',
    },
    ...(opts.generalChatEnabled !== false
      ? [
          {
            id: 'general',
            type: 'general' as ChatRoomType,
            title: 'Charla General',
            description: 'Conversación cotidiana del equipo, ideas rápidas y enlaces de interés.',
          },
        ]
      : []),
    {
      id: 'announcements',
      type: 'announcements',
      title: 'Avisos Oficiales',
      description: 'Comunicados de dirección editorial (solo lectura para colaboradores).',
      adminOnlyCreate: true,
    },
  ];

  for (const room of defaults) {
    if (room.adminOnlyCreate && !opts.isAdmin) continue;
    try {
      const refDoc = doc(db, 'chat_rooms', room.id);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) {
        await setDoc(refDoc, {
          id: room.id,
          type: room.type,
          title: room.title,
          description: room.description,
          participantUids: [],
          participantNames: {},
          participantAvatars: {},
          unreadBy: {},
          typingBy: {},
          mutedBy: [],
          archivedBy: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-fatal if rules prevent creation by this user
    }
  }
}

export async function openOrCreateDmRoom(params: {
  myUid: string;
  myName: string;
  myAvatar?: string;
  peerUid: string;
  peerName: string;
  peerAvatar?: string;
}): Promise<string> {
  const roomId = buildDmRoomId(params.myUid, params.peerUid);
  const roomRef = doc(db, 'chat_rooms', roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) {
    await setDoc(roomRef, {
      id: roomId,
      type: 'dm',
      title: `${params.myName} · ${params.peerName}`.slice(0, 120),
      participantUids: [params.myUid, params.peerUid],
      participantNames: {
        [params.myUid]: params.myName,
        [params.peerUid]: params.peerName,
      },
      participantAvatars: {
        ...(params.myAvatar ? { [params.myUid]: params.myAvatar } : {}),
        ...(params.peerAvatar ? { [params.peerUid]: params.peerAvatar } : {}),
      },
      unreadBy: {},
      typingBy: {},
      mutedBy: [],
      archivedBy: [],
      blockedPairs: {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  return roomId;
}

export async function uploadChatAudioBlob(
  blob: Blob,
  uid: string,
  roomId: string
): Promise<string> {
  const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  const safeName = `${Date.now()}_nota_voz.${ext}`;
  const storageRef = ref(storage, `chat/${uid}/${roomId}/${safeName}`);
  try {
    const url = await new Promise<string>((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, blob, {
        contentType: blob.type || 'audio/webm',
      });
      const timer = setTimeout(() => {
        task.cancel();
        reject(new Error('storage-timeout'));
      }, 25000);
      task.on(
        'state_changed',
        undefined,
        (err) => {
          clearTimeout(timer);
          reject(err);
        },
        async () => {
          clearTimeout(timer);
          try {
            resolve(await getDownloadURL(task.snapshot.ref));
          } catch (e) {
            reject(e);
          }
        }
      );
    });
    return url;
  } catch {
    // Fallback to compact data URL if under Firestore string limit (400KB)
    if (blob.size <= 260000) {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('No se pudo procesar el audio.'));
        reader.readAsDataURL(blob);
      });
    }
    throw new Error('No se pudo subir la nota de voz a Storage.');
  }
}

export async function uploadChatAttachment(
  file: File,
  uid: string,
  roomId: string
): Promise<{ kind: 'image' | 'pdf'; url: string; mediaName: string }> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const res = await uploadDocumentAsset(file, `chat/${uid}/${roomId}`);
    return { kind: 'pdf', url: res.url, mediaName: res.fileName };
  }
  const res = await uploadMediaAsset(file, `chat/${uid}/${roomId}`, undefined, 'inline');
  return { kind: 'image', url: res.cleanUrl || res.url, mediaName: file.name };
}

export async function sendChatMessage(params: {
  room: ChatRoom;
  senderUid: string;
  senderName: string;
  senderRole: 'admin' | 'collaborator';
  senderAvatar?: string;
  kind: ChatMessage['kind'];
  text: string;
  mediaUrl?: string;
  mediaName?: string;
  mediaDurationSec?: number;
  replyToId?: string;
  replySnapshot?: ChatReplySnapshot;
  articleCard?: ChatSharedArticleCard;
  pollData?: ChatPollData;
}): Promise<void> {
  const messageId = generateId('msg');
  const cleanText = params.text.trim().slice(0, 4000) || (params.mediaName || params.kind);
  const payload: Record<string, unknown> = {
    id: messageId,
    roomId: params.room.id,
    senderUid: params.senderUid,
    senderName: params.senderName.slice(0, 120),
    senderRole: params.senderRole,
    ...(params.senderAvatar ? { senderAvatar: params.senderAvatar.slice(0, 400000) } : {}),
    kind: params.kind,
    text: cleanText,
    ...(params.mediaUrl ? { mediaUrl: params.mediaUrl.slice(0, 400000) } : {}),
    ...(params.mediaName ? { mediaName: params.mediaName.slice(0, 240) } : {}),
    ...(typeof params.mediaDurationSec === 'number'
      ? { mediaDurationSec: Math.min(1800, Math.max(0, Math.round(params.mediaDurationSec))) }
      : {}),
    ...(params.replyToId ? { replyToId: params.replyToId } : {}),
    ...(params.replySnapshot ? { replySnapshot: params.replySnapshot } : {}),
    ...(params.articleCard ? { articleCard: params.articleCard } : {}),
    ...(params.pollData ? { pollData: params.pollData } : {}),
    reactions: {},
    readBy: [params.senderUid],
    starredBy: [],
    deletedForUids: [],
    deletedForAll: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const nextUnread: Record<string, number> = { ...(params.room.unreadBy || {}) };
  for (const uid of params.room.participantUids || []) {
    if (uid !== params.senderUid) {
      nextUnread[uid] = (nextUnread[uid] || 0) + 1;
    } else {
      nextUnread[uid] = 0;
    }
  }

  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'chat_rooms', params.room.id, 'messages'), messageId), payload);
  batch.update(doc(db, 'chat_rooms', params.room.id), {
    lastMessageText: cleanText.slice(0, 140),
    lastMessageSenderUid: params.senderUid,
    lastMessageSenderName: params.senderName.slice(0, 80),
    lastMessageAt: serverTimestamp(),
    unreadBy: nextUnread,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function toggleMessageReaction(
  roomId: string,
  msg: ChatMessage,
  emoji: string,
  uid: string
): Promise<void> {
  const reactions: Record<string, string[]> = { ...(msg.reactions || {}) };
  const current = Array.isArray(reactions[emoji]) ? [...reactions[emoji]] : [];
  if (current.includes(uid)) {
    reactions[emoji] = current.filter((id) => id !== uid);
    if (reactions[emoji].length === 0) delete reactions[emoji];
  } else {
    reactions[emoji] = [...current, uid];
  }
  await updateDoc(doc(db, 'chat_rooms', roomId, 'messages', msg.id), {
    reactions,
    updatedAt: serverTimestamp(),
  });
}

export async function toggleMessageStar(
  roomId: string,
  msg: ChatMessage,
  uid: string
): Promise<void> {
  const current = Array.isArray(msg.starredBy) ? msg.starredBy : [];
  const next = current.includes(uid) ? current.filter((x) => x !== uid) : [...current, uid];
  await updateDoc(doc(db, 'chat_rooms', roomId, 'messages', msg.id), {
    starredBy: next,
    updatedAt: serverTimestamp(),
  });
}

export async function editOwnMessage(
  roomId: string,
  msgId: string,
  nextText: string
): Promise<void> {
  const clean = nextText.trim().slice(0, 4000);
  if (!clean) return;
  await updateDoc(doc(db, 'chat_rooms', roomId, 'messages', msgId), {
    text: clean,
    editedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMessageForMe(
  roomId: string,
  msg: ChatMessage,
  uid: string
): Promise<void> {
  const current = Array.isArray(msg.deletedForUids) ? msg.deletedForUids : [];
  if (current.includes(uid)) return;
  await updateDoc(doc(db, 'chat_rooms', roomId, 'messages', msg.id), {
    deletedForUids: [...current, uid],
    updatedAt: serverTimestamp(),
  });
}

export async function deleteMessageForAll(roomId: string, msgId: string): Promise<void> {
  await updateDoc(doc(db, 'chat_rooms', roomId, 'messages', msgId), {
    text: 'Este mensaje fue eliminado',
    deletedForAll: true,
    updatedAt: serverTimestamp(),
  });
}

export async function voteOnChatPoll(
  roomId: string,
  msg: ChatMessage,
  uid: string,
  optionIdx: number
): Promise<void> {
  if (!msg.pollData) return;
  const votes = { ...(msg.pollData.votes || {}), [uid]: optionIdx };
  await updateDoc(doc(db, 'chat_rooms', roomId, 'messages', msg.id), {
    pollData: { ...msg.pollData, votes },
    updatedAt: serverTimestamp(),
  });
}

export async function markRoomRead(
  room: ChatRoom,
  messages: ChatMessage[],
  uid: string
): Promise<void> {
  const unreadCount = room.unreadBy?.[uid] || 0;
  const unreadMessages = messages.filter(
    (m) => m.senderUid !== uid && !(m.readBy || []).includes(uid)
  );
  if (unreadCount === 0 && unreadMessages.length === 0) return;

  const batch = writeBatch(db);
  if (unreadCount > 0) {
    batch.update(doc(db, 'chat_rooms', room.id), {
      unreadBy: { ...(room.unreadBy || {}), [uid]: 0 },
      updatedAt: serverTimestamp(),
    });
  }
  unreadMessages.slice(-20).forEach((m) => {
    batch.update(doc(db, 'chat_rooms', room.id, 'messages', m.id), {
      readBy: [...(m.readBy || []), uid],
      updatedAt: serverTimestamp(),
    });
  });
  await batch.commit().catch(() => undefined);
}

export async function updateTypingIndicator(
  room: ChatRoom,
  uid: string,
  isTyping: boolean
): Promise<void> {
  const nextTyping: Record<string, number> = { ...(room.typingBy || {}) };
  if (isTyping) {
    nextTyping[uid] = Date.now();
  } else {
    delete nextTyping[uid];
  }
  await updateDoc(doc(db, 'chat_rooms', room.id), {
    typingBy: nextTyping,
    updatedAt: serverTimestamp(),
  }).catch(() => undefined);
}

export async function toggleRoomFlagArray(
  room: ChatRoom,
  field: 'mutedBy' | 'archivedBy',
  uid: string
): Promise<void> {
  const current = Array.isArray(room[field]) ? room[field] || [] : [];
  const next = current.includes(uid) ? current.filter((x) => x !== uid) : [...current, uid];
  await updateDoc(doc(db, 'chat_rooms', room.id), {
    [field]: next,
    updatedAt: serverTimestamp(),
  });
}

export async function toggleDmBlockPair(room: ChatRoom, myUid: string): Promise<void> {
  const nextBlocked = { ...(room.blockedPairs || {}) };
  nextBlocked[myUid] = !nextBlocked[myUid];
  await updateDoc(doc(db, 'chat_rooms', room.id), {
    blockedPairs: nextBlocked,
    updatedAt: serverTimestamp(),
  });
}

export async function pinMessageInRoom(roomId: string, msg: ChatMessage | null): Promise<void> {
  await updateDoc(doc(db, 'chat_rooms', roomId), {
    pinnedMessageId: msg ? msg.id : '',
    pinnedPreview: msg ? msg.text.slice(0, 120) : '',
    updatedAt: serverTimestamp(),
  });
}
