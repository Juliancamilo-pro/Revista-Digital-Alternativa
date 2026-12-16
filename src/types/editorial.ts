export type UserRole = 'admin' | 'collaborator' | 'reader';
export type AccountStatus = 'active' | 'pending' | 'suspended';
export type OutletType = 'medio' | 'independiente';
export type DataSaverMode = 'auto' | 'on' | 'off';
export type PoliticalAffiliationChoice = '' | 'no' | 'yes' | 'prefer_not_to_say';
export type CoverLayoutStyle = 'full' | 'compact' | 'overlay';
export type HeaderStyleVariant = 'classic' | 'editorial' | 'minimal';

export type PostType =
  | 'article'
  | 'gallery'
  | 'video'
  | 'audio'
  | 'infographic'
  | 'document'
  | 'livestream';

export type EditorialKind =
  | 'articulo'
  | 'investigacion'
  | 'opinion'
  | 'cronica'
  | 'analisis'
  | 'reportaje'
  | 'multimedia'
  | 'entrevista'
  | 'editorial'
  | 'explicativo'
  | 'datos'
  | 'carta';

export type PostStatus = 'draft' | 'in_review' | 'scheduled' | 'published' | 'unpublished';
export type ModerationMode = 'post' | 'pre';

export interface HomepageSectionConfig {
  id: string;
  type:
    | 'hero'
    | 'featured'
    | 'breaking'
    | 'live'
    | 'most_read'
    | 'opinion'
    | 'series'
    | 'galleries'
    | 'videos'
    | 'audio'
    | 'collaborators'
    | 'categories_feed';
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  enabled: boolean;
  order: number;
}

export interface SiteUiTexts {
  headerEditionBadge?: string;
  headerEditionNumber?: string;
  headerJoinCta?: string;
  dailyStripLabel?: string;
  joinBannerKicker?: string;
  joinBannerTitle?: string;
  joinBannerSubtitle?: string;
  joinBannerCta?: string;
  footerAboutBlurb?: string;
  footerOriginLine?: string;
  footerSectionsTitle?: string;
  footerTransparencyTitle?: string;
  footerNewsletterTitle?: string;
  footerNewsletterSubtitle?: string;
  footerNewsletterCta?: string;
  footerCopyrightNote?: string;
}

export type ThemeMode = 'manual' | 'auto' | 'off';
export type ThemeIntensity = 'sutil' | 'normal' | 'festivo';
export type ThemeSpeed = 'lenta' | 'normal';
export type ThemeCategory =
  | 'editorial'
  | 'navidad'
  | 'patria'
  | 'cultural'
  | 'conmemoracion'
  | 'temporada'
  | 'personalizado';

export type ThemeParticleType =
  | 'none'
  | 'snow'
  | 'heavy_snow'
  | 'confetti'
  | 'sparks'
  | 'stars'
  | 'fireworks_confetti'
  | 'bats'
  | 'hearts'
  | 'butterflies_petals'
  | 'petals'
  | 'ink_sparks';

export type ThemeGarlandStyle =
  | 'none'
  | 'lights'
  | 'lanterns'
  | 'stars'
  | 'sparkles'
  | 'bunting'
  | 'papel_picado'
  | 'floral'
  | 'mourning';

export type ThemeLogoAccentStyle =
  | 'none'
  | 'santa_hat'
  | 'candle'
  | 'star'
  | 'laurel'
  | 'flower'
  | 'ribbon_bow'
  | 'hat_tolima'
  | 'quill'
  | 'snowflake'
  | 'mourning_ribbon';

export type ThemeFooterStyle =
  | 'none'
  | 'pines'
  | 'candles'
  | 'skyline'
  | 'tolima_peaks'
  | 'confetti_wave'
  | 'floral_vine'
  | 'lace'
  | 'mourning_bar';

