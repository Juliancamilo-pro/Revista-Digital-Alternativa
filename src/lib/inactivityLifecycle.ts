import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { logAdminActivity } from './activityLog';
import { db } from './firebase';
import { generateId, toDate } from './utils';
import {
  CollaboratorPublic,
  DeletedCollaboratorTrash,
  Post,
  SiteConfig,
  UserAccount,
} from '../types/editorial';

export type ComputedInactivityStage =
  | 'protected'
  | 'active'
  | 'notice_30d'
  | 'warning_7d'
  | 'due_for_deletion';

export interface InactivityStateSummary {
  daysInactive: number;
  deletionDays: number;
  daysRemaining: number;
  stage: ComputedInactivityStage;
  lastActivityDate: Date;
}

export function clampDeletionDays(raw?: number): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.round(raw) : 60;
  return Math.max(30, Math.min(90, n));
}

export function computeInactivityState(
  collab: Pick<
    CollaboratorPublic,
    'lastActivityAt' | 'updatedAt' | 'createdAt' | 'protectedAccount'
  >,
  siteConfig?: Partial<SiteConfig> | null,
  now = new Date()
): InactivityStateSummary {
  const deletionDays = clampDeletionDays(siteConfig?.inactivityDeletionDays);
  const lastActivityDate = toDate(
    collab.lastActivityAt || collab.updatedAt || collab.createdAt || now
  );
  const diffMs = Math.max(0, now.getTime() - lastActivityDate.getTime());
  const daysInactive = Math.floor(diffMs / 86400000);
  const daysRemaining = Math.max(0, deletionDays - daysInactive);

  if (collab.protectedAccount) {
    return {
      daysInactive,
      deletionDays,
      daysRemaining,
      stage: 'protected',
      lastActivityDate,
    };
  }

  const noticeThreshold = Math.max(1, deletionDays - 30);
  const warningThreshold = Math.max(1, deletionDays - 7);

  let stage: ComputedInactivityStage = 'active';
  if (daysInactive >= deletionDays) {
    stage = 'due_for_deletion';
  } else if (daysInactive >= warningThreshold) {
    stage = 'warning_7d';
  } else if (daysInactive >= noticeThreshold) {
    stage = 'notice_30d';
  }

  return {
    daysInactive,
    deletionDays,
    daysRemaining,
    stage,
    lastActivityDate,
  };
}

