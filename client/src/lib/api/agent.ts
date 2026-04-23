import axios from "axios";
import { store } from "../stores/stores";
import { toast } from "react-toastify";
import { router } from "../../app/router/Routes";

const sleep = (delay: number) => {
    return new Promise(resolve => {
        setTimeout(resolve, delay)
    });
}

const agent = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true
});

agent.interceptors.request.use(config => {
    store.uiStore.isBusy();
    return config;
})

agent.interceptors.response.use(
    async response => {
        store.uiStore.isIdle();
        return response;
    },
    async error => {
        store.uiStore.isIdle();

        const { status, data } = error.response;
        switch (status) {
            case 400:

                if (data.errors) {
                    const modalStateErrors = [];
                    for (const key in data.errors) {
                        if (data.errors[key]) {
                            modalStateErrors.push(data.errors[key]);
                        }
                    }
                    throw modalStateErrors.flat();
                } else {
                    toast.error(data);
                }
                break;
            case 401:
                toast.error('Unauthorized');
                break;
            case 404:
                router.navigate('/not-found')
                break;
            case 500:
                router.navigate('/server-error', {state: {error: data}})
                break;

            default:
                break;
        }
        return Promise.reject(error);
    }
);

const requests = {
    get: <T>(url: string) => agent.get<T>(url).then(response => response.data),
    post: <T>(url: string, body: {}) => agent.post<T>(url, body).then(response => response.data),
    delete: <T>(url: string) => agent.delete<T>(url).then(response => response.data),
}

export const Shows = {
    search: (query: string) => agent.get(`/shows/search?query=${query}`),
    dashboard: () => requests.get<any>('/shows/dashboard'),
    details: (id: string) => requests.get<any>(`/shows/details/${id}`),
    add: (id: number) => requests.post<void>(`/shows/${id}`, {}),
    remove: (id: number) => requests.delete<void>(`/shows/${id}`),
    toggleFavorite: (id: number) => requests.post<void>(`/shows/${id}/favorite`, {}),
    checkIn: (showId: number, episodeId: number) => requests.post<void>(`/shows/${showId}/episodes/${episodeId}/checkin`, {}),
    checkInSeason: (showId: number, seasonNumber: number) => requests.post<void>(`/shows/${showId}/seasons/${seasonNumber}/checkin`, {}),
}

export default agent;