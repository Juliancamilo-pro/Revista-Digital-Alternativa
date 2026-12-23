import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  History,
  List,
  ListChecks,
  Pause,
  Printer,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDataSaver } from '../context/DataSaverContext';
import { AudioTrackItem, useMediaPlayer } from '../context/MediaPlayerContext';
import { FontSizeScale, useSite } from '../context/SiteContext';
import { db } from '../lib/firebase';
import { inspectMediaUrl } from '../lib/mediaEmbeds';
import { loadVisitedArticle, saveVisitedArticle } from '../lib/offlineCache';
import { recordReadingProgress } from '../lib/readingHistory';
import {
  buildShareLinks,
  formatDateKey,
  generateId,
  resolveBrandLogoUrl,
  getEmbedUrl,
  parseMediaUrlMeta,
  sanitizeExternalUrl,
  toDate,
} from '../lib/utils';
import { CollaboratorPublic, Post } from '../types/editorial';
import { ArticleBodyBlocks, renderInlineText } from './article/ArticleBodyBlocks';
import { ArticleHeader } from './article/ArticleHeader';
import { ArticleMediaStage } from './article/ArticleMediaStage';
import { ArticleReportModal } from './article/ArticleReportModal';
import { ArticleSelectionToolbar } from './article/ArticleSelectionToolbar';
import { ArticleShareBar } from './article/ArticleShareBar';
import { ArticleCard } from './ArticleCard';
import { AuthorDossierCard } from './AuthorDossierCard';
import { EditorialArticleSkeleton } from './EditorialSkeletons';
import { GalleryLightbox, LightboxSlide } from './media/GalleryLightbox';
import { AnimatePresence, motion } from 'motion/react';
import {
  EDITORIAL_CONTAINER_CLASS,
  EditorialButton,
  EditorialNotice,
  EmptyState,
  SectionHeader,
} from './ui/EditorialPrimitives';
import {
  EDITORIAL_EASE,
  EditorialEditionReveal,
  EditorialReadingBar,
  EditorialStaggerGroup,
  EditorialStaggerItem,
  useEditorialMotionDisabled,
} from './ui/EditorialMotion';

const CommentsSection = lazy(() =>
  import('./CommentsSection').then((m) => ({ default: m.CommentsSection }))
);
const QuoteShareModal = lazy(() =>
  import('./QuoteShareModal').then((m) => ({ default: m.QuoteShareModal }))
);

