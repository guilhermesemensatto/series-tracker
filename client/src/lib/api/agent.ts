import axios from "axios";
import { store } from "../stores/stores";
import { toast } from "react-toastify";
import { router } from "../../app/router/Routes";
import type {
    DashboardData,
    DiscoverNewsData,
    DiscoverRecommendationsData,
    DiscoverTrendingData,
    EpisodeInsights,
    MediaNote,
    MediaType,
    NoteScope,
    RegisterResponse,
    ShowDetailsData,
    ShowStatsData,
    TmdbSearchItem,
    UserShowStatus,
    WatchDateMode,
    WatchHistoryItem
} from "../types/shows";

const agent = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true
});

agent.interceptors.request.use(config => {
    store.uiStore.isBusy();
    return config;
});

agent.interceptors.response.use(
    async response => {
        store.uiStore.isIdle();
        return response;
    },
    async error => {
        store.uiStore.isIdle();

        if (!error.response) {
            return Promise.reject(error);
        }

        const { status, data } = error.response;
        switch (status) {
            case 400:
                if (data?.errors) {
                    const modalStateErrors = [];
                    for (const key in data.errors) {
                        if (data.errors[key]) {
                            modalStateErrors.push(data.errors[key]);
                        }
                    }
                    throw modalStateErrors.flat();
                } else if (typeof data === 'string') {
                    toast.error(data);
                }
                break;
            case 401:
                break;
            case 404:
                if (!error.config?.url?.includes('/insights')) {
                    router.navigate('/not-found');
                }
                break;
            case 500:
                if (!error.config?.url?.includes('/insights')) {
                    router.navigate('/server-error', { state: { error: data } });
                }
                break;
            default:
                break;
        }
        return Promise.reject(error);
    }
);

const requests = {
    get: <T>(url: string) => agent.get<T>(url).then(response => response.data),
    post: <T>(url: string, body: object) => agent.post<T>(url, body).then(response => response.data),
    put: <T>(url: string, body: object) => agent.put<T>(url, body).then(response => response.data),
    delete: <T>(url: string) => agent.delete<T>(url).then(response => response.data),
};

export interface CheckInPayload {
    dateMode?: WatchDateMode;
    customDate?: string;
    updateOnly?: boolean;
    updateExisting?: boolean;
}

export interface ShowcaseApiItem {
    id: number;
    title: string;
    year: string;
    mediaType: 'tv' | 'movie';
    posterUrl: string;
    backdropUrl: string;
    voteAverage: number;
    voteCount: number;
}

export const Shows = {
    showcase: (lang: string) =>
        requests.get<ShowcaseApiItem[]>(`/shows/showcase?lang=${encodeURIComponent(lang)}`),
    search: (query: string, type: 'all' | 'tv' | 'movie' = 'all') =>
        agent.get<TmdbSearchItem[]>(`/shows/search?query=${encodeURIComponent(query)}&type=${type}`),
    dashboard: () => requests.get<DashboardData>('/shows/dashboard'),
    details: (id: string) => requests.get<ShowDetailsData>(`/shows/details/${id}`),
    episodeInsights: (showId: number, seasonNumber: number, episodeNumber: number, lang: string) =>
        requests.get<EpisodeInsights>(
            `/shows/${showId}/seasons/${seasonNumber}/episodes/${episodeNumber}/insights?lang=${encodeURIComponent(lang)}`
        ),
    history: () => requests.get<WatchHistoryItem[]>('/shows/history'),
    stats: () => requests.get<ShowStatsData>('/shows/stats'),
    add: (id: number, mediaType: MediaType = 'tv') =>
        requests.post<void>(`/shows/${id}?mediaType=${mediaType}`, {}),
    remove: (id: number) => requests.delete<void>(`/shows/${id}`),
    toggleFavorite: (id: number) => requests.post<void>(`/shows/${id}/favorite`, {}),
    updateStatus: (id: number, status: UserShowStatus) =>
        requests.put<void>(`/shows/${id}/status`, { status }),
    updateRating: (id: number, rating: number | null) =>
        requests.put<void>(`/shows/${id}/rating`, { rating }),
    updateWatchDates: (
        showId: number,
        payload: { seasonNumber?: number | null; episodeId?: number | null; dateMode: WatchDateMode; customDate?: string }
    ) => requests.put<number>(`/shows/${showId}/watch-dates`, payload),
    checkIn: (showId: number, episodeId: number, payload: CheckInPayload = {}) =>
        requests.post<void>(`/shows/${showId}/episodes/${episodeId}/checkin`, payload),
    checkInSeason: (showId: number, seasonNumber: number, payload: CheckInPayload = {}) =>
        requests.post<void>(`/shows/${showId}/seasons/${seasonNumber}/checkin`, payload),
};

