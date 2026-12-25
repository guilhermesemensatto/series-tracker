export type UserShowStatus = 'Watching' | 'PlanToWatch' | 'Completed' | 'Paused' | 'Dropped';

export type MediaType = 'tv' | 'movie';

export type WatchDateMode = 'now' | 'airDate' | 'custom' | 'unknownPast';

export type NoteScope = 'show' | 'season' | 'episode';

export interface DashboardSummary {
  totalTracked: number;
  seriesCount: number;
  moviesCount: number;
  watchingCount: number;
  planToWatchCount: number;
  completedCount: number;
  pausedCount: number;
  droppedCount: number;
  totalWatchedEpisodes: number;
  totalWatchedMinutes: number;
  currentStreakDays: number;
}

export interface UpNextSummary {
  episodeId: number;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  airDate: string;
  isFuture: boolean;
}

export interface TrackedShow {
  id: number;
  tmdbId: number;
  name: string;
  overview: string;
  posterPath: string;
  backdropPath: string;
  status: string;
  mediaType: MediaType;
  firstAirDate: string;
  genres: string[];
  networks: string[];
  runTime: string;
  userStatus: UserShowStatus;
  isFavorite: boolean;
  rating: number | null;
  watchedEpisodes: number;
  totalEpisodes: number;
  totalSeasons: number;
  watchedMinutes: number;
  upNext: UpNextSummary | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface UpcomingEpisode {
  id: number;
  showId: number;
  showName: string;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string;
  airDate: string;
  month: string;
  day: string;
  title: string;
  posterPath: string;
  mediaType: MediaType;
}

export interface TimelineGroup {
  period: 'THIS_WEEK' | 'UPCOMING' | string;
  items: UpcomingEpisode[];
}

export interface EndedShow {
  id: number;
  title: string;
  cover: string;
  endDate: string;
  status: string;
  mediaType: MediaType;
}

export interface ReturningShow {
  id: number;
  title: string;
  cover: string;
  tmdbStatus: string;
  productionHint: string;
  totalSeasons: number;
  watchedEpisodes: number;
  totalEpisodes: number;
  lastSyncedAt: string | null;
}

export interface ContinueWatchingItem {
  showId: number;
  showName: string;
  posterPath: string;
  backdropPath: string;
  episodeId: number;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string;
  stillPath: string;
  watchedEpisodes: number;
  totalEpisodes: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  trackedShows: TrackedShow[];
  continueWatching: ContinueWatchingItem[];
  upcomingTimeline: TimelineGroup[];
  returningShows: ReturningShow[];
  recentlyEnded: EndedShow[];
}

export interface DiscoverItem {
  id: number;
  title: string;
  overview: string;
  year: string;
  mediaType: MediaType;
  posterUrl: string;
  backdropUrl: string;
  voteAverage: number;
  voteCount: number;
  isTracked: boolean;
  reasonType?: 'similar' | 'genre' | 'acclaimed' | string | null;
  reasonParam?: string | null;
}

export interface DiscoverTrendingData {
  window: 'day' | 'week';
  updatedAt: string | null;
  items: DiscoverItem[];
}

export interface DiscoverRecommendationsData {
  topGenres: string[];
  seedShows: string[];
  items: DiscoverItem[];
}

export interface NewsItem {
  id: string;
  title: string;
  snippet: string;
  publisher: string;
  url: string;
  imageUrl: string | null;
  publishedAt: string;
  showId: number | null;
  showName: string | null;
  category: 'library' | 'trending' | string;
}

export interface DiscoverNewsData {
  libraryNews: NewsItem[];
  trendingNews: NewsItem[];
  lastUpdated: string | null;
}

export interface TmdbSearchItem {
  id: number;
  name: string;
  overview: string;
  poster_path: string;
  backdrop_path: string;
  first_air_date: string;
  media_type: MediaType;
  vote_average: number;
}

export interface WatchHistoryItem {
  showId: number;
  showName: string;
  episodeId: number;
  title: string;
  seasonNumber: number;
  episodeNumber: number;
  stillPath: string;
  watchedAt: string;
}

export interface ShowStatsData {
  totalTracked: number;
  seriesCount: number;
  moviesCount: number;
  totalWatchedEpisodes: number;
  totalWatchedMinutes: number;
  averageRating: number;
  ratedCount: number;
  currentStreakDays: number;
  longestStreakDays: number;
  excludedFromTimelineCount: number;
  statusBreakdown: { name: string; count: number }[];
  genreBreakdown: { name: string; count: number }[];
  dailyActivity: { date: string; episodes: number; minutes: number }[];
  ratingDistribution: { rating: number; count: number }[];
}

export interface EpisodeDetailItem {
  id: number;
  episodeNumber: number;
  title: string;
  overview: string;
  stillPath: string;
  runtime: number;
  airDate: string;
  watched: boolean;
  watchedAt: string | null;
  dateSource: string | null;
  excludeFromTimeline: boolean;
  noteCount: number;
}

export interface SeasonDetailItem {
  seasonNumber: number;
  name: string;
  noteCount: number;
  episodes: EpisodeDetailItem[];
}

export interface ShowUpNextDetail {
  id: number;
  season: number;
  episode: number;
  title: string;
  stillPath: string;
  airDate: string;
}

export interface ShowDetailsData {
  id: number;
  name: string;
  overview: string;
  posterPath: string;
  backdropPath: string;
  status: string;
  mediaType: MediaType;
  firstAirDate: string;
  genres: string;
  networks: string;
  runTime: string;
  totalEpisodes: number;
  watchedMinutes: number;
  userStatus: UserShowStatus;
  isFavorite: boolean;
  rating: number | null;
  showNoteCount: number;
  watchState: {
    watchedCount: number;
    upNext: ShowUpNextDetail | null;
  };
  seasons: SeasonDetailItem[];
}

export interface EpisodePerson {
  name: string;
  character: string;
  profilePath: string;
}

export interface EpisodeVideo {
  name: string;
  site: string;
  key: string;
  type: string;
}

export interface EpisodeInsights {
  showId: number;
  showName: string;
  mediaType: MediaType;
  seasonNumber: number;
  episodeNumber: number;
  name: string;
  airDate: string;
  runtime: number;
  tmdbOverview: string;
  tmdbRating: number;
  tmdbVoteCount: number;
  imdbId: string | null;
  imdbUrl: string | null;
  imdbRating: string | null;
  imdbVotes: string | null;
  omdbConfigured: boolean;
  detailedPlot: string | null;
  detailedPlotSource: string | null;
  wikipediaUrl: string | null;
  directors: string[];
  writers: string[];
  guestStars: EpisodePerson[];
  stills: string[];
  videos: EpisodeVideo[];
}

export interface MediaNote {
  id: string;
  showId: number;
  seasonNumber: number | null;
  episodeId: number | null;
  content: string;
  isPublic: boolean;
  containsSpoilers: boolean;
  createdAt: string;
  updatedAt: string | null;
  authorHandle: string;
  authorAvatar: string | null;
  isOwner: boolean;
  likeCount: number;
  likedByMe: boolean;
}

export interface RegisterResponse {
  id: string;
  email: string;
  displayName: string;
  publicHandle: string;
  emailConfirmed: boolean;
  requiresEmailVerification: boolean;
  emailProvider: string;
  devVerificationUrl?: string | null;
}