export const ArticleView: React.FC<{ slug: string }> = ({ slug }) => {
  const {
    publishedPosts,
    myPosts,
    allPostsForAdmin,
    collaborators,
    adminIdentities,
    isAuthorVerified,
    siteConfig,
    fontSize,
    setFontSize,
    readingMode,
    setReadingMode,
    navigate,
    setAuthModalOpen,
  } = useSite();

  const { isDataSaverActive } = useDataSaver();
  const motionDisabled = useEditorialMotionDisabled();
  const { firebaseUser, isAdmin, bookmarks, toggleBookmark } = useAuth();
  const {
    currentTrack,
    isPlaying: globalAudioPlaying,
    currentTime: globalAudioTime,
    duration: globalAudioDuration,
    playbackRate: globalAudioRate,
    volume: globalAudioVolume,
    isMuted: globalAudioMuted,
    playbackError: globalAudioError,
    playTrack,
    togglePlayPause,
    seekTo,
    skipBy,
    setPlaybackRate,
    setVolume,
    toggleMute,
  } = useMediaPlayer();

  const [remotePost, setRemotePost] = useState<Post | null>(null);
  const [loadingRemotePost, setLoadingRemotePost] = useState(false);

  const poolPost = useMemo(() => {
    const pool = [...publishedPosts, ...myPosts, ...allPostsForAdmin];
    const found = pool.find((p) => p.slug === slug || p.id === slug) || null;
    if (!found) return null;
    if (found.status !== 'published' && !isAdmin && found.authorId !== firebaseUser?.uid) {
      return null;
    }
    return found;
  }, [publishedPosts, myPosts, allPostsForAdmin, slug, isAdmin, firebaseUser?.uid]);

  const cachedPost = useMemo(() => {
    if (poolPost) return null;
    const loaded = loadVisitedArticle(slug);
    if (!loaded || loaded.status !== 'published') return null;
    return loaded;
  }, [poolPost, slug]);

  useEffect(() => {
    if (poolPost) {
      setRemotePost(null);
      setLoadingRemotePost(false);
      return;
    }
    let cancelled = false;
    setLoadingRemotePost(true);
    (async () => {
      try {
        const bySlugQ = query(
          collection(db, 'posts'),
          where('slug', '==', slug),
          where('status', '==', 'published'),
          limit(1)
        );
        const snap = await getDocs(bySlugQ);
        if (!cancelled && !snap.empty) {
          setRemotePost(snap.docs[0].data() as Post);
          setLoadingRemotePost(false);
          return;
        }
        const directSnap = await getDoc(doc(db, 'posts', slug));
        if (!cancelled && directSnap.exists()) {
          const data = directSnap.data() as Post;
          if (data.status === 'published') {
            setRemotePost(data);
            setLoadingRemotePost(false);
            return;
          }
        }
      } catch {
        // En modo sin conexión usa automáticamente cachedPost
      }
      if (!cancelled) setLoadingRemotePost(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [poolPost, slug]);

  const post = poolPost || remotePost || cachedPost;

  useEffect(() => {
    if (post && post.status === 'published') {
      saveVisitedArticle(post);
    }
  }, [post]);

  const isLegacyAdminMatch = Boolean(
    post &&
      !collaborators.some((c) => c.uid === post.authorId) &&
      (post.authorName === siteConfig.siteName ||
        post.authorName === adminIdentities.magazine.name ||
        post.authorName === adminIdentities.owner.name)
  );

  const isAdminIdentity = Boolean(
    post &&
      (post.authorIdentityType === 'owner' ||
        post.authorIdentityType === 'magazine' ||
        post.authorProfileId === 'owner' ||
        post.authorProfileId === 'magazine' ||
        isLegacyAdminMatch)
  );

  const adminIdentityKey: 'owner' | 'magazine' =
    post?.authorProfileId === 'magazine' ||
    post?.authorIdentityType === 'magazine' ||
    (isLegacyAdminMatch &&
      (post?.authorName === siteConfig.siteName ||
        post?.authorName === adminIdentities.magazine.name))
      ? 'magazine'
      : 'owner';

  const adminIdentity = useMemo(() => {
    if (!post || !isAdminIdentity) return null;
    return adminIdentities[adminIdentityKey];
  }, [post, isAdminIdentity, adminIdentityKey, adminIdentities]);

  const [fetchedAuthor, setFetchedAuthor] = useState<CollaboratorPublic | null>(null);
  const collabProfile = useMemo(() => {
    if (!post || isAdminIdentity) return null;
    return collaborators.find((c) => c.uid === post.authorId) || fetchedAuthor;
  }, [collaborators, fetchedAuthor, post, isAdminIdentity]);

  useEffect(() => {
    if (!post || isAdminIdentity || collaborators.some((c) => c.uid === post.authorId)) {
      setFetchedAuthor(null);
      return;
    }
    getDoc(doc(db, 'collaborators_public', post.authorId))
      .then((snap) => {
        if (snap.exists()) {
          setFetchedAuthor(snap.data() as CollaboratorPublic);
        }
      })
      .catch(() => undefined);
  }, [post?.authorId, isAdminIdentity, collaborators]);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [standaloneLightbox, setStandaloneLightbox] = useState<LightboxSlide | null>(null);
  const [infographicOpen, setInfographicOpen] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(true);
  const [videoStartSec, setVideoStartSec] = useState<number | undefined>(undefined);
  const [quoteShare, setQuoteShare] = useState<{ text: string; author?: string } | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const articleBodyRef = useRef<HTMLDivElement | null>(null);

  // Speech synthesis state
  const [speechStatus, setSpeechStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [speechRate, setSpeechRate] = useState(1);
  const [citationCopied, setCitationCopied] = useState(false);
  const [ttsOpen, setTtsOpen] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsVoice, setTtsVoice] = useState<'Charon' | 'Kore' | 'Zephyr'>('Charon');
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const viewLoggedRef = useRef<string | null>(null);
  const enteredAtRef = useRef<number>(Date.now());
  const lastRecordedPctRef = useRef<number>(-1);

  useEffect(() => {
    return () => {
      if (ttsAudioUrl) {
        URL.revokeObjectURL(ttsAudioUrl);
      }
    };
  }, [ttsAudioUrl]);

  useEffect(() => {
    setInfographicOpen(false);
    setLightboxIdx(null);
    setStandaloneLightbox(null);
    setTranscriptOpen(false);
    setVideoStartSec(undefined);
    setTtsOpen(false);
    setTtsError(null);
    setTtsAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    lastRecordedPctRef.current = -1;
  }, [post?.id]);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100))));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Guardar progreso de lectura en el historial local sin saturar localStorage
  useEffect(() => {
    if (!post || post.status !== 'published') return;
    const prev = lastRecordedPctRef.current;
    if (prev === -1 || scrollProgress >= prev + 5 || (scrollProgress >= 95 && prev < 95)) {
      lastRecordedPctRef.current = Math.max(prev, scrollProgress);
      recordReadingProgress(post, scrollProgress);
    }
  }, [post, scrollProgress]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setReadingMode(false);
    };
  }, [setReadingMode]);

  // Meta SEO, Canonical y JSON-LD NewsArticle
  useEffect(() => {
    if (!post) return;
    const prevTitle = document.title;
    document.title = `${post.title} – ${siteConfig.siteName}`;
    const desc = post.seoDescription || post.subtitle || siteConfig.tagline || siteConfig.siteName;
    const cleanCover = post.coverImage
      ? sanitizeExternalUrl(parseMediaUrlMeta(post.coverImage).cleanUrl)
      : '';
    const canonicalUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/articulo/${post.slug}` : '';

    const updates: Array<[string, string]> = [
      ['meta[name="description"]', desc],
      ['meta[property="og:title"]', `${post.title} – ${siteConfig.siteName}`],
      ['meta[property="og:description"]', desc],
      ['meta[name="twitter:title"]', `${post.title} – ${siteConfig.siteName}`],
      ['meta[name="twitter:description"]', desc],
    ];
    if (canonicalUrl) updates.push(['meta[property="og:url"]', canonicalUrl]);
    if (cleanCover) {
      updates.push(['meta[property="og:image"]', cleanCover]);
      updates.push(['meta[name="twitter:image"]', cleanCover]);
    }

    const prevValues = updates.map(([selector, value]) => {
      const el = document.querySelector(selector);
      const prev = el?.getAttribute('content') || '';
      if (el) el.setAttribute('content', value);
      return { el, prev };
    });

    // Canonical link
    let createdCanonical = false;
    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const prevCanonicalHref = canonicalEl?.getAttribute('href') || '';
    if (canonicalUrl) {
      if (!canonicalEl) {
        canonicalEl = document.createElement('link');
        canonicalEl.rel = 'canonical';
        document.head.appendChild(canonicalEl);
        createdCanonical = true;
      }
      canonicalEl.href = canonicalUrl;
    }

    // Dynamic JSON-LD NewsArticle
    const ldScript = document.createElement('script');
    ldScript.type = 'application/ld+json';
    ldScript.id = 'article-news-jsonld';
    const publishedIso = toDate(post.publishedAt || post.createdAt).toISOString();
    const modifiedIso = toDate(post.updatedAt || post.publishedAt || post.createdAt).toISOString();
    ldScript.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: post.title,
      description: desc,
      datePublished: publishedIso,
      dateModified: modifiedIso,
      ...(cleanCover ? { image: [cleanCover] } : {}),
      mainEntityOfPage: canonicalUrl || undefined,
      author: {
        '@type': 'Person',
        name: post.authorName,
      },
      publisher: {
        '@type': 'Organization',
        name: siteConfig.siteName,
      },
      articleSection: post.categoryName,
      inLanguage: 'es-CO',
    });
    document.head.appendChild(ldScript);

    return () => {
      document.title = prevTitle;
      prevValues.forEach(({ el, prev }) => {
        if (el) el.setAttribute('content', prev);
      });
      if (createdCanonical && canonicalEl?.parentNode) {
        canonicalEl.parentNode.removeChild(canonicalEl);
      } else if (canonicalEl && prevCanonicalHref) {
        canonicalEl.href = prevCanonicalHref;
      }
      if (ldScript.parentNode) {
        ldScript.parentNode.removeChild(ldScript);
      }
    };
  }, [
    post?.id,
    post?.slug,
    post?.title,
    post?.seoDescription,
    post?.subtitle,
    post?.coverImage,
    post?.authorName,
    post?.categoryName,
    siteConfig.siteName,
    siteConfig.tagline,
  ]);

  useEffect(() => {
    if (!post || post.status !== 'published') return;
    enteredAtRef.current = Date.now();
    if (viewLoggedRef.current !== post.id) {
      viewLoggedRef.current = post.id;
      const key = `viewed_${post.id}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        updateDoc(doc(db, 'posts', post.id), {
          viewCount: increment(1),
        }).catch(() => undefined);
      }
    }

    return () => {
      const durationSec = Math.min(7200, Math.max(1, Math.round((Date.now() - enteredAtRef.current) / 1000)));
      const eventId = generateId('evt');
      const refHost = document.referrer
        ? (() => {
            try {
              return new URL(document.referrer).hostname;
            } catch {
              return 'directo';
            }
          })()
        : 'directo';
      setDoc(doc(db, 'analytics_events', eventId), {
        id: eventId,
        postId: post.id,
        categoryId: post.categoryId,
        authorId: post.authorId,
        contentType: post.type,
        readDurationSec: durationSec,
        referrerSource: refHost.slice(0, 80),
        dateKey: formatDateKey(),
        createdAt: serverTimestamp(),
      }).catch(() => undefined);
    };
  }, [post?.id]);

  const seriesEpisodes = useMemo(() => {
    if (!post?.seriesId) return [];
    return publishedPosts
      .filter((p) => p.seriesId === post.seriesId)
      .sort((a, b) => {
        const epA = (a.seasonNumber || 1) * 10000 + (a.episodeNumber || 999);
        const epB = (b.seasonNumber || 1) * 10000 + (b.episodeNumber || 999);
        if (epA !== epB) return epA - epB;
        return toDate(a.publishedAt || a.createdAt).getTime() - toDate(b.publishedAt || b.createdAt).getTime();
      });
  }, [publishedPosts, post?.seriesId]);

  const seriesAudioQueue: AudioTrackItem[] = useMemo(() => {
    return seriesEpisodes
      .filter((p) => {
        if (p.type !== 'audio' || !p.mediaUrl) return false;
        const info = getEmbedUrl(p.mediaUrl);
        return info.kind === 'audio' || info.kind === 'link';
      })
      .map((p) => ({
        postId: p.id,
        title: p.title,
        slug: p.slug,
        authorName: p.authorName,
        mediaUrl: sanitizeExternalUrl(p.mediaUrl || ''),
        coverImage: p.coverImage,
        seasonNumber: p.seasonNumber,
        episodeNumber: p.episodeNumber,
      }))
      .filter((t) => Boolean(t.mediaUrl));
  }, [seriesEpisodes]);

  if (!post && loadingRemotePost) {
    return <EditorialArticleSkeleton />;
  }

  if (!post) {
    return (
      <main className={`${EDITORIAL_CONTAINER_CLASS} py-14 sm:py-24`}>
        <div className="max-w-xl mx-auto">
          <EmptyState
            icon={<FileText className="w-6 h-6" />}
            kicker="Archivo editorial"
            title="Publicación no encontrada"
            description="El artículo que buscas no existe o fue retirado de la edición pública."
            action={<EditorialButton onClick={() => navigate('/')}>Volver a la portada</EditorialButton>}
          />
        </div>
      </main>
    );
  }

  const isSaved = bookmarks.some((b) => b.postId === post.id);
  const articleUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareLinks = buildShareLinks(post.title, articleUrl);

  const pubDateMs = toDate(post.publishedAt || post.createdAt).getTime();
  const updDateMs = post.updatedAt ? toDate(post.updatedAt).getTime() : 0;
  const wasSignificantlyUpdated = updDateMs > pubDateMs + 5 * 60 * 1000;

  const fontSizeClass: Record<FontSizeScale, string> = {
    sm: 'text-[16px] leading-[1.7]',
    md: 'text-[18px] sm:text-[19px] leading-[1.78]',
    lg: 'text-[21px] leading-[1.82]',
    xl: 'text-[23px] leading-[1.86]',
  };

  const handleToggleSpeech = () => {
    if (!('speechSynthesis' in window)) return;
    if (speechStatus === 'playing') {
      window.speechSynthesis.pause();
      setSpeechStatus('paused');
      return;
    }
    if (speechStatus === 'paused') {
      window.speechSynthesis.resume();
      setSpeechStatus('playing');
      return;
    }

    window.speechSynthesis.cancel();
    const fullText = [
      post.title,
      post.subtitle || '',
      post.summary30s || '',
      ...(post.keyPoints || []),
      ...post.blocks
        .filter(
          (b) =>
            b.type === 'paragraph' ||
            b.type === 'heading' ||
            b.type === 'quote' ||
            b.type === 'speaker_quote' ||
            b.type === 'callout' ||
            b.type === 'context_box' ||
            b.type === 'list' ||
            b.type === 'other_version'
        )
        .map((b) => {
          if (b.type === 'list') return (b.listItems || []).join('. ');
          if (b.type === 'callout' || b.type === 'context_box') return `${b.calloutTitle || ''}. ${b.text || ''}`;
          if (b.type === 'other_version') {
            const verdictSpeech =
              b.ovVerdict === 'false'
                ? 'Falsa'
                : b.ovVerdict === 'true'
                ? 'Cierta'
                : 'Sin confirmar';
            return [
              `La otra versión. Calificación: ${verdictSpeech}`,
              b.ovSaid ? `Lo que se dijo: ${b.ovSaid}` : '',
              b.ovFound ? `Lo que encontramos: ${b.ovFound}` : '',
              b.ovResponse ? `Respuesta del señalado: ${b.ovResponse}` : '',
            ]
              .filter(Boolean)
              .join('. ');
          }
          return b.text || '';
        }),
    ]
      .filter(Boolean)
      .join('. ')
      .replace(/\*\*/g, '')
      .replace(/\*/g, '');

    const utterance = new SpeechSynthesisUtterance(fullText);
    const voices = window.speechSynthesis.getVoices();
    const esVoice = voices.find((v) => v.lang.startsWith('es'));
    if (esVoice) utterance.voice = esVoice;
    utterance.lang = esVoice?.lang || 'es-CO';
    utterance.rate = speechRate;
    utterance.onend = () => setSpeechStatus('idle');
    utterance.onerror = () => setSpeechStatus('idle');
    window.speechSynthesis.speak(utterance);
    setSpeechStatus('playing');
  };

  const handleStopSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechStatus('idle');
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(articleUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyCitation = async () => {
    try {
      const d = toDate(post.publishedAt || post.createdAt);
      const formattedDate = new Intl.DateTimeFormat('es-CO', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(d);
      const citation = `${resolvedAuthorName}. (${formattedDate}). ${post.title}. ${siteConfig.siteName} (Flandes, Tolima). ${articleUrl}`;
      await navigator.clipboard.writeText(citation);
      setCitationCopied(true);
      setTimeout(() => setCitationCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleGenerateNaturalVoice = async () => {
    if (ttsLoading) return;
    setTtsError(null);
    setTtsLoading(true);
    try {
      const excerpt = [
        post.title,
        post.subtitle || '',
        post.summary30s || '',
        ...(post.keyPoints || []).slice(0, 4),
        ...post.blocks
          .filter((b) => b.type === 'paragraph' && b.text)
          .slice(0, 4)
          .map((b) => b.text || ''),
      ]
        .filter(Boolean)
        .join('. ')
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .slice(0, 2400);

      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: excerpt, voice: ttsVoice }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'No se pudo generar la narración en este momento.');
      }
      const wavBlob = await res.blob();
      const nextUrl = URL.createObjectURL(wavBlob);
      setTtsAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } catch (err) {
      setTtsError(err instanceof Error ? err.message : 'No se pudo generar el audio.');
    } finally {
      setTtsLoading(false);
    }
  };

  const handleBookmarkClick = async () => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await toggleBookmark(post);
    } catch {
      // Logged in AuthContext
    }
  };

  const relatedPosts = publishedPosts
    .filter((p) => p.id !== post.id && (p.categoryId === post.categoryId || p.tags.some((t) => post.tags.includes(t))))
    .slice(0, 3);

  const footnotes = post.blocks.filter((b) => b.type === 'footnote');
  const bodyBlocks = post.blocks.filter((b) => b.type !== 'footnote');
  const headings = bodyBlocks.filter((b) => b.type === 'heading' && b.text?.trim());
  const shouldShowToc = Boolean(post.showTableOfContents) && headings.length > 0;

  const mediaInspected = post.mediaUrl
    ? inspectMediaUrl(post.mediaUrl, post.type === 'audio' ? 'audio' : 'video', videoStartSec)
    : null;
  const authorTargetId = isAdminIdentity ? adminIdentityKey : post.authorId;

  const verified = isAuthorVerified(
    authorTargetId,
    post.authorIdentityType,
    post.authorVerified,
    post.authorName
  );

  const resolvedAuthorName = isAdminIdentity
    ? adminIdentity?.name || post.authorName
    : collabProfile?.name || post.authorName;
  const resolvedAuthorAvatar = isAdminIdentity
    ? adminIdentity?.avatarUrl || post.authorAvatar || resolveBrandLogoUrl(siteConfig.logoUrl)
    : collabProfile?.showAvatar === true
    ? collabProfile.avatarUrl || post.authorAvatar
    : undefined;

  const customAccentStyle =
    post.accentColor && /^#[0-9a-fA-F]{3,8}$/.test(post.accentColor)
      ? ({
          '--editorial-primary': post.accentColor,
          '--editorial-accent': post.accentColor,
        } as React.CSSProperties)
      : undefined;

  const isThisAudioPlaying = Boolean(
    currentTrack && currentTrack.postId === post.id && globalAudioPlaying
  );
  const isThisAudioLoaded = Boolean(currentTrack && currentTrack.postId === post.id);
  const currentAudioUrl = sanitizeExternalUrl(
    mediaInspected?.kind === 'audio' ? mediaInspected.src : post.mediaUrl || ''
  );

  const handlePlayCurrentEpisode = (seekSeconds?: number) => {
    if (!currentAudioUrl) return;
    const track: AudioTrackItem = {
      postId: post.id,
      title: post.title,
      slug: post.slug,
      authorName: resolvedAuthorName,
      mediaUrl: currentAudioUrl,
      coverImage: post.coverImage,
      seasonNumber: post.seasonNumber,
      episodeNumber: post.episodeNumber,
    };
    const nextQueue = seriesAudioQueue.some((t) => t.postId === post.id)
      ? seriesAudioQueue
      : [track];
    if (typeof seekSeconds === 'number') {
      if (!isThisAudioLoaded) {
        playTrack(track, nextQueue);
        setTimeout(() => seekTo(seekSeconds), 200);
      } else {
        seekTo(seekSeconds);
        if (!globalAudioPlaying) togglePlayPause();
      }
      return;
    }
    playTrack(track, nextQueue);
  };

  const handleSeekVideoChapter = (sec: number) => {
    if (mediaInspected?.kind === 'video' && videoRef.current) {
      videoRef.current.currentTime = sec;
      videoRef.current.play().catch(() => undefined);
    } else {
      setVideoStartSec(sec);
    }
  };

  const scrollToFootnote = (num: string | number) => {
    const el = document.getElementById(`nota-${num}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const remainingReadMinutes = Math.max(
    1,
    Math.ceil((post.readTimeMinutes || 4) * (1 - scrollProgress / 100))
  );
  const remainingLabel =
    scrollProgress >= 95 ? 'Lectura completada' : `Quedan ~${remainingReadMinutes} min`;

  return (
    <article className="relative animate-[fade-up-enter_0.3s_ease-out]" style={customAccentStyle}>
      {/* Barra fija de progreso de lectura (solo compositor: scaleX) */}
      <div className="print-hidden">
        <EditorialReadingBar />
      </div>
      <span className="sr-only" role="progressbar" aria-valuenow={scrollProgress} aria-valuemin={0} aria-valuemax={100}>
        Progreso de lectura: {scrollProgress}%
      </span>

      {/* Barra de salida de modo lectura */}
      {readingMode && (
        <div className="print-hidden sticky top-0 z-40 border-b border-[var(--editorial-border)] bg-[var(--editorial-paper)]/96 backdrop-blur-md">
          <div className={`${EDITORIAL_CONTAINER_CLASS} py-2.5 flex items-center justify-between gap-3`}>
            <span className="font-display text-xs uppercase tracking-widest text-[var(--editorial-muted)] font-tabular">
              Modo lectura · {scrollProgress}% · {remainingLabel}
            </span>
            <EditorialButton variant="secondary" size="sm" onClick={() => setReadingMode(false)}>
              Salir del modo lectura
            </EditorialButton>
          </div>
        </div>
      )}

      <div className={`${EDITORIAL_CONTAINER_CLASS} pt-7 pb-16`}>
        {!readingMode && (
          <button
            type="button"
            onClick={() => navigate('/')}
            className="print-hidden inline-flex items-center gap-1.5 min-h-[36px] text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] mb-6 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Volver a portada</span>
          </button>
        )}

        {post.status !== 'published' && (
          <EditorialNotice tone="warning" className="mb-6">
            <p className="font-display font-extrabold uppercase tracking-wider">
              Vista previa privada · Estado:{' '}
              {post.status === 'in_review'
                ? 'En revisión'
                : post.status === 'scheduled'
                ? 'Programada'
                : post.status === 'unpublished'
                ? 'Despublicada'
                : 'Borrador'}
            </p>
            <p className="mt-1">
              Esta publicación no es visible para lectores externos mientras permanezca fuera de edición pública.
            </p>
          </EditorialNotice>
        )}

        <ArticleHeader
          post={post}
          resolvedAuthorName={resolvedAuthorName}
          resolvedAuthorAvatar={resolvedAuthorAvatar}
          authorTargetId={authorTargetId}
          verified={verified}
          wasSignificantlyUpdated={wasSignificantlyUpdated}
          fontSize={fontSize}
          setFontSize={setFontSize}
          readingMode={readingMode}
          setReadingMode={setReadingMode}
          isSaved={isSaved}
          onBookmarkClick={handleBookmarkClick}
          speechStatus={speechStatus}
          speechRate={speechRate}
          setSpeechRate={setSpeechRate}
          onToggleSpeech={handleToggleSpeech}
          onStopSpeech={handleStopSpeech}
          onNavigate={navigate}
          onOpenInfographic={() => setInfographicOpen(true)}
        />

        <ArticleMediaStage
          post={post}
          mediaInspected={mediaInspected}
          videoStartSec={videoStartSec}
          isDataSaverActive={isDataSaverActive}
          onVideoElementReady={(el) => {
            videoRef.current = el;
          }}
          onSeekVideoChapter={handleSeekVideoChapter}
          transcriptOpen={transcriptOpen}
          setTranscriptOpen={setTranscriptOpen}
          isThisAudioPlaying={isThisAudioPlaying}
          isThisAudioLoaded={isThisAudioLoaded}
          currentAudioUrl={currentAudioUrl}
          globalAudioRate={globalAudioRate}
          globalAudioVolume={globalAudioVolume}
          globalAudioMuted={globalAudioMuted}
          globalAudioTime={globalAudioTime}
          globalAudioDuration={globalAudioDuration}
          globalAudioError={globalAudioError ? 'No se pudo reproducir el audio desde el enlace indicado.' : null}
          onPlayCurrentEpisode={handlePlayCurrentEpisode}
          onSkipBy={skipBy}
          onSetPlaybackRate={setPlaybackRate}
          onToggleMute={toggleMute}
          onSetVolume={setVolume}
          onSeekTo={seekTo}
          seriesEpisodes={seriesEpisodes}
          seriesAudioQueue={seriesAudioQueue}
          onNavigate={navigate}
          onOpenGalleryIndex={(idx) => setLightboxIdx(idx)}
        />

        {/* Retícula de lectura: riel lateral discreto en escritorio + columna editorial 68ch */}
        <div className={`mt-10 ${readingMode ? '' : 'lg:grid lg:grid-cols-12 lg:gap-8'}`}>
          {!readingMode && (
            <aside className="print-hidden hidden lg:block lg:col-span-2">
              <div className="sticky top-24 space-y-1.5 rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3">
                <div className="px-1 pb-2 mb-1 border-b border-[var(--editorial-border)] space-y-1">
                  <div className="flex items-center justify-between font-display text-[10px] font-bold uppercase tracking-widest text-[var(--editorial-muted)] font-tabular">
                    <span>Lectura</span>
                    <span className="text-[var(--editorial-ink)]">{scrollProgress}%</span>
                  </div>
                  <div className="h-[3px] w-full bg-[var(--editorial-border)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--editorial-primary)] transition-all duration-150"
                      style={{ width: `${scrollProgress}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-tabular text-[var(--editorial-muted)]">
                    {remainingLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleBookmarkClick}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    isSaved
                      ? 'bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)]'
                      : 'hover:bg-[var(--editorial-surface-subtle)] text-[var(--editorial-ink)]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5 shrink-0" fill={isSaved ? 'currentColor' : 'none'} />
                  <span>{isSaved ? 'Guardado' : 'Guardar'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider hover:bg-[var(--editorial-surface-subtle)] text-[var(--editorial-ink)] cursor-pointer transition-colors"
                >
                  {speechStatus === 'playing' ? (
                    <Pause className="w-3.5 h-3.5 shrink-0 text-[var(--editorial-primary)]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{speechStatus === 'playing' ? 'Pausar' : 'Escuchar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReadingMode(true)}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider hover:bg-[var(--editorial-surface-subtle)] text-[var(--editorial-ink)] cursor-pointer transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Enfoque</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider hover:bg-[var(--editorial-surface-subtle)] text-[var(--editorial-ink)] cursor-pointer transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>Imprimir / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider hover:bg-[var(--editorial-surface-subtle)] text-[var(--editorial-ink)] cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                  <span>{copied ? 'Copiado' : 'Enlace'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyCitation}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider hover:bg-[var(--editorial-surface-subtle)] text-[var(--editorial-ink)] cursor-pointer transition-colors"
                >
                  {citationCopied ? <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" /> : <BookMarked className="w-3.5 h-3.5 shrink-0" />}
                  <span>{citationCopied ? 'Cita copiada' : 'Citar APA'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider hover:text-red-600 text-[var(--editorial-muted)] cursor-pointer transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Denunciar</span>
                </button>
              </div>
            </aside>
          )}

          <div className={readingMode ? 'max-w-[65ch] mx-auto w-full' : 'lg:col-span-8 lg:col-start-3 max-w-[65ch] mx-auto w-full'}>
            {/* Narración con voz natural (IA) opcional */}
            <div className="print-hidden mb-6 rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-surface)] px-4 py-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTtsOpen((v) => !v)}
                  className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.08em] text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
                >
                  <Volume2 className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
                  <span>Resumen hablado con voz natural</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCitation}
                    className="lg:hidden inline-flex items-center gap-1 text-[11px] font-display font-semibold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] cursor-pointer"
                  >
                    {citationCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <BookMarked className="w-3.5 h-3.5" />}
                    <span>{citationCopied ? 'Cita copiada' : 'Citar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTtsOpen((v) => !v)}
                    className="text-[11px] font-display font-bold uppercase tracking-wider text-[var(--editorial-primary)] cursor-pointer"
                  >
                    {ttsOpen ? 'Ocultar' : 'Abrir'}
                  </button>
                </div>
              </div>
              {ttsOpen && (
                <div className="pt-2 border-t border-[var(--editorial-border)] space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Seleccionar voz de lectura"
                      value={ttsVoice}
                      onChange={(e) => setTtsVoice(e.target.value as 'Charon' | 'Kore' | 'Zephyr')}
                      className="h-9 px-3 rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] text-xs font-display font-semibold text-[var(--editorial-ink)]"
                    >
                      <option value="Charon">Voz Charon (serena)</option>
                      <option value="Kore">Voz Kore (clara)</option>
                      <option value="Zephyr">Voz Zephyr (cálida)</option>
                    </select>
                    <EditorialButton
                      size="sm"
                      variant="ink"
                      loading={ttsLoading}
                      onClick={() => void handleGenerateNaturalVoice()}
                    >
                      {ttsAudioUrl ? 'Regenerar audio' : 'Generar audio'}
                    </EditorialButton>
                  </div>
                  {ttsError && <EditorialNotice tone="error">{ttsError}</EditorialNotice>}
                  {ttsAudioUrl && (
                    <audio controls src={ttsAudioUrl} className="w-full h-10" aria-label="Narración de audio del artículo" />
                  )}
                </div>
              )}
            </div>

            {/* Puntos clave */}
            {post.keyPoints && post.keyPoints.length > 0 && (
              <aside className="mb-8 rounded-md editorial-double-rule-crimson border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 space-y-2.5">
                <h2 className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
                  <ListChecks className="w-4 h-4" aria-hidden="true" />
                  <span>Puntos clave</span>
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-[var(--editorial-ink)]/90 leading-relaxed marker:text-[var(--editorial-primary)]">
                  {post.keyPoints.map((kp, i) => (
                    <li key={i}>{renderInlineText(kp)}</li>
                  ))}
                </ul>
              </aside>
            )}

            {/* Tabla de contenidos */}
            {shouldShowToc && (
              <nav
                aria-label="Tabla de contenidos"
                className="print-hidden mb-8 rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 space-y-2.5"
              >
                <p className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
                  <List className="w-4 h-4" aria-hidden="true" />
                  <span>Tabla de contenidos</span>
                </p>
                <ol className="space-y-1 text-sm">
                  {headings.map((hd) => (
                    <li key={hd.id} className={hd.level === 4 ? 'pl-8' : hd.level === 3 ? 'pl-4' : ''}>
                      <a
                        href={`#sec-${hd.id}`}
                        className="text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] hover:underline transition-colors"
                      >
                        {hd.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {/* Cuerpo del artículo */}
            <div
              ref={articleBodyRef}
              className={`space-y-6 font-editorial text-[var(--editorial-ink)] ${fontSizeClass[fontSize]}`}
            >
              <ArticleBodyBlocks
                postId={post.id}
                blocks={bodyBlocks}
                paragraphIndent={post.paragraphIndent}
                resolvedAuthorName={resolvedAuthorName}
                isDataSaverActive={isDataSaverActive}
                onQuoteShare={(payload) => setQuoteShare(payload)}
                onImageClick={(slide) => setStandaloneLightbox(slide)}
              />

              {footnotes.length > 0 && (
                <aside className="mt-10 pt-6 border-t border-[var(--editorial-border)] space-y-2 text-sm text-[var(--editorial-muted)]">
                  <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-ink)]">
                    Notas al pie y aclaraciones
                  </h3>
                  {footnotes.map((fn, i) => {
                    const num = fn.footnoteNumber || i + 1;
                    return (
                      <p key={fn.id} id={`nota-${num}`} className="leading-relaxed scroll-mt-24">
                        <button
                          type="button"
                          onClick={() => scrollToFootnote(num)}
                          className="font-tabular font-bold text-[var(--editorial-primary)] mr-2 cursor-pointer hover:underline"
                        >
                          [{num}]
                        </button>
                        {fn.text}
                      </p>
                    );
                  })}
                </aside>
              )}
            </div>

            {/* Glosario editorial interactivo */}
            {post.glossaryTerms && post.glossaryTerms.length > 0 && (
              <section className="mt-8 rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 space-y-3">
                <button
                  type="button"
                  onClick={() => setGlossaryOpen((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-[var(--editorial-primary)]">
                    <BookMarked className="w-4 h-4" aria-hidden="true" />
                    <span>Glosario de términos clave ({post.glossaryTerms.length})</span>
                  </span>
                  {glossaryOpen ? (
                    <ChevronUp className="w-4 h-4 text-[var(--editorial-muted)]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[var(--editorial-muted)]" />
                  )}
                </button>
                <AnimatePresence initial={false}>
                  {glossaryOpen && (
                    <motion.dl
                      initial={motionDisabled ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={motionDisabled ? undefined : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 overflow-hidden"
                    >
                      {post.glossaryTerms.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3 space-y-1"
                        >
                          <dt className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)]">
                            {item.term}
                          </dt>
                          <dd className="text-xs leading-relaxed text-[var(--editorial-muted)]">
                            {item.definition}
                          </dd>
                        </div>
                      ))}
                    </motion.dl>
                  )}
                </AnimatePresence>
              </section>
            )}

            {/* Fuentes consultadas */}
            {post.sources && post.sources.length > 0 && (
              <section className="mt-8 rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 space-y-2.5">
                <h3 className="font-display text-xs font-extrabold uppercase tracking-widest text-[var(--editorial-primary)]">
                  Fuentes consultadas
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {post.sources.map((src, idx) => {
                    const safeUrl = sanitizeExternalUrl(src.url || '');
                    return (
                      <li key={idx} className="flex items-start justify-between gap-3">
                        <span className="text-[var(--editorial-ink)]/90">• {src.label}</span>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-display font-bold uppercase text-[var(--editorial-primary)] hover:underline shrink-0"
                          >
                            Consultar <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Historial de correcciones */}
            {post.corrections && post.corrections.length > 0 && (
              <section className="mt-8 rounded-md border border-amber-500/40 bg-amber-500/10 p-5 space-y-3">
                <h3 className="font-display text-xs font-bold uppercase tracking-widest text-amber-800 dark:text-amber-300 flex items-center gap-2">
                  <History className="w-4 h-4" aria-hidden="true" />
                  <span>Historial de correcciones y actualizaciones</span>
                </h3>
                <ul className="space-y-2.5 text-sm divide-y divide-amber-500/20">
                  {post.corrections.map((c, idx) => (
                    <li key={idx} className="pt-2.5 first:pt-0 space-y-0.5">
                      <p className="text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
                        {c.date} · {c.editorName}
                      </p>
                      <p className="text-[var(--editorial-ink)] leading-relaxed">{c.note}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <ArticleShareBar
              post={post}
              siteName={siteConfig.siteName}
              authorName={resolvedAuthorName}
              articleUrl={articleUrl}
              shareLinks={shareLinks}
              copied={copied}
              onCopyLink={handleCopyLink}
              onQuoteShare={() =>
                setQuoteShare({
                  text: post.subtitle || post.title,
                  author: resolvedAuthorName,
                })
              }
              onOpenReport={() => setReportOpen(true)}
              onNavigate={navigate}
            />

            {/* Ficha del autor */}
            <div className="mt-8 space-y-3">
              <AuthorDossierCard
                profile={isAdminIdentity ? adminIdentity : collabProfile}
                isAdminIdentity={isAdminIdentity}
                fallbackName={post.authorName}
                verified={verified}
                variant="compact"
                onNavigateProfile={() => navigate(`/colaborador/${authorTargetId}`)}
              />
              {siteConfig.authorLiabilityNotice && (
                <p className="text-xs text-[var(--editorial-muted)] px-1">{siteConfig.authorLiabilityNotice}</p>
              )}
            </div>

            {/* Comentarios */}
            <div>
              {post.commentsEnabled === false ? (
                <p className="mt-10 pt-6 border-t border-[var(--editorial-border)] text-sm text-[var(--editorial-muted)] text-center">
                  Los comentarios están deshabilitados para esta publicación.
                </p>
              ) : (
                <Suspense
                  fallback={
                    <div className="mt-10 pt-6 border-t border-[var(--editorial-border)] text-xs text-[var(--editorial-muted)]">
                      Cargando conversación...
                    </div>
                  }
                >
                  <CommentsSection post={post} />
                </Suspense>
              )}
            </div>
          </div>
        </div>

        {/* Artículos relacionados */}
        {relatedPosts.length > 0 && (
          <EditorialEditionReveal className="mt-14 pt-10 border-t-2 border-[var(--editorial-ink)]/80 space-y-6">
            <SectionHeader kicker="Sigue leyendo" title="Artículos relacionados" />
            <EditorialStaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {relatedPosts.map((rp) => (
                <EditorialStaggerItem key={rp.id}>
                  <ArticleCard post={rp} />
                </EditorialStaggerItem>
              ))}
            </EditorialStaggerGroup>
          </EditorialEditionReveal>
        )}
      </div>

      {/* Lightbox unificado */}
      <GalleryLightbox
        isOpen={Boolean(
          (infographicOpen && post.coverImage) ||
            (lightboxIdx !== null && post.galleryItems && post.galleryItems.length > 0) ||
            standaloneLightbox
        )}
        initialIndex={infographicOpen || standaloneLightbox ? 0 : lightboxIdx || 0}
        items={
          infographicOpen && post.coverImage
            ? [
                {
                  id: `${post.id}_infographic`,
                  url: post.coverImage,
                  alt: post.coverAlt || post.title,
                  caption: post.title,
                  credit: post.coverCredit,
                },
              ]
            : standaloneLightbox
            ? [standaloneLightbox]
            : (post.galleryItems || []).map((g) => ({
                id: g.id,
                url: g.url,
                alt: g.alt || g.caption,
                caption: g.caption,
                credit: g.credit,
              }))
        }
        onClose={() => {
          setInfographicOpen(false);
          setLightboxIdx(null);
          setStandaloneLightbox(null);
        }}
      />

      {quoteShare && (
        <Suspense fallback={null}>
          <QuoteShareModal
            open={Boolean(quoteShare)}
            quoteText={quoteShare.text || ''}
            quoteAuthor={quoteShare.author}
            articleTitle={post.title}
            categoryName={post.categoryName}
            siteName={siteConfig.siteName}
            logoUrl={resolveBrandLogoUrl(siteConfig.logoUrl)}
            primaryColor={siteConfig.primaryColor}
            onClose={() => setQuoteShare(null)}
          />
        </Suspense>
      )}

      <ArticleReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        postId={post.id}
        postTitle={post.title}
        isAuthenticated={Boolean(firebaseUser)}
      />

      <ArticleSelectionToolbar
        containerRef={articleBodyRef}
        post={post}
        authorName={resolvedAuthorName}
        siteName={siteConfig.siteName}
        onCreateQuoteCard={(text) =>
          setQuoteShare({
            text,
            author: resolvedAuthorName,
          })
        }
      />
    </article>
  );
};