export type ThemeOrnamentId =
  | 'bell'
  | 'bauble'
  | 'star'
  | 'bethlehem_star'
  | 'pine'
  | 'gift'
  | 'holly'
  | 'candle'
  | 'lantern'
  | 'candy_cane'
  | 'snowflake'
  | 'heart'
  | 'balloon'
  | 'pumpkin'
  | 'bat'
  | 'ghost'
  | 'web'
  | 'flower'
  | 'butterfly'
  | 'sombrero'
  | 'tiple'
  | 'papel_picado'
  | 'quill'
  | 'typewriter'
  | 'inkwell'
  | 'pennant'
  | 'tricolor_ribbon'
  | 'firework'
  | 'champagne'
  | 'mourning_ribbon'
  | 'frost'
  | 'ribbon';

export interface ThemeColorTokens {
  primary: string;
  accent: string;
  paper: string;
  ink: string;
  surface: string;
  muted: string;
  glow: string;
  border: string;
}

export interface ThemePalettePair {
  light: ThemeColorTokens;
  dark: ThemeColorTokens;
}

export interface EditorialThemeDefinition {
  id: string;
  name: string;
  emoji: string;
  category: ThemeCategory;
  description: string;
  defaultStartMonthDay?: string;
  defaultEndMonthDay?: string;
  palette: ThemePalettePair;
  particleType: ThemeParticleType;
  ornaments: ThemeOrnamentId[];
  garlandStyle: ThemeGarlandStyle;
  cornerOrnament: ThemeOrnamentId | 'none';
  dividerOrnament: ThemeOrnamentId | 'none';
  headingOrnament: ThemeOrnamentId | 'none';
  logoAccent: ThemeLogoAccentStyle;
  footerStyle: ThemeFooterStyle;
  defaultBannerText?: string;
  defaultBannerEmoji?: string;
  hoverGlow?: boolean;
  disableAnimations?: boolean;
  isCustom?: boolean;
  basedOnThemeId?: string;
}

export interface ThemeLayerSettings {
  particles: boolean;
  garland: boolean;
  corners: boolean;
  dividers: boolean;
  banner: boolean;
  footer: boolean;
  logo: boolean;
  hoverEffects: boolean;
}

export interface ThemeSettings {
  intensity: ThemeIntensity;
  speed: ThemeSpeed;
  showOnMobile: boolean;
  calmInArticles: boolean;
  layers: ThemeLayerSettings;
}

export interface ThemeScheduleEntry {
  id: string;
  themeId: string;
  label?: string;
  startMonthDay: string;
  endMonthDay: string;
  enabled: boolean;
  priority?: number;
}

export interface ThemeBannerConfig {
  enabled: boolean;
  text: string;
  emoji?: string;
  ctaLabel?: string;
  ctaPath?: string;
  countdownTarget?: 'none' | 'christmas' | 'new_year';
}

export type FactCheckStatus = 'verified' | 'contrasted' | 'opinion' | 'developing';

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface SiteConfig {
  siteName: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  autoApproveCollaborators: boolean;
  autoPublishCollaborators: boolean;
  allowAnonymousComments: boolean;
  commentModerationMode: ModerationMode;
  blockedWords: string[];
  contactEmail: string;
  aboutText: string;
  howWeWorkText: string;
  sourcesPolicyText: string;
  correctionsPolicyText: string;
  termsText: string;
  privacyText: string;
  authorLiabilityNotice: string;
  socialLinks: {
    twitter?: string;
    instagram?: string;
    youtube?: string;
    facebook?: string;
    telegram?: string;
  };
  heroPostId?: string;
  featuredPostIds: string[];
  homepageSections: HomepageSectionConfig[];
  uiTexts?: SiteUiTexts;
  activeThemeId?: string;
  themeMode?: ThemeMode;
  themeSettings?: ThemeSettings;
  themeSchedule?: ThemeScheduleEntry[];
  customThemes?: EditorialThemeDefinition[];
  themeBanner?: ThemeBannerConfig;
  // Phase 2: Inactivity Lifecycle (30-90 days, default 60)
  inactivityAutoEnabled?: boolean;
  inactivityDeletionDays?: number;
  inactivityReassignTarget?: 'former_collaborator' | 'magazine';
  // Phase 3: Redaction Chat
  generalChatEnabled?: boolean;
  // Phase 4: Reader Support & Transparency
  donationsEnabled?: boolean;
  donationProvider?: 'wompi' | 'payu' | 'mercadopago' | 'custom';
  donationUrl?: string;
  donationMonthlyUrl?: string;
  donationDescription?: string;
  donationAmounts?: number[];
  transparencyFundingText?: string;
  editorialConflictPolicy?: string;
  updatedAt?: unknown;
}

