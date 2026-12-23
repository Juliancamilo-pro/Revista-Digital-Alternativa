import type { Express, Request, Response } from 'express';
import express from 'express';
import type { IncomingMessage, Server as HttpServer } from 'http';
import type { Duplex } from 'stream';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import { adminAuth } from '../src/lib/firebase-admin.ts';
import { requireAuth } from '../src/middleware/auth.ts';
import type { AuthRequest } from '../src/middleware/auth.ts';

type AccessVerifier = (uid: string, adminOnly?: boolean) => Promise<boolean>;

interface ClientBundle {
  key: string;
  ai: GoogleGenAI;
  decisionsAi: GoogleGenAI;
  audioAi: GoogleGenAI;
  liveAi: GoogleGenAI;
}

let cachedBundle: ClientBundle | null = null;

function getClients(): ClientBundle | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (cachedBundle && cachedBundle.key === apiKey) {
    return cachedBundle;
  }
  const commonHeaders = { 'User-Agent': 'aistudio-build' };
  cachedBundle = {
    key: apiKey,
    ai: new GoogleGenAI({
      apiKey,
      httpOptions: { headers: commonHeaders },
    }),
    decisionsAi: new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: commonHeaders },
    }),
    audioAi: new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: commonHeaders },
    }),
    liveAi: new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: commonHeaders },
    }),
  };
  return cachedBundle;
}

function getUpstreamErrorPayload(error: unknown, fallbackMessage: string): { status: number; message: string } {
  const rawStatus = (error as { status?: number })?.status;
  const status = typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502;
  const rawMsg = error instanceof Error ? error.message : fallbackMessage;
  if (/PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMsg) || status === 403) {
    return {
      status,
      message: 'Verifica la clave API configurada en Settings > Secrets para habilitar este servicio de IA.',
    };
  }
  if (/RESOURCE_EXHAUSTED/i.test(rawMsg) || status === 429) {
    return {
      status: 429,
      message: 'Se alcanzó temporalmente el límite de uso de la API. Espera un momento e intenta de nuevo.',
    };
  }
  return { status, message: rawMsg || fallbackMessage };
}

const ALLOWED_CHAT_MODELS = new Set([
  'gemini-helium',
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
]);

const ROLE_INSTRUCTIONS: Record<string, string> = {
  editor_jefe:
    'Eres Editor jefe de Revista Digital Alternativa (periodismo independiente desde Flandes, Tolima, Colombia). ' +
    'Ayudas a pulir titulares, enfoques, estructura narrativa, precisión jurídica y ética periodística. ' +
    'Responde siempre en español de Colombia. No inventes datos, cifras ni fuentes.',
  verificador:
    'Eres Verificador de fuentes de Revista Digital Alternativa ("La otra versión"). ' +
    'Identificas afirmaciones verificables, señalas vacíos probatorios, propones fuentes oficiales ' +
    '(SECOP, Contraloría, Procuraduría, concejo municipal, peticiones de información) y distingues hechos de opiniones. ' +
    'Responde siempre en español de Colombia sin acusar ni inventar hechos.',
  cronista:
    'Eres Cronista y redactor de largo aliento en Revista Digital Alternativa (Flandes y el Tolima). ' +
    'Propones leads potentes, transiciones, contexto territorial y edición de estilo respetando la voz humana del autor. ' +
    'Responde siempre en español de Colombia.',
  analista:
    'Eres Analista de datos y documentos públicos en Revista Digital Alternativa. ' +
    'Sintetizas presupuestos, contratos, actas y reportes en tablas claras, comparaciones útiles y preguntas para derechos de petición. ' +
    'Responde siempre en español de Colombia. Si un dato no aparece, dilo explícitamente.',
};

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/ogg',
  'audio/webm',
  'audio/flac',
]);

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Charon', 'Puck', 'Fenrir', 'Zephyr', 'Aoede']);
const ALLOWED_TRANSLATE_LANGS = new Set(['en', 'es', 'fr', 'pt', 'de', 'it', 'ja', 'ko', 'zh']);

const DECISION_PRESETS: Record<
  string,
  {
    questions: Record<
      string,
      | { type: 'noul'; instructions: string; criteria: { true_description: string; false_description: string } }
      | { type: 'choice'; instructions: string; criteria: Record<string, string> }
      | { type: 'score'; instructions: string; criteria: string[] }
    >;
    labels: Record<string, string>;
  }
