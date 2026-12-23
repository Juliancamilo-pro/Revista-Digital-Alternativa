import express from 'express';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getOrCreateUser } from './src/db/users.ts';
import { adminDb } from './src/lib/firebase-admin.ts';
import { requireAuth } from './src/middleware/auth.ts';
import type { AuthRequest } from './src/middleware/auth.ts';
import { attachAiLiveWebSockets, registerAiHubRoutes } from './server/aiHub.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FIREBASE_PROJECT_ID = 'pro-pod-1bcxw';
const FIRESTORE_DATABASE_ID = 'ai-studio-d59371ff-9be7-4b64-8860-ce29bd962f51';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function verifyEditorialAccess(uid: string, adminOnly = false): Promise<boolean> {
  try {
    const adminSnap = await adminDb.doc(`admins/${uid}`).get();
    if (adminSnap.exists) return true;

    const bootstrapSnap = await adminDb.doc('site_meta/bootstrap').get();
    if (bootstrapSnap.exists && bootstrapSnap.data()?.adminUid === uid) {
      return true;
    }

    const userSnap = await adminDb.doc(`users/${uid}`).get();
    if (!userSnap.exists) return false;
    const data = userSnap.data() || {};
    if (data.status !== 'active') return false;
    if (data.role === 'admin') return true;
    if (!adminOnly && data.role === 'collaborator') return true;
    return false;
  } catch {
    return false;
  }
}

