import { useState } from "react";
import { Link, useNavigate, useSearchParams,} from "react-router-dom";
import { Mail, Lock, Loader2, ChartNoAxesColumnIcon, User2Icon } from "lucide-react";
import { useApp } from "../context/useApp";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import toast from "react-hot-toast";

export default function Login({ state }: { state: string }) {
    const [isLoginState, setIsLoginState] = useState(state === "login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const { login, register, googleLogin } = useApp();
    const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

    const [searchParams] = useSearchParams()
    const navigate = useNavigate()

    const handleGoogleSuccess = async (response: CredentialResponse) => {
        if (!response.credential) {
            toast.error("Google sign-in failed: missing credential");
            return;
        }
        setLoading(true);
        const result = await googleLogin(response.credential);
        if (result.success) {
            const redirect = searchParams.get("redirect") || "/dashboard";
            navigate(redirect);
        } else {
            toast.error(result.message || "Google sign-in failed");
        }
        setLoading(false);
    };


    const handleSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault();
        setLoading(true)

        let result;
        if(isLoginState){
            result = await login(email, password)
        }else{
            result = await register(name,email,password)
        }

        if(result.success){
            const redirect = searchParams.get("redirect") || "/dashboard";
            navigate(redirect)
        }else{
            toast.error(result.message || "Login failed")
        }
        setLoading(false)
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-8">
                    <Link to="/" className="flex items-center justify-center gap-2 group mb-10">
                        <ChartNoAxesColumnIcon />
                        <span className="text-xl tracking-tight text-foreground">Rank Pilot</span>
                    </Link>
                </div>

                {/* Form Card */}
                <div className="bg-card border border-border rounded-2xl p-8">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="text-center py-5">
                            <h1 className="text-2xl text-foreground">Welcome back</h1>
                            <p className="text-muted-foreground text-sm mt-1">{isLoginState ? "Sign in to your" : "Create an"} Rank Pilot account</p>
                        </div>

                        {!isLoginState && (
                            <label>
                                <div className="block text-sm text-foreground mb-1.5">Name</div>
                                <div className="relative">
                                    <User2Icon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Enter your name"
                                        className="w-full pl-11 pr-4 py-3 rounded-lg bg-muted/60 border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-sm"
                                    />
                                </div>
                            </label>
                        )}
                        <label>
                            <div className="block text-sm text-foreground mb-1.5 mt-4">Email</div>
                            <div className="relative">
                                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-muted/60 border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-sm"
                                />
                            </div>
                        </label>

                        <label>
                            <div className="block text-sm text-foreground mb-1.5 mt-4">Password</div>
                            <div className="relative">
                                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-muted/60 border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-sm"
                                />
                            </div>
                        </label>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 mt-5 rounded-lg bg-primary text-sm text-primary-foreground flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
                            id="login-submit-btn"
                            style={{ color: "var(--background)" }}
                        >
                            {loading ? <Loader2 size={18} className="animate-spin" /> : isLoginState ? "Sign In" : "Create Account"}
                        </button>
                    </form>

                    {hasGoogleClientId && (
                        <>
                            <div className="relative my-6">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-border/80" />
                                </div>
                                <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                                    <span className="bg-card px-3 text-muted-foreground">or continue with</span>
                                </div>
                            </div>
                            <div className="relative w-full h-11 rounded-lg overflow-hidden group">
                                <button
                                    type="button"
                                    tabIndex={-1}
                                    disabled={loading}
                                    className="w-full h-full rounded-lg bg-muted/50 border border-border text-foreground text-sm font-medium flex items-center justify-center gap-2.5 group-hover:bg-muted group-hover:border-primary/40 transition-all duration-200 disabled:opacity-50"
                                >
                                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                                        <path
                                            fill="#4285F4"
                                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                        />
                                        <path
                                            fill="#34A853"
                                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                        />
                                        <path
                                            fill="#FBBC05"
                                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                        />
                                        <path
                                            fill="#EA4335"
                                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                        />
                                    </svg>
                                    <span>Continue with Google</span>
                                </button>
                                <div className="absolute inset-0 flex items-center justify-center opacity-[0.01] cursor-pointer">
                                    <GoogleLogin
                                        onSuccess={handleGoogleSuccess}
                                        onError={() => toast.error("Google sign-in failed")}
                                        text="continue_with"
                                        shape="rectangular"
                                        size="large"
                                        width="384"
                                    />
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <p className="text-center text-sm text-muted-foreground mt-6">
                    {isLoginState ? "Don't have an account?" : "Already have an account?"}
                    <button onClick={() => setIsLoginState((prev) => !prev)} className="text-primary hover:underline font-medium pl-1">
                        {isLoginState ? "Sign up" : "Sign in"}
                    </button>
                </p>
            </div>
        </div>
    );
}