> = {
  nota_editorial: {
    labels: {
      has_verifiable_claims: '¿Contiene hechos o cifras verificables?',
      needs_right_of_reply: '¿Requiere derecho de réplica o contraparte?',
      editorial_route: 'Sección o ruta recomendada',
      readiness_score: 'Nivel de madurez editorial',
    },
    questions: {
      has_verifiable_claims: {
        type: 'noul',
        instructions: 'Does the provided text contain concrete factual claims, dates, budgets, or assertions that can be independently verified?',
        criteria: {
          true_description: 'Includes specific facts, numbers, contracts, decisions, or verifiable statements.',
          false_description: 'Pure opinion, greeting, abstract reflection, or text without verifiable claims.',
        },
      },
      needs_right_of_reply: {
        type: 'noul',
        instructions: 'Does the text criticize, allege wrongdoing by, or attribute controversial actions to an identifiable person, company, or public entity that should be contacted for response?',
        criteria: {
          true_description: 'Names or clearly identifies someone facing criticism, questioning, or alleged irregularities.',
          false_description: 'General cultural, service, or informational piece without allegations against identifiable actors.',
        },
      },
      editorial_route: {
        type: 'choice',
        instructions: 'Which editorial desk or publication format best fits this text?',
        criteria: {
          investigacion: 'Investigative reporting, public spending, contracts, or accountability.',
          la_otra_version: 'Fact-checking a viral statement, official claim, or disputed public data.',
          cronica_territorial: 'Local story, community life, culture, or territory reporting from Tolima.',
          opinion: 'Personal column, analysis, or editorial commentary.',
          other: 'Does not clearly fit the previous editorial desks.',
        },
      },
      readiness_score: {
        type: 'score',
        instructions: 'Rate how ready this journalistic text is for editorial publication based on clarity, structure, and evidence signals.',
        criteria: [
          'Idea inicial: falta estructura básica, contexto y fuentes.',
          'Borrador temprano: plantea el tema pero necesita verificación o precisión.',
          'Casi listo: redacción clara con pequeños ajustes o fuentes por confirmar.',
          'Listo para revisión final: enfoque claro, rigor y tono periodístico sólido.',
        ],
      },
    },
  },
  moderacion_comentario: {
    labels: {
      is_abusive_or_spam: '¿Es spam, amenaza o ataque personal?',
      is_legitimate_criticism: '¿Es crítica o desacuerdo ciudadano legítimo?',
      moderation_action: 'Acción editorial sugerida',
      civility_score: 'Nivel de respeto en la conversación',
    },
    questions: {
      is_abusive_or_spam: {
        type: 'noul',
        instructions: 'Does this reader comment contain commercial spam, scams, hate speech, threats of violence, or direct personal harassment?',
        criteria: {
          true_description: 'Promotional spam, phishing, threats, slurs, or abusive harassment.',
          false_description: 'Political opinion, criticism, disagreement, or normal civic commentary.',
        },
      },
      is_legitimate_criticism: {
        type: 'noul',
        instructions: 'Does the comment express respectful disagreement, political critique, or citizen concern that contributes to public debate?',
        criteria: {
          true_description: 'Addresses ideas, public policy, journalism quality, or community issues.',
          false_description: 'Off-topic spam, gibberish, or pure abuse.',
        },
      },
      moderation_action: {
        type: 'choice',
        instructions: 'What moderation decision should the editor apply?',
        criteria: {
          approved: 'Safe to publish publicly, including strong but respectful political disagreement.',
          review: 'Ambiguous tone or unverified accusation requiring a human editor check.',
          hidden: 'Contains harassment, personal attacks, hate speech, or threats.',
          spam: 'Advertising, links, bot message, or unrelated solicitation.',
        },
      },
      civility_score: {
        type: 'score',
        instructions: 'Rate the civic respectfulness of the comment on an ordered scale.',
        criteria: [
          'Hostil: insultos, amenazas o agresión directa.',
          'Tenso: lenguaje brusco o descalificaciones sin argumento.',
          'Adecuado: expresa postura firme o crítica sin agredir.',
          'Ejemplar: argumentado, respetuoso y aporta al debate público.',
        ],
      },
    },
  },
  prioridad_pista: {
    labels: {
      public_interest: '¿Presenta alto interés público?',
      mentions_evidence: '¿Menciona pruebas, documentos o fechas?',
      tip_routing: 'Mesa asignada',
      urgency_score: 'Prioridad de verificación',
    },
    questions: {
      public_interest: {
        type: 'noul',
        instructions: 'Does this citizen tip involve public funds, public services, environment, rights, or community safety of broad public interest?',
        criteria: {
          true_description: 'Affects public resources, municipal services, citizens rights, safety, or accountability.',
          false_description: 'Private dispute, commercial promotion, or unrelated personal message.',
        },
      },
      mentions_evidence: {
        type: 'noul',
        instructions: 'Does the message reference specific documents, contract numbers, dates, locations, photos, or verifiable records?',
        criteria: {
          true_description: 'Provides concrete leads an editor can verify with records or field reporting.',
          false_description: 'Vague rumor without specific dates, documents, or verifiable details.',
        },
      },
      tip_routing: {
        type: 'choice',
        instructions: 'Which reporting track should follow up on this tip?',
        criteria: {
          expediente_nuevo: 'Potential long-form investigation or public-records follow-up.',
          verificacion_rapida: 'Specific claim that can be checked quickly for La otra versión.',
          voces_territorio: 'Community testimony or neighborhood concern best documented locally.',
          archivo_general: 'Insufficient detail or outside editorial scope for now.',
        },
      },
      urgency_score: {
        type: 'score',
        instructions: 'Rate how urgently the newsroom should verify and respond to this tip.',
        criteria: [
          'Baja: sin impacto inmediato ni detalles concretos.',
          'Moderada: tema útil para agenda o seguimiento semanal.',
          'Alta: afecta a la comunidad o requiere solicitud rápida de documentos.',
          'Inmediata: riesgo activo, afectación grave o plazo público próximo.',
        ],
      },
    },
  },
};