export const Discover = {
    trending: (window: 'day' | 'week', lang: string) =>
        requests.get<DiscoverTrendingData>(
            `/discover/trending?window=${window}&lang=${encodeURIComponent(lang)}`
        ),
    recommendations: (lang: string) =>
        requests.get<DiscoverRecommendationsData>(
            `/discover/recommendations?lang=${encodeURIComponent(lang)}`
        ),
    news: (lang: string) =>
        requests.get<DiscoverNewsData>(
            `/discover/news?lang=${encodeURIComponent(lang)}`
        ),
};

export const Notes = {
    list: (
        showId: number,
        scope: NoteScope,
        opts?: { seasonNumber?: number; episodeId?: number; filter?: 'all' | 'mine' | 'community' }
    ) => {
        const params = new URLSearchParams({ scope, filter: opts?.filter ?? 'all' });
        if (opts?.seasonNumber !== undefined) params.set('seasonNumber', String(opts.seasonNumber));
        if (opts?.episodeId !== undefined) params.set('episodeId', String(opts.episodeId));
        return requests.get<MediaNote[]>(`/notes/show/${showId}?${params.toString()}`);
    },
    create: (payload: {
        showId: number;
        seasonNumber?: number | null;
        episodeId?: number | null;
        content: string;
        isPublic: boolean;
        containsSpoilers: boolean;
    }) => requests.post<MediaNote>('/notes', payload),
    update: (
        noteId: string,
        payload: {
            showId: number;
            seasonNumber?: number | null;
            episodeId?: number | null;
            content: string;
            isPublic: boolean;
            containsSpoilers: boolean;
        }
    ) => requests.put<MediaNote>(`/notes/${noteId}`, payload),
    remove: (noteId: string) => requests.delete<void>(`/notes/${noteId}`),
    toggleLike: (noteId: string) =>
        requests.post<{ likeCount: number; likedByMe: boolean }>(`/notes/${noteId}/like`, {}),
};

export const AccountApi = {
    suggestHandle: () => requests.get<{ publicHandle: string }>('/account/suggest-handle'),
    register: (payload: {
        email: string;
        displayName: string;
        password: string;
        publicHandle?: string;
        lang?: string;
    }) => requests.post<RegisterResponse>('/account/register', payload),
    verifyEmail: (userId: string, token: string) =>
        requests.get<{ verified: boolean; alreadyConfirmed?: boolean; publicHandle?: string; message?: string }>(
            `/account/verify-email?userId=${encodeURIComponent(userId)}&token=${encodeURIComponent(token)}`
        ),
    resendVerification: (email: string, lang: string) =>
        requests.post<{ sent: boolean; devVerificationUrl?: string | null }>('/account/resend-verification', { email, lang }),
};

export interface McpOAuthGrantItem {
    id: string;
    clientId: string;
    clientName: string;
    scopes: string;
    createdAt: string;
    lastUsedAt?: string | null;
    expiresAt: string;
}

export interface McpPersonalTokenItem {
    id: string;
    name: string;
    tokenPrefix: string;
    scopes: string;
    createdAt: string;
    lastUsedAt?: string | null;
    expiresAt?: string | null;
}

export interface McpConnectionsResponse {
    mcpEndpointUrl: string;
    grants: McpOAuthGrantItem[];
    tokens: McpPersonalTokenItem[];
}

export interface CreatedMcpTokenResponse extends McpPersonalTokenItem {
    token: string;
}

export interface OAuthAuthorizeContext {
    clientId: string;
    clientName: string;
    redirectUri: string;
    scope: string;
    scopes: string[];
    state?: string | null;
    resource?: string | null;
}

export const McpApi = {
    getConnections: () => requests.get<McpConnectionsResponse>('/mcp/connections'),
    revokeGrant: (grantId: string) => requests.delete<void>(`/mcp/grants/${grantId}`),
    createToken: (payload: { name: string; scope?: string; expiresInDays?: number | null }) =>
        requests.post<CreatedMcpTokenResponse>('/mcp/tokens', payload),
    revokeToken: (tokenId: string) => requests.delete<void>(`/mcp/tokens/${tokenId}`),
    getAuthorizeContext: (queryString: string) =>
        requests.get<OAuthAuthorizeContext>(`/oauth/authorize/context${queryString}`),
    approveAuthorization: (payload: {
        clientId: string;
        redirectUri: string;
        codeChallenge: string;
        codeChallengeMethod: string;
        scope?: string | null;
        state?: string | null;
        resource?: string | null;
        approved: boolean;
    }) => requests.post<{ redirectUrl: string }>('/oauth/authorize/approve', payload),
};

export default agent;