async function runServerInactivitySweep(initiatedBy: string) {
  try {
    const cfgSnap = await adminDb.doc('site_config/main').get();
    const cfg = cfgSnap.exists ? cfgSnap.data() || {} : {};
    const autoEnabled = cfg.inactivityAutoEnabled !== false;
    const rawDays = typeof cfg.inactivityDeletionDays === 'number' ? Math.round(cfg.inactivityDeletionDays) : 60;
    const deletionDays = Math.max(30, Math.min(90, rawDays));
    const reassignTarget =
      cfg.inactivityReassignTarget === 'magazine' ? 'magazine' : 'former_collaborator';

    const collabsSnap = await adminDb
      .collection('collaborators_public')
      .where('status', '==', 'active')
      .get();

    const nowMs = Date.now();
    let noticesSent = 0;
    let warningsSent = 0;
    let movedToTrash = 0;
    let purgedExpiredTrash = 0;

    for (const d of collabsSnap.docs) {
      const c = d.data() || {};
      if (c.protectedAccount === true) continue;
      const refTs = c.lastActivityAt || c.updatedAt || c.createdAt;
      const lastMs =
        refTs && typeof refTs.toMillis === 'function' ? refTs.toMillis() : nowMs;
      const daysInactive = Math.floor(Math.max(0, nowMs - lastMs) / 86400000);
      const daysRemaining = Math.max(0, deletionDays - daysInactive);

      if (daysInactive >= deletionDays && autoEnabled) {
        const postsSnap = await adminDb
          .collection('posts')
          .where('authorId', '==', d.id)
          .get();
        const batch = adminDb.batch();
        batch.set(adminDb.doc(`deleted_collaborators_trash/${d.id}`), {
          uid: d.id,
          email: c.publicEmail || '',
          name: c.name || 'Colaborador',
          outletType: c.outletType || 'independiente',
          postCount: postsSnap.size || c.postCount || 0,
          reason: 'inactivity_60d',
          publicSnapshot: c,
          deletedByUid: initiatedBy,
          deletedAt: FieldValue.serverTimestamp(),
          purgeAfter: Timestamp.fromMillis(nowMs + 30 * 86400000),
        });
        batch.update(d.ref, {
          status: 'suspended',
          inactivityStatus: 'deleted',
          directoryHidden: true,
          updatedAt: FieldValue.serverTimestamp(),
        });
        batch.set(
          adminDb.doc(`users/${d.id}`),
          { status: 'suspended', updatedAt: FieldValue.serverTimestamp() },
          { merge: true }
        );
        for (const postDoc of postsSnap.docs) {
          batch.update(postDoc.ref, {
            authorName: reassignTarget === 'magazine' ? cfg.siteName || 'Revista Digital Alternativa' : 'Excolaborador/a',
            authorIdentityType: reassignTarget === 'magazine' ? 'magazine' : 'collaborator',
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
        await batch.commit();
        movedToTrash += 1;
      } else if (daysInactive >= Math.max(1, deletionDays - 7) && c.inactivityStatus !== 'warning_7d') {
        const notifId = `notif_7d_${d.id}_${nowMs}`;
        await adminDb.doc(`user_notifications/${notifId}`).set({
          id: notifId,
          recipientUid: d.id,
          type: 'inactivity_7d',
          title: `Aviso urgente: ${daysRemaining} días antes de suspensión por inactividad`,
          body: `Tu cuenta acumula ${daysInactive} días sin actividad. Ingresa a tu panel y confirma que sigues activo.`,
          actionPath: '/colaborador-panel',
          read: false,
          createdAt: FieldValue.serverTimestamp(),
        });
        await d.ref.update({ inactivityStatus: 'warning_7d', updatedAt: FieldValue.serverTimestamp() });
        warningsSent += 1;
      } else if (
        daysInactive >= Math.max(1, deletionDays - 30) &&
        c.inactivityStatus !== 'notice_30d' &&
        c.inactivityStatus !== 'warning_7d'
      ) {
        const notifId = `notif_30d_${d.id}_${nowMs}`;
        await adminDb.doc(`user_notifications/${notifId}`).set({
          id: notifId,
          recipientUid: d.id,
          type: 'inactivity_30d',
          title: `Recordatorio de actividad (${daysRemaining} días restantes)`,
          body: `Tu cuenta acumula ${daysInactive} días sin actividad reciente.`,
          actionPath: '/colaborador-panel',
          read: false,
          createdAt: FieldValue.serverTimestamp(),
        });
        await d.ref.update({ inactivityStatus: 'notice_30d', updatedAt: FieldValue.serverTimestamp() });
        noticesSent += 1;
      }
    }

    const trashSnap = await adminDb.collection('deleted_collaborators_trash').get();
    for (const tDoc of trashSnap.docs) {
      const tData = tDoc.data() || {};
      const purgeTs = tData.purgeAfter;
      if (purgeTs && typeof purgeTs.toMillis === 'function' && purgeTs.toMillis() <= nowMs) {
        const batch = adminDb.batch();
        batch.delete(tDoc.ref);
        batch.delete(adminDb.doc(`collaborators_public/${tDoc.id}`));
        batch.delete(adminDb.doc(`collaborator_settings/${tDoc.id}`));
        batch.delete(adminDb.doc(`users/${tDoc.id}`));
        await batch.commit();
        purgedExpiredTrash += 1;
      }
    }

    return { ok: true, noticesSent, warningsSent, movedToTrash, purgedExpiredTrash };
  } catch (error) {
    return {
      ok: false,
      skipped: true,
      reason: error instanceof Error ? error.message : 'Admin Firestore unavailable',
    };
  }
}

interface PublicFeedPost {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  authorName: string;
  categoryName: string;
  categorySlug: string;
  publishedAtIso: string;
}

function xmlEscape(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getFieldStr(fields: Record<string, Record<string, unknown>> | undefined, key: string): string {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' ? val : '';
}

function getFieldTimestampIso(
  fields: Record<string, Record<string, unknown>> | undefined,
  key: string
): string {
  const val = fields?.[key]?.timestampValue;
  return typeof val === 'string' ? val : '';
}

async function fetchPublicPublishedPosts(limitCount = 50, categorySlug?: string): Promise<PublicFeedPost[]> {
  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents:runQuery`;
    const filters: Array<Record<string, unknown>> = [
      {
        fieldFilter: {
          field: { fieldPath: 'status' },
          op: 'EQUAL',
          value: { stringValue: 'published' },
        },
      },
    ];
    if (categorySlug) {
      filters.push({
        fieldFilter: {
          field: { fieldPath: 'categorySlug' },
          op: 'EQUAL',
          value: { stringValue: categorySlug },
        },
      });
    }

    const whereClause =
      filters.length === 1
        ? filters[0]
        : {
            compositeFilter: {
              op: 'AND',
              filters,
            },
          };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'posts' }],
          where: whereClause,
          limit: limitCount,
        },
      }),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      document?: { name?: string; fields?: Record<string, Record<string, unknown>> };
    }>;
    const posts: PublicFeedPost[] = [];
    for (const row of rows) {
      const f = row.document?.fields;
      if (!f) continue;
      const slug = getFieldStr(f, 'slug');
      const title = getFieldStr(f, 'title');
      if (!slug || !title) continue;
      const publishedAtIso =
        getFieldTimestampIso(f, 'publishedAt') ||
        getFieldTimestampIso(f, 'updatedAt') ||
        getFieldTimestampIso(f, 'createdAt') ||
        new Date().toISOString();
      posts.push({
        id: getFieldStr(f, 'id') || row.document?.name?.split('/').pop() || slug,
        slug,
        title,
        subtitle: getFieldStr(f, 'subtitle') || getFieldStr(f, 'summary30s'),
        authorName: getFieldStr(f, 'authorName') || 'Redacción',
        categoryName: getFieldStr(f, 'categoryName') || 'Actualidad',
        categorySlug: getFieldStr(f, 'categorySlug') || 'actualidad',
        publishedAtIso,
      });
    }
    posts.sort((a, b) => new Date(b.publishedAtIso).getTime() - new Date(a.publishedAtIso).getTime());
    return posts;
  } catch {
    return [];
  }
}

function getBaseUrl(req: express.Request): string {
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

function buildRssXml(baseUrl: string, channelTitle: string, channelLink: string, posts: PublicFeedPost[]): string {
  const items = posts
    .map((p) => {
      const link = `${baseUrl}/articulo/${encodeURIComponent(p.slug)}`;
      const pubDate = new Date(p.publishedAtIso).toUTCString();
      return `    <item>
      <title>${xmlEscape(p.title)}</title>
      <link>${xmlEscape(link)}</link>
      <guid isPermaLink="true">${xmlEscape(link)}</guid>
      <description>${xmlEscape(p.subtitle || p.title)}</description>
      <author>${xmlEscape(p.authorName)}</author>
      <category>${xmlEscape(p.categoryName)}</category>
      <pubDate>${xmlEscape(pubDate)}</pubDate>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(channelTitle)}</title>
    <link>${xmlEscape(channelLink)}</link>
    <description>Periodismo independiente, investigación social y voces críticas desde Colombia y el Tolima.</description>
    <language>es-CO</language>
    <atom:link href="${xmlEscape(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/rss.xml', async (req, res) => {
    const baseUrl = getBaseUrl(req);
    const posts = await fetchPublicPublishedPosts(50);
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(buildRssXml(baseUrl, 'Revista Digital Alternativa', baseUrl, posts));
  });

  app.get('/rss/:categorySlug.xml', async (req, res) => {
    const baseUrl = getBaseUrl(req);
    const rawSlug = (req.params.categorySlug || '').replace(/[^a-z0-9-]/gi, '').toLowerCase();
    const posts = await fetchPublicPublishedPosts(50, rawSlug);
    const title = `Revista Digital Alternativa — ${rawSlug || 'Sección'}`;
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(buildRssXml(baseUrl, title, `${baseUrl}/categoria/${rawSlug}`, posts));
  });

  app.get('/sitemap.xml', async (req, res) => {
    const baseUrl = getBaseUrl(req);
    const posts = await fetchPublicPublishedPosts(200);
    const staticRoutes = [
      '/',
      '/buscar',
      '/tolima',
      '/colaboradores',
      '/unete',
      '/apoyar',
      '/buzon-seguro',
      '/quienes-somos',
      '/como-trabajamos',
      '/contacto',
      '/terminos',
      '/privacidad',
    ];
    const staticUrls = staticRoutes
      .map(
        (route) => `  <url>
    <loc>${xmlEscape(`${baseUrl}${route}`)}</loc>
    <changefreq>daily</changefreq>
  </url>`
      )
      .join('\n');

    const postUrls = posts
      .map((p) => {
        const lastmod = new Date(p.publishedAtIso).toISOString().slice(0, 10);
        return `  <url>
    <loc>${xmlEscape(`${baseUrl}/articulo/${encodeURIComponent(p.slug)}`)}</loc>
    <lastmod>${xmlEscape(lastmod)}</lastmod>
    <changefreq>weekly</changefreq>
  </url>`;
      })
      .join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticUrls}
${postUrls}
</urlset>`);
  });

  app.post('/api/users/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const email = req.user?.email || '';
      const displayName = typeof req.user?.name === 'string' ? req.user.name : undefined;

      if (!uid) {
        return res.status(401).json({ error: 'Unauthorized: Missing user identifier' });
      }

      const user = await getOrCreateUser(uid, email, displayName);
      return res.json({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      });
    } catch (error) {
      console.error('Failed to sync user:', error);
      return res.status(500).json({ error: 'Failed to synchronize user profile' });
    }
  });

  app.get('/api/users/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const email = req.user?.email || '';
      const displayName = typeof req.user?.name === 'string' ? req.user.name : undefined;

      if (!uid) {
        return res.status(401).json({ error: 'Unauthorized: Missing user identifier' });
      }

      const user = await getOrCreateUser(uid, email, displayName);
      return res.json({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      });
    } catch (error) {
      console.error('Failed to fetch authenticated user:', error);
      return res.status(500).json({ error: 'Failed to fetch user profile' });
    }
  });

  app.post('/api/cron/inactive-collaborators', async (req, res) => {
    const expectedSecret = (process.env.CRON_SECRET || '').trim();
    const receivedSecret = String(req.headers['x-cron-secret'] || '').trim();
    if (!expectedSecret || receivedSecret !== expectedSecret) {
      return res.status(401).json({ error: 'No autorizado' });
    }
    const result = await runServerInactivitySweep('cron_scheduler');
    return res.json(result);
  });

  app.post('/api/admin/cleanup-inactive', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'No autorizado' });
      const adminSnap = await adminDb.doc(`admins/${uid}`).get();
      if (!adminSnap.exists) {
        return res.status(403).json({ error: 'Acceso exclusivo de administración' });
      }
      const result = await runServerInactivitySweep(uid);
      return res.json(result);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : 'No se pudo ejecutar la depuración',
      });
    }
  });

  app.post('/api/ai/editorial-assist', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'No autorizado' });

      const hasAccess = await verifyEditorialAccess(uid, false);
      if (!hasAccess) {
        return res.status(403).json({ error: 'Solo colaboradores activos y administración pueden usar el asistente.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Asistente editorial IA no configurado en el servidor (falta GEMINI_API_KEY).',
        });
      }

      const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 220) : '';
      const rawSubtitle = typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim().slice(0, 500) : '';
      const rawBodyText = typeof req.body?.bodyText === 'string' ? req.body.bodyText.trim().slice(0, 6000) : '';
      const rawTags = Array.isArray(req.body?.tags)
        ? req.body.tags.filter((t: unknown): t is string => typeof t === 'string').slice(0, 12)
        : [];

      if (!rawTitle && !rawBodyText) {
        return res.status(400).json({ error: 'Escribe al menos un titular o borrador antes de consultar el asistente.' });
      }

      const prompt = [
        `Titular actual: ${rawTitle || '(sin titular)'}`,
        `Bajada / subtítulo: ${rawSubtitle || '(sin bajada)'}`,
        `Etiquetas actuales: ${rawTags.join(', ') || '(ninguna)'}`,
        `Texto del borrador:\n${rawBodyText || '(sin cuerpo aún)'}`,
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Eres editor jefe de Revista Digital Alternativa (periodismo independiente de izquierda en Colombia). ' +
            'Responde exclusivamente en español de Colombia. No inventes datos, cifras ni citas que no estén en el borrador. ' +
            'Genera exactamente: 3 opciones de titulares claros y periodísticos (titles, máx. 110 caracteres c/u), ' +
            '1 resumen en 30 segundos (summary30s, máx. 400 caracteres), ' +
            '1 meta descripción SEO (seoDescription, máx. 155 caracteres), ' +
            'entre 3 y 6 etiquetas temáticas relevantes en minúsculas (tags), ' +
            'y hasta 4 notas breves de claridad, enfoque o verificación de fuentes (clarityNotes).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titles: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Tres propuestas de titular periodístico.',
              },
              summary30s: {
                type: Type.STRING,
                description: 'Resumen breve en 30 segundos para lectores.',
              },
              seoDescription: {
                type: Type.STRING,
                description: 'Descripción breve optimizada para buscadores (máximo 155 caracteres).',
              },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Etiquetas temáticas sugeridas.',
              },
              clarityNotes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Observaciones de claridad editorial y verificación.',
              },
            },
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as {
        titles?: unknown;
        summary30s?: unknown;
        seoDescription?: unknown;
        tags?: unknown;
        clarityNotes?: unknown;
      };

      const toCleanList = (val: unknown, maxItems: number, maxLen: number) =>
        Array.isArray(val)
          ? val
              .filter((x): x is string => typeof x === 'string')
              .map((s) => s.trim().slice(0, maxLen))
              .filter(Boolean)
              .slice(0, maxItems)
          : [];

      return res.json({
        titles: toCleanList(parsed.titles, 4, 140),
        summary30s: typeof parsed.summary30s === 'string' ? parsed.summary30s.trim().slice(0, 750) : '',
        seoDescription: typeof parsed.seoDescription === 'string' ? parsed.seoDescription.trim().slice(0, 160) : '',
        tags: toCleanList(parsed.tags, 8, 40),
        clarityNotes: toCleanList(parsed.clarityNotes, 5, 280),
      });
    } catch (error) {
      console.error('Error en /api/ai/editorial-assist:', error);
      const status =
        typeof (error as { status?: number })?.status === 'number'
          ? (error as { status: number }).status
          : 502;
      return res.status(status).json({
        error:
          error instanceof Error
            ? error.message
            : 'No se pudo obtener respuesta del asistente editorial.',
      });
    }
  });

  app.post('/api/ai/moderate-comment', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'No autorizado' });

      const isAdminUser = await verifyEditorialAccess(uid, true);
      if (!isAdminUser) {
        return res.status(403).json({ error: 'Acceso exclusivo de administración.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Moderación asistida por IA no configurada en el servidor (falta GEMINI_API_KEY).',
        });
      }

      const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 2000) : '';
      const authorName = typeof req.body?.authorName === 'string' ? req.body.authorName.trim().slice(0, 80) : 'Lector';
      const postTitle = typeof req.body?.postTitle === 'string' ? req.body.postTitle.trim().slice(0, 220) : 'Artículo';

      if (!text) {
        return res.status(400).json({ error: 'Falta el texto del comentario a evaluar.' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Artículo: ${postTitle}\nAutor del comentario: ${authorName}\nComentario:\n${text}`,
        config: {
          systemInstruction:
            'Asistes a la moderación editorial de Revista Digital Alternativa (Colombia). ' +
            'Distingue crítica política legítima o desacuerdo ciudadano (debe aprobarse) de spam comercial, ' +
            'amenazas reales, discursos de odio o acoso directo. Nunca censures opiniones políticas respetuosas. ' +
            'Responde en español de Colombia con: label (etiqueta corta), reason (motivo claro de máx. 220 caracteres) ' +
            'y suggestedAction ("approved", "hidden" o "spam").',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING, description: 'Clasificación corta en español.' },
              reason: { type: Type.STRING, description: 'Justificación breve para el moderador.' },
              suggestedAction: { type: Type.STRING, description: 'approved, hidden o spam' },
            },
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as {
        label?: unknown;
        reason?: unknown;
        suggestedAction?: unknown;
      };

      const actionRaw = typeof parsed.suggestedAction === 'string' ? parsed.suggestedAction.trim().toLowerCase() : 'approved';
      const suggestedAction: 'approved' | 'hidden' | 'spam' =
        actionRaw === 'hidden' || actionRaw === 'spam' ? actionRaw : 'approved';

      return res.json({
        label: typeof parsed.label === 'string' && parsed.label.trim() ? parsed.label.trim().slice(0, 60) : 'Apto para debate',
        reason:
          typeof parsed.reason === 'string' && parsed.reason.trim()
            ? parsed.reason.trim().slice(0, 260)
            : 'Sin señales claras de spam ni agresión.',
        suggestedAction,
      });
    } catch (error) {
      console.error('Error en /api/ai/moderate-comment:', error);
      const status =
        typeof (error as { status?: number })?.status === 'number'
          ? (error as { status: number }).status
          : 502;
      return res.status(status).json({
        error:
          error instanceof Error
            ? error.message
            : 'No se pudo analizar el comentario con IA.',
      });
    }
  });

  registerAiHubRoutes(app, verifyEditorialAccess);
  attachAiLiveWebSockets(httpServer, verifyEditorialAccess);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
    if (process.env.ENABLE_INACTIVITY_CRON === 'true') {
      setInterval(() => {
        runServerInactivitySweep('daily_interval').catch(() => undefined);
      }, 24 * 3600 * 1000);
    }
  });
}

startServer();
