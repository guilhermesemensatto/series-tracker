import { createBrowserRouter, Navigate } from "react-router";
import App from "../layout/App";
import Dashboard from "../../features/shows/Dashboard";
import ShowDetails from "../../features/shows/ShowDetails";
import HomePage from "../../features/home/HomePage";
import Counter from "../../features/counter/Counter";
import TestErrors from "../../features/errors/TestErrors";
import NotFound from "../../features/errors/NotFound";
import ServerError from "../../features/errors/ServerError";
import LoginForm from "../../features/account/LoginForm";
import RequireAuth from "./RequireAuth";
import RegisterForm from "../../features/account/RegisterForm";
import ProfilePage from "../../features/profiles/ProfilePage";

export const router = createBrowserRouter([
    {
        path: '/',
        element: <App />,
        children: [
            {
                element: <RequireAuth />, children: [
                    { path: 'dashboard', element: <Dashboard /> },
                    { path: 'shows/:id', element: <ShowDetails /> },
                    { path: 'profiles/:id', element: <ProfilePage /> },
                ]
            },
            { path: '', element: <HomePage /> },

            { path: 'counter', element: <Counter /> },
            { path: 'errors', element: <TestErrors /> },
            { path: 'not-found', element: <NotFound /> },
            { path: 'server-error', element: <ServerError /> },
            { path: 'login', element: <LoginForm /> },
            { path: 'register', element: <RegisterForm /> },
            { path: '*', element: <Navigate replace to='/not-found' /> },
        ]
    }
])