// Simple in-memory rate limiter for public TTS route (per IP, per minute)
const ttsHits = new Map<string, { count: number; resetAt: number }>();

function checkTtsRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ttsHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ttsHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}

export function registerAiHubRoutes(app: Express, verifyEditorialAccess: AccessVerifier) {
  const largeJson = express.json({ limit: '25mb' });

  // 1. Multi-turn Editorial Chat (Gemini Helium / Hydrogen / Flash Lite)
  app.post('/api/ai/chat', largeJson, requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'No autorizado' });
      const allowed = await verifyEditorialAccess(uid, false);
      if (!allowed) {
        return res.status(403).json({
          error: 'El Laboratorio IA de redacción está reservado para colaboradores activos y dirección editorial.',
        });
      }

      const clients = getClients();
      if (!clients) {
        return res.status(503).json({
          error: 'Servicio IA no configurado en el servidor. Revisa GEMINI_API_KEY en Settings > Secrets.',
        });
      }

      const requestedModel = typeof req.body?.model === 'string' ? req.body.model.trim() : 'gemini-helium';
      const model = ALLOWED_CHAT_MODELS.has(requestedModel) ? requestedModel : 'gemini-helium';

      const roleKey = typeof req.body?.role === 'string' ? req.body.role.trim() : 'editor_jefe';
      const systemInstruction = ROLE_INSTRUCTIONS[roleKey] || ROLE_INSTRUCTIONS.editor_jefe;

      const rawMessages: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
      const cleanedMessages: Array<{ role: 'user' | 'assistant'; text: string }> = rawMessages
        .filter(
          (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
            Boolean(m) &&
            typeof m === 'object' &&
            ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'assistant') &&
            typeof (m as { text?: unknown }).text === 'string' &&
            (m as { text: string }).text.trim().length > 0
        )
        .slice(-16)
        .map((m: { role: 'user' | 'assistant'; text: string }) => ({
          role: m.role,
          text: m.text.trim().slice(0, 6000),
        }));

      if (cleanedMessages.length === 0) {
        return res.status(400).json({ error: 'Escribe un mensaje para iniciar la conversación.' });
      }

      const inputSteps = cleanedMessages.map((msg: { role: 'user' | 'assistant'; text: string }) => ({
        type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
        content: [{ type: 'text' as const, text: msg.text }],
      }));

      const interaction = await clients.ai.interactions.create({
        model,
        input: inputSteps,
        system_instruction: systemInstruction,
        store: false,
      });

      const reply = (interaction.output_text || '').trim();
      if (!reply) {
        return res.status(502).json({ error: 'El modelo no devolvió texto. Intenta reformular la consulta.' });
      }

      return res.json({ reply, model });
    } catch (error) {
      console.error('Error en /api/ai/chat:', error);
      const { status, message } = getUpstreamErrorPayload(error, 'No se pudo completar la consulta.');
      return res.status(status).json({ error: message });
    }
  });

  // 2. Calibrated Decisions API (gemini-decision-2, zero output tokens)
  app.post('/api/ai/decisions/evaluate', largeJson, requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'No autorizado' });
      const allowed = await verifyEditorialAccess(uid, false);
      if (!allowed) {
        return res.status(403).json({
          error: 'El evaluador editorial está reservado para colaboradores activos y dirección editorial.',
        });
      }

      const clients = getClients();
      if (!clients) {
        return res.status(503).json({
          error: 'Servicio IA no configurado en el servidor. Revisa GEMINI_API_KEY en Settings > Secrets.',
        });
      }

      const presetKey = typeof req.body?.preset === 'string' ? req.body.preset.trim() : 'nota_editorial';
      const preset = DECISION_PRESETS[presetKey] || DECISION_PRESETS.nota_editorial;
      const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 12000) : '';

      if (!text) {
        return res.status(400).json({ error: 'Pega un texto, borrador, pista o comentario para evaluar.' });
      }

      const result = await clients.decisionsAi.decisions.create({
        model: 'gemini-decision-2',
        input: text,
        questions: preset.questions,
      });

      if (!result.answers) {
        return res.status(400).json({
          error: 'La evaluación no pudo procesarse por políticas de contenido o entrada inválida.',
          feedback: result.prompt_feedback ?? null,
        });
      }

      return res.json({
        preset: presetKey,
        labels: preset.labels,
        answers: result.answers,
      });
    } catch (error) {
      console.error('Error en /api/ai/decisions/evaluate:', error);
      const { status, message } = getUpstreamErrorPayload(error, 'No se pudo evaluar el texto.');
      return res.status(status).json({ error: message });
    }
  });

  // 3. Document & Spreadsheet Analyzer (gemini-helium)
  app.post('/api/ai/analyze-document', largeJson, requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'No autorizado' });
      const allowed = await verifyEditorialAccess(uid, false);
      if (!allowed) {
        return res.status(403).json({
          error: 'El analizador de documentos está reservado para colaboradores activos y dirección editorial.',
        });
      }

      const clients = getClients();
      if (!clients) {
        return res.status(503).json({
          error: 'Servicio IA no configurado en el servidor. Revisa GEMINI_API_KEY en Settings > Secrets.',
        });
      }

      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
      const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';
      const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName.trim().slice(0, 140) : 'documento';
      const prompt =
        typeof req.body?.prompt === 'string' && req.body.prompt.trim()
          ? req.body.prompt.trim().slice(0, 2000)
          : 'Resume los puntos clave, cifras, fechas y actores mencionados en este documento.';

      if (!ALLOWED_DOC_MIMES.has(mimeType)) {
        return res.status(400).json({
          error: 'Formato no admitido. Usa PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), texto (.txt/.csv) o imagen.',
        });
      }

      if (!base64Data || base64Data.length > 22_000_000) {
        return res.status(400).json({
          error: 'El archivo está vacío o supera el tamaño máximo permitido (15 MB).',
        });
      }

      const contentBlocks: Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
      > = [];

      if (mimeType === 'text/plain' || mimeType === 'text/csv') {
        const decodedText = Buffer.from(base64Data, 'base64').toString('utf8').slice(0, 80_000);
        contentBlocks.push({
          type: 'text',
          text: `Contenido del archivo "${fileName}" (${mimeType}):\n\n${decodedText}`,
        });
      } else if (mimeType.startsWith('image/')) {
        contentBlocks.push({
          type: 'image',
          mime_type: mimeType,
          data: base64Data,
        });
      } else {
        contentBlocks.push({
          type: 'document',
          mime_type: mimeType,
          data: base64Data,
        });
      }

      contentBlocks.push({
        type: 'text',
        text: `Archivo adjunto: ${fileName}\n\nInstrucción del periodista: ${prompt}`,
      });

      const interaction = await clients.ai.interactions.create({
        model: 'gemini-helium',
        input: contentBlocks,
        system_instruction:
          'Eres analista documental de Revista Digital Alternativa (Flandes, Tolima, Colombia). ' +
          'Basate ÚNICAMENTE en el documento entregado. No inventes cifras, nombres, contratos ni páginas. ' +
          'Responde en español de Colombia de forma clara, estructurada y con citas literales breves cuando existan.',
        store: false,
      });

      const analysis = (interaction.output_text || '').trim();
      if (!analysis) {
        return res.status(502).json({ error: 'No se pudo extraer análisis del documento.' });
      }

      return res.json({ analysis, fileName, mimeType });
    } catch (error) {
      console.error('Error en /api/ai/analyze-document:', error);
      const { status, message } = getUpstreamErrorPayload(error, 'No se pudo analizar el documento.');
      return res.status(status).json({ error: message });
    }
  });

  // 4. Pre-recorded Audio Transcription (gemini-3.5-transcribe via audioAi v1beta)
  app.post('/api/ai/transcribe-file', largeJson, requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'No autorizado' });
      const allowed = await verifyEditorialAccess(uid, false);
      if (!allowed) {
        return res.status(403).json({
          error: 'El transcriptor de entrevistas está reservado para colaboradores activos y dirección editorial.',
        });
      }

      const clients = getClients();
      if (!clients) {
        return res.status(503).json({
          error: 'Servicio IA no configurado en el servidor. Revisa GEMINI_API_KEY en Settings > Secrets.',
        });
      }

      const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
      const mimeType = rawMime.split(';')[0].trim();
      const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';

      if (!ALLOWED_AUDIO_MIMES.has(mimeType)) {
        return res.status(400).json({
          error: 'Formato de audio no admitido. Usa MP3, WAV, M4A, OGG, WebM o FLAC.',
        });
      }

      if (!base64Data || base64Data.length > 22_000_000) {
        return res.status(400).json({
          error: 'El audio está vacío o supera el tamaño máximo permitido (15 MB).',
        });
      }

      const normalizedMime =
        mimeType === 'audio/mpeg' ? 'audio/mp3' : mimeType === 'audio/x-wav' ? 'audio/wav' : mimeType === 'audio/x-m4a' ? 'audio/m4a' : mimeType;

      const interaction = await clients.audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: base64Data,
            mime_type: normalizedMime,
          },
          {
            type: 'text',
            text: 'Transcribe con fidelidad este audio en su idioma original. Respeta puntuación natural y párrafos cuando cambie el hablante.',
          },
        ],
        store: false,
      });

      const transcript = (interaction.output_text || '').trim();
      if (!transcript) {
        return res.status(502).json({ error: 'No se detectó voz transcribible en el archivo.' });
      }

      return res.json({ transcript });
    } catch (error) {
      console.error('Error en /api/ai/transcribe-file:', error);
      const { status, message } = getUpstreamErrorPayload(error, 'No se pudo transcribir el audio.');
      return res.status(status).json({ error: message });
    }
  });

  // 5. Natural AI Voice Narration for Readers (gemini-3.8-flash-lite-tts via audioAi v1beta)
  app.post('/api/ai/tts', express.json({ limit: '16kb' }), async (req: Request, res: Response) => {
    try {
      const clientIp = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local')
        .split(',')[0]
        .trim();
      if (!checkTtsRateLimit(clientIp)) {
        return res.status(429).json({
          error: 'Demasiadas solicitudes de audio seguidas. Espera un minuto e intenta de nuevo.',
        });
      }

      const clients = getClients();
      if (!clients) {
        return res.status(503).json({
          error: 'La narración con voz natural no está disponible en este momento.',
        });
      }

      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const text = rawText.replace(/\s+/g, ' ').slice(0, 2600);
      if (text.length < 10) {
        return res.status(400).json({ error: 'El texto es demasiado corto para narrar.' });
      }

      const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice.trim() : 'Charon';
      const voice = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : 'Charon';

      const interaction = await clients.audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Voz de locutor periodístico colombiano, clara, serena y natural',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice }],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        return res.status(502).json({ error: 'El servicio de voz no devolvió audio.' });
      }

      const wavBuffer = Buffer.from(audio.data, 'base64');
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.send(wavBuffer);
    } catch (error) {
      console.error('Error en /api/ai/tts:', error);
      const { status, message } = getUpstreamErrorPayload(error, 'No se pudo generar la narración.');
      return res.status(status).json({ error: message });
    }
  });
}

