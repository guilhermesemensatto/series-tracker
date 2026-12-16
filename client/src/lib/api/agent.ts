import axios from "axios";
import { store } from "../stores/stores";
import { toast } from "react-toastify";
import { router } from "../../app/router/Routes";
import type {
    DashboardData,
    MediaType,
    ShowDetailsData,
    ShowStatsData,
    TmdbSearchItem,
    UserShowStatus,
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
                router.navigate('/not-found');
                break;
            case 500:
                router.navigate('/server-error', { state: { error: data } });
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

export const Shows = {
    search: (query: string, type: 'all' | 'tv' | 'movie' = 'all') =>
        agent.get<TmdbSearchItem[]>(`/shows/search?query=${encodeURIComponent(query)}&type=${type}`),
    dashboard: () => requests.get<DashboardData>('/shows/dashboard'),
    details: (id: string) => requests.get<ShowDetailsData>(`/shows/details/${id}`),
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
    checkIn: (showId: number, episodeId: number) =>
        requests.post<void>(`/shows/${showId}/episodes/${episodeId}/checkin`, {}),
    checkInSeason: (showId: number, seasonNumber: number) =>
        requests.post<void>(`/shows/${showId}/seasons/${seasonNumber}/checkin`, {}),
};

export default agent;