export async function toggleCollaboratorProtection(
  uid: string,
  protectedAccount: boolean,
  adminUid: string,
  adminActorName: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'collaborators_public', uid), {
    protectedAccount,
    ...(protectedAccount ? { inactivityStatus: 'active' } : {}),
    updatedAt: serverTimestamp(),
  });
  const userSnap = await getDoc(doc(db, 'users', uid)).catch(() => null);
  if (userSnap?.exists()) {
    batch.update(doc(db, 'users', uid), {
      protectedAccount,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  await logAdminActivity(
    adminUid,
    adminActorName,
    protectedAccount ? 'Cuenta protegida de depuración' : 'Protección de inactividad removida',
    `Colaborador ${uid}: protectedAccount=${protectedAccount}`
  );
}

export async function softDeleteCollaboratorToTrash(
  collab: CollaboratorPublic,
  reason: 'inactivity_60d' | 'admin_manual',
  siteConfig: SiteConfig,
  adminUid: string,
  adminActorName: string
): Promise<{ movedPostsCount: number }> {
  const [userSnap, settingsSnap, postsSnap] = await Promise.all([
    getDoc(doc(db, 'users', collab.uid)).catch(() => null),
    getDoc(doc(db, 'collaborator_settings', collab.uid)).catch(() => null),
    getDocs(query(collection(db, 'posts'), where('authorId', '==', collab.uid))).catch(() => null),
  ]);

  const userDoc = userSnap?.exists() ? (userSnap.data() as UserAccount) : undefined;
  const settingsDoc = settingsSnap?.exists() ? settingsSnap.data() : undefined;
  const authorPosts = postsSnap ? postsSnap.docs.map((d) => d.data() as Post) : [];

  const targetMode =
    siteConfig.inactivityReassignTarget === 'magazine' ? 'magazine' : 'former_collaborator';

  const nowMs = Date.now();
  const purgeAfter = Timestamp.fromMillis(nowMs + 30 * 86400000);

  const trashPayload: DeletedCollaboratorTrash = {
    uid: collab.uid,
    email: userDoc?.email || collab.publicEmail || '',
    name: collab.name,
    outletType: collab.outletType,
    reassignedPostsCount: authorPosts.length || collab.postCount || 0,
    reassignTarget: targetMode,
    reason,
    snapshotPublic: collab as unknown as Record<string, unknown>,
    ...(userDoc ? { snapshotUser: userDoc as unknown as Record<string, unknown> } : {}),
    ...(settingsDoc ? { snapshotSettings: settingsDoc as Record<string, unknown> } : {}),
    deletedByUid: adminUid,
    deletedAt: serverTimestamp(),
    purgeAfter,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'deleted_collaborators_trash', collab.uid), trashPayload);

  if (userSnap?.exists()) {
    batch.update(doc(db, 'users', collab.uid), {
      status: 'suspended',
      updatedAt: serverTimestamp(),
    });
  }
  batch.update(doc(db, 'collaborators_public', collab.uid), {
    status: 'suspended',
    inactivityStatus: 'deleted',
    directoryHidden: true,
    updatedAt: serverTimestamp(),
  });

  // Reassign authored posts so historical journalism remains intact
  for (const post of authorPosts) {
    batch.update(doc(db, 'posts', post.id), {
      authorId: adminUid,
      authorName: targetMode === 'magazine' ? siteConfig.siteName : 'Excolaborador/a',
      authorIdentityType: targetMode === 'magazine' ? 'magazine' : 'collaborator',
      authorProfileId: targetMode === 'magazine' ? 'magazine' : deleteField(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();

  await logAdminActivity(
    adminUid,
    adminActorName,
    'Colaborador enviado a papelera de inactividad',
    `${collab.name} (${collab.uid}). ${authorPosts.length} notas reasignadas (${targetMode}). Retención 30 días.`
  );

  return { movedPostsCount: authorPosts.length };
}

export async function restoreCollaboratorFromTrash(
  trashItem: DeletedCollaboratorTrash,
  adminUid: string,
  adminActorName: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'collaborators_public', trashItem.uid), {
    status: 'active',
    inactivityStatus: 'active',
    directoryHidden: false,
    lastActivityAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const userSnap = await getDoc(doc(db, 'users', trashItem.uid)).catch(() => null);
  if (userSnap?.exists()) {
    batch.update(doc(db, 'users', trashItem.uid), {
      status: 'active',
      lastActivityAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else if (trashItem.snapshotUser) {
    batch.set(doc(db, 'users', trashItem.uid), {
      ...trashItem.snapshotUser,
      status: 'active',
      lastActivityAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.delete(doc(db, 'deleted_collaborators_trash', trashItem.uid));
  await batch.commit();

  const restoreNotifId = generateId('notif');
  await setDoc(doc(db, 'user_notifications', restoreNotifId), {
    id: restoreNotifId,
    recipientUid: trashItem.uid,
    type: 'system',
    title: 'Cuenta de colaborador restaurada',
    body: 'La administración restauró tu cuenta desde la papelera de retención y reactivó tu acceso editorial.',
    actionPath: '/colaborador-panel',
    read: false,
    createdAt: serverTimestamp(),
  }).catch(() => undefined);

  await logAdminActivity(
    adminUid,
    adminActorName,
    'Colaborador restaurado desde papelera',
    `${trashItem.name} (${trashItem.uid}) reactivado.`
  );
}

export async function purgeCollaboratorTrashDoc(
  trashItem: DeletedCollaboratorTrash,
  adminUid: string,
  adminActorName: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'deleted_collaborators_trash', trashItem.uid));
  batch.delete(doc(db, 'collaborators_public', trashItem.uid));
  batch.delete(doc(db, 'collaborator_settings', trashItem.uid));
  batch.delete(doc(db, 'users', trashItem.uid));
  await batch.commit();

  await logAdminActivity(
    adminUid,
    adminActorName,
    'Cuenta depurada definitivamente',
    `Eliminados perfiles de ${trashItem.name} (${trashItem.uid}). Las notas históricas permanecen intactas.`
  );
}

export async function runClientInactivitySweep(
  collaborators: CollaboratorPublic[],
  siteConfig: SiteConfig,
  adminUid: string,
  adminActorName: string,
  options?: { autoDeleteDue?: boolean }
): Promise<{
  noticesSent: number;
  warningsSent: number;
  movedToTrash: number;
}> {
  let noticesSent = 0;
  let warningsSent = 0;
  let movedToTrash = 0;
  const now = new Date();
  const autoDeleteDue = options?.autoDeleteDue ?? Boolean(siteConfig.inactivityAutoEnabled);

  for (const collab of collaborators) {
    if (collab.status !== 'active' || collab.protectedAccount) continue;
    const summary = computeInactivityState(collab, siteConfig, now);

    if (summary.stage === 'due_for_deletion' && autoDeleteDue) {
      await softDeleteCollaboratorToTrash(
        collab,
        'inactivity_60d',
        siteConfig,
        adminUid,
        adminActorName
      );
      movedToTrash += 1;
      continue;
    }

    if (summary.stage === 'warning_7d' && collab.inactivityStatus !== 'warning_7d') {
      const notifId = generateId('notif');
      await setDoc(doc(db, 'user_notifications', notifId), {
        id: notifId,
        recipientUid: collab.uid,
        type: 'inactivity_7d',
        title: `Aviso urgente: ${summary.daysRemaining} días antes de suspensión por inactividad`,
        body: `Llevas ${summary.daysInactive} días sin registrar actividad. Entra a tu panel y pulsa «Mantener mi cuenta activa» para conservar tu acceso.`,
        actionPath: '/colaborador-panel',
        read: false,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'collaborators_public', collab.uid), {
        inactivityStatus: 'warning_7d',
        updatedAt: serverTimestamp(),
      });
      warningsSent += 1;
      continue;
    }

    if (
      summary.stage === 'notice_30d' &&
      collab.inactivityStatus !== 'notice_30d' &&
      collab.inactivityStatus !== 'warning_7d'
    ) {
      const notifId = generateId('notif');
      await setDoc(doc(db, 'user_notifications', notifId), {
        id: notifId,
        recipientUid: collab.uid,
        type: 'inactivity_30d',
        title: `Recordatorio de actividad (${summary.daysRemaining} días restantes)`,
        body: `Tu cuenta lleva ${summary.daysInactive} días inactiva. Si llegas a ${summary.deletionDays} días sin ingreso o publicación, pasará a papelera temporal de 30 días.`,
        actionPath: '/colaborador-panel',
        read: false,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'collaborators_public', collab.uid), {
        inactivityStatus: 'notice_30d',
        updatedAt: serverTimestamp(),
      });
      noticesSent += 1;
    }
  }

  return { noticesSent, warningsSent, movedToTrash };
}

export async function deleteSingleExpiredTrash(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'deleted_collaborators_trash', uid));
}