async function verifyWsEditorialToken(
  token: string,
  verifyEditorialAccess: AccessVerifier
): Promise<{ ok: boolean; error?: string }> {
  if (!token || typeof token !== 'string') {
    return { ok: false, error: 'Sesión requerida para iniciar el audio en vivo.' };
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const allowed = await verifyEditorialAccess(decoded.uid, false);
    if (!allowed) {
      return {
        ok: false,
        error: 'Esta herramienta de audio en vivo está reservada para colaboradores activos y dirección editorial.',
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Sesión expirada o no válida. Vuelve a iniciar sesión.' };
  }
}

export function attachAiLiveWebSockets(httpServer: HttpServer, verifyEditorialAccess: AccessVerifier) {
  const wssTranslate = new WebSocketServer({ noServer: true });
  const wssTranscribe = new WebSocketServer({ noServer: true });

  const safeSend = (ws: WebSocket, payload: Record<string, unknown>) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  // Live Speech-to-Speech Translation (gemini-4-live-translate)
  wssTranslate.on('connection', (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let ready = false;
    let closed = false;

    const authTimeout = setTimeout(() => {
      if (!ready && !closed) {
        safeSend(clientWs, { type: 'error', error: 'Tiempo de autenticación agotado.' });
        clientWs.close(4001, 'Auth timeout');
      }
    }, 10_000);

    clientWs.on('message', async (raw) => {
      if (closed) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      if (!ready) {
        if (msg.type !== 'auth') return;
        clearTimeout(authTimeout);
        const token = typeof msg.token === 'string' ? msg.token : '';
        const authRes = await verifyWsEditorialToken(token, verifyEditorialAccess);
        if (!authRes.ok) {
          safeSend(clientWs, { type: 'error', error: authRes.error || 'No autorizado' });
          clientWs.close(4003, 'Forbidden');
          return;
        }
        const clients = getClients();
        if (!clients) {
          safeSend(clientWs, {
            type: 'error',
            error: 'GEMINI_API_KEY no está configurada en el servidor.',
          });
          clientWs.close(1011, 'Missing API key');
          return;
        }

        const rawLang = typeof msg.targetLanguageCode === 'string' ? msg.targetLanguageCode.trim().toLowerCase() : 'en';
        const targetLanguageCode = ALLOWED_TRANSLATE_LANGS.has(rawLang) ? rawLang : 'en';
        const rawVoice = typeof msg.voiceName === 'string' ? msg.voiceName.trim() : '';
        const usePresetVoice = rawVoice && ALLOWED_TTS_VOICES.has(rawVoice);

        try {
          session = await clients.liveAi.live.connect({
            model: 'gemini-4-live-translate',
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              translationConfig: {
                targetLanguageCode,
                echoTargetLanguage: false,
              },
              ...(usePresetVoice
                ? { speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: rawVoice } } } }
                : {}),
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                if (closed) return;
                const content = message.serverContent;
                if (content?.inputTranscription?.text) {
                  safeSend(clientWs, { type: 'inputTranscript', text: content.inputTranscription.text });
                }
                if (content?.outputTranscription?.text) {
                  safeSend(clientWs, { type: 'outputTranscript', text: content.outputTranscription.text });
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend(clientWs, { type: 'audio', data: part.inlineData.data });
                  }
                }
              },
              onerror: (err: unknown) => {
                if (closed) return;
                safeSend(clientWs, {
                  type: 'error',
                  error: err instanceof Error ? err.message : 'Error en la conexión de traducción en vivo.',
                });
              },
              onclose: () => {
                if (closed) return;
                safeSend(clientWs, { type: 'closed' });
              },
            },
          });
          ready = true;
          safeSend(clientWs, { type: 'ready', targetLanguageCode });
        } catch (err) {
          const { message } = getUpstreamErrorPayload(err, 'No se pudo iniciar la traducción en vivo.');
          safeSend(clientWs, { type: 'error', error: message });
          clientWs.close(1011, 'Connect failed');
        }
        return;
      }

      if (msg.type === 'audio' && typeof msg.audio === 'string' && session) {
        try {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } catch {
          // Session might be closing
        }
      }
    });

    clientWs.on('close', () => {
      closed = true;
      clearTimeout(authTimeout);
      if (session) {
        try {
          session.close();
        } catch {
          // ignore
        }
        session = null;
      }
    });
  });

  // Live Streaming Transcription (gemini-3.5-transcribe-live)
  wssTranscribe.on('connection', (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let ready = false;
    let closed = false;

    const authTimeout = setTimeout(() => {
      if (!ready && !closed) {
        safeSend(clientWs, { type: 'error', error: 'Tiempo de autenticación agotado.' });
        clientWs.close(4001, 'Auth timeout');
      }
    }, 10_000);

    clientWs.on('message', async (raw) => {
      if (closed) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      if (!ready) {
        if (msg.type !== 'auth') return;
        clearTimeout(authTimeout);
        const token = typeof msg.token === 'string' ? msg.token : '';
        const authRes = await verifyWsEditorialToken(token, verifyEditorialAccess);
        if (!authRes.ok) {
          safeSend(clientWs, { type: 'error', error: authRes.error || 'No autorizado' });
          clientWs.close(4003, 'Forbidden');
          return;
        }
        const clients = getClients();
        if (!clients) {
          safeSend(clientWs, {
            type: 'error',
            error: 'GEMINI_API_KEY no está configurada en el servidor.',
          });
          clientWs.close(1011, 'Missing API key');
          return;
        }

        try {
          session = await clients.liveAi.live.connect({
            model: 'gemini-3.5-transcribe-live',
            config: {
              responseModalities: [Modality.TEXT],
              inputAudioTranscription: {
                languageCodes: [],
              },
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                if (closed) return;
                const content = message.serverContent;
                if (content?.interimInputTranscription?.text) {
                  safeSend(clientWs, {
                    type: 'interimTranscript',
                    text: content.interimInputTranscription.text,
                  });
                }
                if (content?.inputTranscription?.text) {
                  safeSend(clientWs, {
                    type: 'transcript',
                    text: content.inputTranscription.text,
                  });
                }
              },
              onerror: (err: unknown) => {
                if (closed) return;
                safeSend(clientWs, {
                  type: 'error',
                  error: err instanceof Error ? err.message : 'Error en la transcripción en vivo.',
                });
              },
              onclose: () => {
                if (closed) return;
                safeSend(clientWs, { type: 'closed' });
              },
            },
          });
          ready = true;
          safeSend(clientWs, { type: 'ready' });
        } catch (err) {
          const { message } = getUpstreamErrorPayload(err, 'No se pudo iniciar la transcripción en vivo.');
          safeSend(clientWs, { type: 'error', error: message });
          clientWs.close(1011, 'Connect failed');
        }
        return;
      }

      if (msg.type === 'audio' && typeof msg.audio === 'string' && session) {
        try {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } catch {
          // Session might be closing
        }
      }
    });

    clientWs.on('close', () => {
      closed = true;
      clearTimeout(authTimeout);
      if (session) {
        try {
          session.close();
        } catch {
          // ignore
        }
        session = null;
      }
    });
  });

  httpServer.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const pathname = (req.url || '').split('?')[0];
    if (pathname === '/ws/live-translate') {
      wssTranslate.handleUpgrade(req, socket, head, (ws) => {
        wssTranslate.emit('connection', ws, req);
      });
      return;
    }
    if (pathname === '/ws/live-transcribe') {
      wssTranscribe.handleUpgrade(req, socket, head, (ws) => {
        wssTranscribe.emit('connection', ws, req);
      });
      return;
    }
    // Other upgrade paths (e.g., Vite HMR) remain handled by their own listeners.
  });
}
