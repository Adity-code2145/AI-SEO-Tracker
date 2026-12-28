import axios from "axios";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppContext, type User } from "./app-context";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

export function AppProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"));
    const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));

    const api = useMemo(() => {
        const instance = axios.create({ baseURL: BACKEND_URL });
        instance.interceptors.request.use((config) => {
            const storedToken = localStorage.getItem("token");
            if (storedToken) config.headers.Authorization = `Bearer ${storedToken}`;
            return config;
        });

        instance.interceptors.response.use(
            (response) => response,
            (error) => {
                if (axios.isAxiosError(error) && error.response?.status === 401) {
                    localStorage.removeItem("token");
                    setToken(null);
                    setUser(null);
                }
                return Promise.reject(error);
            }
        );

        return instance;
    }, []);

    const refreshUser = useCallback(async () => {
        const storedToken = localStorage.getItem("token");
        if (!storedToken) return;
        try {
            const { data } = await api.get("/api/auth/user");
            if (data.success) setUser(data.user);
        } catch {
            // Handled by 401 interceptor
        }
    }, [api]);

    useEffect(() => {
        if (!token) return;

        let active = true;
        const loadUser = async () => {
            try {
                const { data } = await api.get("/api/auth/user");
                if (active && data.success) setUser(data.user);
            } catch {
                if (active) {
                    localStorage.removeItem("token");
                    setToken(null);
                    setUser(null);
                }
            } finally {
                if (active) setLoading(false);
            }
        };
        void loadUser();

        return () => {
            active = false;
        };
    }, [api, token]);

    // Warm up sleeping backend (e.g. Render free tier) once on initial load when logged out
    useEffect(() => {
        if (localStorage.getItem("token")) return;
        const controller = new AbortController();
        fetch(`${BACKEND_URL}/`, { method: "GET", signal: controller.signal }).catch(() => {
            // Ignore warm-up errors; actual requests surface errors to the user
        });
        return () => controller.abort();
    }, []);

    const login = async (email: string, password: string) => {
        try {
            const { data } = await api.post("/api/auth/login", { email, password });
            if (!data.success) return { success: false, message: data.message };
            localStorage.setItem("token", data.token);
            setUser(data.user);
            setToken(data.token);
            return { success: true };
        } catch (error: unknown) {
            if (axios.isAxiosError<{ message?: string }>(error)) {
                if (!error.response) {
                    return {
                        success: false,
                        message: "Server is waking up or unreachable. Please wait 30 seconds and try again.",
                    };
                }
                return { success: false, message: error.response.data?.message || "Login failed" };
            }
            return { success: false, message: "Login failed" };
        }
    };

    const register = async (name: string, email: string, password: string) => {
        try {
            const { data } = await api.post("/api/auth/register", { name, email, password });
            if (!data.success) return { success: false, message: data.message };
            localStorage.setItem("token", data.token);
            setUser(data.user);
            setToken(data.token);
            return { success: true };
        } catch (error: unknown) {
            if (axios.isAxiosError<{ message?: string }>(error)) {
                if (!error.response) {
                    return {
                        success: false,
                        message: "Server is waking up or unreachable. Please wait 30 seconds and try again.",
                    };
                }
                return { success: false, message: error.response.data?.message || "Registration failed" };
            }
            return { success: false, message: "Registration failed" };
        }
    };

    const googleLogin = async (credential: string) => {
        try {
            const { data } = await api.post("/api/auth/google", { credential });
            if (!data.success) return { success: false, message: data.message };
            localStorage.setItem("token", data.token);
            setUser(data.user);
            setToken(data.token);
            return { success: true };
        } catch (error: unknown) {
            if (axios.isAxiosError<{ message?: string }>(error)) {
                if (!error.response) {
                    return {
                        success: false,
                        message: "Server is waking up or unreachable. Please wait 30 seconds and try again.",
                    };
                }
                return { success: false, message: error.response.data?.message || "Google sign-in failed" };
            }
            return { success: false, message: "Google sign-in failed" };
        }
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
        setLoading(false);
    };

    return (
        <AppContext.Provider value={{ user, token, loading, api, login, register, googleLogin, logout, refreshUser }}>
            {children}
        </AppContext.Provider>
    );
}