export interface InviteSecret {
  plaintextCode: string;
  codeHash: string;
  active: boolean;
  expiresAt?: unknown;
  updatedAt?: unknown;
  updatedBy: string;
}

export interface AdminActivityLog {
  id: string;
  actorUid: string;
  actorName: string;
  action: string;
  detail: string;
  createdAt?: unknown;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: AccountStatus;
  inviteHash?: string;
  lastActivityAt?: unknown;
  protectedAccount?: boolean;
  inactivityNotice30At?: unknown;
  inactivityWarning7dAt?: unknown;
  deletionScheduledFor?: unknown;
  activityConsentAcceptedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CollaboratorPrivacyFlags {
  showInDirectory?: boolean;
  showAvatar?: boolean;
  showBio?: boolean;
  showWebsite?: boolean;
  showSocialTwitter?: boolean;
  showSocialInstagram?: boolean;
  showSocialYoutube?: boolean;
  showPublicEmail?: boolean;
  showLocation?: boolean;
  showTopics?: boolean;
  showJoinDate?: boolean;
  showPostCount?: boolean;
  showProfession?: boolean;
  showJobTitle?: boolean;
  showOrganization?: boolean;
  showCityCountry?: boolean;
  showAge?: boolean;
  showPoliticalAffiliation?: boolean;
  showPoliticalPartyLogo?: boolean;
}

export interface CollaboratorPublic extends CollaboratorPrivacyFlags {
  uid: string;
  name: string;
  outletType: OutletType;
  profession?: string;
  jobTitle?: string;
  organization?: string;
  city?: string;
  country?: string;
  publicAge?: number;
  politicalAffiliation?: PoliticalAffiliationChoice;
  politicalPartyName?: string;
  politicalPartyRole?: string;
  politicalPartyLogoUrl?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  websiteUrl?: string;
  socialTwitter?: string;
  socialInstagram?: string;
  socialYoutube?: string;
  publicEmail?: string;
  location?: string;
  topics?: string[];
  status: AccountStatus;
  postCount: number;
  inviteHash?: string;
  directoryHidden?: boolean;
  directoryFeatured?: boolean;
  directoryOrder?: number;
  lastActivityAt?: unknown;
  protectedAccount?: boolean;
  inactivityStatus?: 'active' | 'notice_30d' | 'warning_7d' | 'deleted';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CollaboratorSettings extends CollaboratorPrivacyFlags {
  uid: string;
  name: string;
  outletType: OutletType;
  profession?: string;
  jobTitle?: string;
  organization?: string;
  city?: string;
  country?: string;
  birthYear?: number;
  politicalAffiliation?: PoliticalAffiliationChoice;
  politicalPartyName?: string;
  politicalPartyRole?: string;
  politicalPartyLogoUrl?: string;
  politicalConsentAccepted?: boolean;
  politicalConsentAcceptedAt?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  websiteUrl?: string;
  socialTwitter?: string;
  socialInstagram?: string;
  socialYoutube?: string;
  publicEmail?: string;
  location?: string;
  topics?: string[];
  lastActivityAt?: unknown;
  activityConsentAccepted?: boolean;
  activityConsentAcceptedAt?: string;
  updatedAt?: unknown;
}

export type AdminIdentityId = 'owner' | 'magazine';

export interface AdminPublicIdentity extends CollaboratorPrivacyFlags {
  id: AdminIdentityId;
  identityType: AdminIdentityId;
  name: string;
  roleTitle?: string;
  outletType: OutletType;
  profession?: string;
  jobTitle?: string;
  organization?: string;
  city?: string;
  country?: string;
  publicAge?: number;
  politicalAffiliation?: PoliticalAffiliationChoice;
  politicalPartyName?: string;
  politicalPartyRole?: string;
  politicalPartyLogoUrl?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  websiteUrl?: string;
  socialTwitter?: string;
  socialInstagram?: string;
  socialYoutube?: string;
  publicEmail?: string;
  location?: string;
  topics?: string[];
  showInDirectory: boolean;
  updatedAt?: unknown;
}

export interface AdminPrivateIdentity extends CollaboratorPrivacyFlags {
  id: AdminIdentityId;
  identityType: AdminIdentityId;
  name: string;
  roleTitle?: string;
  outletType: OutletType;
  profession?: string;
  jobTitle?: string;
  organization?: string;
  city?: string;
  country?: string;
  birthYear?: number;
  politicalAffiliation?: PoliticalAffiliationChoice;
  politicalPartyName?: string;
  politicalPartyRole?: string;
  politicalPartyLogoUrl?: string;
  politicalConsentAccepted?: boolean;
  politicalConsentAcceptedAt?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  websiteUrl?: string;
  socialTwitter?: string;
  socialInstagram?: string;
  socialYoutube?: string;
  publicEmail?: string;
  location?: string;
  topics?: string[];
  showInDirectory: boolean;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ExpedienteCaseStatus = 'open' | 'answered' | 'closed';

export interface ExpedienteTimelineEntry {
  id: string;
  date: string;
  title: string;
  detail: string;
}

export interface ExpedienteDocument {
  id: string;
  title: string;
  url: string;
  kind?: string;
  date?: string;
}

export interface SeriesItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverImage?: string;
  featured: boolean;
  /** Fase 2: Expedientes abiertos */
  caseStatus?: ExpedienteCaseStatus;
  subjectEntity?: string;
  questionsSentAt?: string;
  responseReceivedAt?: string;
  timeline?: ExpedienteTimelineEntry[];
  documents?: ExpedienteDocument[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

/** Fase 3: Voces del territorio (Tolima) */
export type TerritoryVoiceFormat = 'text' | 'audio';
export type TerritoryVoiceStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn';

export interface TerritoryVoice {
  id: string;
  municipality: string;
  subregion?: string;
  format: TerritoryVoiceFormat;
  title: string;
  bodyText: string;
  audioUrl?: string;
  audioDurationSec?: number;
  publishName: boolean;
  authorName?: string;
  consentAccepted: boolean;
  withdrawalCode: string;
  status: TerritoryVoiceStatus;
  createdAt?: unknown;
  reviewedAt?: unknown;
  reviewedByUid?: string;
}

/** Fase 4: Portada de la semana (ediciones numeradas) */
export type WeeklyEditionTheme = 'ink' | 'paper' | 'crimson';

export interface WeeklyEdition {
  id: string;
  editionNumber: number;
  slug: string;
  headline: string;
  subheadline?: string;
  dateLabel: string;
  publishedDate: string;
  themeStyle?: WeeklyEditionTheme;
  featuredPostId?: string;
  postIds: string[];
  editorNote?: string;
  status: 'draft' | 'published';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ContentBlockType =
  | 'paragraph'
  | 'heading'
  | 'quote'
  | 'image'
  | 'footnote'
  | 'timeline'
  | 'table'
  | 'divider'
  | 'social_embed'
  | 'callout'
  | 'list'
  | 'document'
  | 'columns'
  | 'before_after'
  | 'metrics'
  | 'context_box'
  | 'speaker_quote'
  | 'carousel'
  | 'poll'
  | 'other_version';

export type OtherVersionVerdict = 'false' | 'unconfirmed' | 'true';

export type OtherVersionProofType = 'link' | 'document' | 'image';

export interface TimelineEntry {
  date: string;
  title: string;
  detail: string;
}

export interface CorrectionEntry {
  date: string;
  note: string;
  editorName: string;
}

export interface SourceReference {
  label: string;
  url?: string;
}

export interface MetricItem {
  value: string;
  label: string;
  detail?: string;
}

export interface ColumnItem {
  title?: string;
  body: string;
}

export interface GalleryItem {
  id: string;
  url: string;
  alt: string;
  caption: string;
  credit: string;
}

export interface MediaChapter {
  id: string;
  timeSec: number;
  label: string;
  description?: string;
}

export interface ContentBlock {
  id: string;
  type: ContentBlockType;
  text?: string;
  level?: 2 | 3 | 4;
  author?: string;
  speakerRole?: string;
  imageUrl?: string;
  imageAlt?: string;
  imageCredit?: string;
  imageCaption?: string;
  footnoteNumber?: number;
  timelineEntries?: TimelineEntry[];
  tableHeaders?: string[];
  tableRows?: string[][];
  tableCaption?: string;
  embedUrl?: string;
  embedPlatform?: string;
  calloutTone?: 'info' | 'key_fact' | 'warning';
  calloutTitle?: string;
  listStyle?: 'unordered' | 'ordered';
  listItems?: string[];
  documentUrl?: string;
  documentTitle?: string;
  documentDescription?: string;
  dividerVariant?: 'line' | 'asterisks' | 'red_rule';
  columns?: ColumnItem[];
  beforeImageUrl?: string;
  afterImageUrl?: string;
  beforeLabel?: string;
  afterLabel?: string;
  metricItems?: MetricItem[];
  carouselItems?: GalleryItem[];
  pollId?: string;
  pollQuestion?: string;
  pollOptions?: string[];
  ovVerdict?: OtherVersionVerdict;
  ovSaid?: string;
  ovFound?: string;
  ovProofType?: OtherVersionProofType;
  ovProofUrl?: string;
  ovProofLabel?: string;
  ovProofAlt?: string;
  ovResponse?: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  type: PostType;
  editorialKind?: EditorialKind;
  status: PostStatus;
  featured: boolean;
  breaking: boolean;
  pinnedInFeed?: boolean;
  isSample: boolean;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  seriesId?: string;
  seriesTitle?: string;
  tags: string[];
  authorId: string;
  authorProfileId?: string;
  authorIdentityType?: 'owner' | 'magazine' | 'collaborator';
  authorVerified?: boolean;
  authorName: string;
  authorAvatar?: string;
  authorOutletType?: OutletType;
  coverImage?: string;
  coverAlt?: string;
  coverCredit?: string;
  coverLayout?: CoverLayoutStyle;
  headerStyle?: HeaderStyleVariant;
  accentColor?: string;
  paragraphIndent?: boolean;
  showTableOfContents?: boolean;
  summary30s?: string;
  factCheckStatus?: FactCheckStatus;
  regionTag?: string;
  glossaryTerms?: GlossaryTerm[];
  blocks: ContentBlock[];
  galleryItems?: GalleryItem[];
  corrections?: CorrectionEntry[];
  keyPoints?: string[];
  sensitiveContent?: boolean;
  sensitiveWarning?: string;
  sources?: SourceReference[];
  seoDescription?: string;
  commentsEnabled?: boolean;
  mediaUrl?: string;
  mediaSourceType?: string;
  mediaChapters?: MediaChapter[];
  mediaTranscript?: string;
  mediaSubtitlesUrl?: string;
  mediaDurationLabel?: string;
  mediaRelatedLinks?: SourceReference[];
  episodeNotes?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  documentTitle?: string;
  audioDurationSec?: number;
  readTimeMinutes: number;
  viewCount: number;
  commentCount: number;
  publishedAt?: unknown;
  scheduledFor?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PostRevision {
  id: string;
  savedAt: string;
  label: string;
  title: string;
  subtitle: string;
  blocks: ContentBlock[];
}

export interface PostRevisionFirestore {
  id: string;
  postId: string;
  savedByUid: string;
  savedByName: string;
  label: string;
  title: string;
  subtitle?: string;
  blocks: ContentBlock[];
  createdAt?: unknown;
}

export interface CommentItem {
  id: string;
  postId: string;
  postTitle: string;
  postAuthorId: string;
  parentId?: string;
  authorId?: string;
  authorName: string;
  authorIsAnonymous: boolean;
  authorIsAdmin?: boolean;
  authorProfileId?: string;
  authorAvatar?: string;
  text: string;
  status: 'approved' | 'pending' | 'hidden' | 'spam';
  likesCount: number;
  helpfulCount?: number;
  reportCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  topics?: string[];
  createdAt?: unknown;
}

export interface ReportRectification {
  id: string;
  type: 'denuncia' | 'rectificacion';
  postId?: string;
  postTitle?: string;
  reporterName: string;
  reporterEmail: string;
  reason: string;
  details: string;
  status: 'pending' | 'reviewed' | 'resolved';
  createdAt?: unknown;
}

export interface BookmarkItem {
  postId: string;
  title: string;
  slug: string;
  coverImage?: string;
  categoryName?: string;
  createdAt?: unknown;
}

export interface AnalyticsEvent {
  id: string;
  postId: string;
  categoryId: string;
  authorId: string;
  contentType: PostType;
  readDurationSec: number;
  referrerSource: string;
  dateKey: string;
  createdAt?: unknown;
}

export interface BlockedCommenter {
  id: string;
  targetUid?: string;
  targetName: string;
  reason?: string;
  createdAt?: unknown;
}

export interface DeletedCollaboratorTrash {
  uid: string;
  name: string;
  email: string;
  outletType: OutletType;
  reason: string;
  reassignedPostsCount: number;
  reassignTarget: 'former_collaborator' | 'magazine';
  deletedByUid: string;
  deletedAt?: unknown;
  purgeAfter?: unknown;
  snapshotUser?: Record<string, unknown>;
  snapshotPublic?: Record<string, unknown>;
  snapshotSettings?: Record<string, unknown>;
}

export interface UserNotification {
  id: string;
  recipientUid: string;
  type: 'inactivity_30d' | 'inactivity_7d' | 'editorial_review' | 'chat_mention' | 'system';
  title: string;
  body: string;
  actionPath?: string;
  read: boolean;
  readAt?: unknown;
  createdAt?: unknown;
}

export type ChatRoomType = 'editorial' | 'dm' | 'general' | 'announcements';

export interface ChatRoom {
  id: string;
  type: ChatRoomType;
  title: string;
  description?: string;
  participantUids: string[];
  participantNames?: Record<string, string>;
  participantAvatars?: Record<string, string>;
  pinnedMessageId?: string;
  pinnedPreview?: string;
  lastMessageText?: string;
  lastMessageSenderUid?: string;
  lastMessageSenderName?: string;
  lastMessageAt?: unknown;
  unreadBy?: Record<string, number>;
  typingBy?: Record<string, number>;
  mutedBy?: string[];
  archivedBy?: string[];
  blockedPairs?: Record<string, boolean>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatReplySnapshot {
  messageId: string;
  senderName: string;
  textPreview: string;
}

export interface ChatPollData {
  question: string;
  options: string[];
  votes?: Record<string, number>;
}

export interface ChatSharedArticleCard {
  postId: string;
  slug: string;
  title: string;
  status: PostStatus;
  categoryName: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderUid: string;
  senderName: string;
  senderRole: 'admin' | 'collaborator';
  senderAvatar?: string;
  kind: 'text' | 'image' | 'pdf' | 'audio' | 'article_card' | 'poll';
  text: string;
  mediaUrl?: string;
  mediaName?: string;
  mediaDurationSec?: number;
  replyToId?: string;
  replySnapshot?: ChatReplySnapshot;
  articleCard?: ChatSharedArticleCard;
  pollData?: ChatPollData;
  reactions?: Record<string, string[]>;
  readBy?: string[];
  starredBy?: string[];
  deletedForUids?: string[];
  deletedForAll?: boolean;
  folderTags?: string[];
  editedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EditorialTip {
  id: string;
  subject: string;
  details: string;
  region?: string;
  contactOptional?: string;
  attachmentNote?: string;
  status: 'new' | 'reviewing' | 'archived';
  createdAt?: unknown;
}

export interface PollVote {
  id: string;
  pollId: string;
  postId: string;
  optionIndex: number;
  createdAt?: unknown;
}

