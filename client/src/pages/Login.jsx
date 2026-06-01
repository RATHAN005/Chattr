import { useState } from "react";
import axios from "axios";
import { LogIn } from "lucide-react";

function Login({ setUser }) {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [file, setFile] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (isLogin) {
                const response = await axios.post("http://localhost:5000/api/auth/login", {
                    username, password
                });
                localStorage.setItem("token", response.data.token);
                setUser(response.data.user);
            } else {
                const formData = new FormData();
                formData.append("username", username);
                formData.append("password", password);
                if (file) {
                    formData.append("profileImage", file);
                }

                await axios.post("http://localhost:5000/api/auth/register", formData, {
                    headers: { "Content-Type": "multipart/form-data" }
                });
                
                const loginRes = await axios.post("http://localhost:5000/api/auth/login", {
                    username, password
                });
                localStorage.setItem("token", loginRes.data.token);
                setUser(loginRes.data.user);
            }
        } catch (err) {
            setError(err.response?.data?.message || "An error occurred");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-brand-gray-50 dark:bg-brand-gray-900 font-sans p-4">
            <div className="bg-brand-white dark:bg-brand-black w-full max-w-sm border border-brand-gray-200 dark:border-brand-gray-800 shadow-sm p-8">
                <div className="flex items-center justify-center mb-8">
                    <div className="border-2 border-brand-black dark:border-brand-white p-3">
                        <LogIn size={28} className="text-brand-black dark:text-brand-white" />
                    </div>
                </div>
                
                <h1 className="text-xl font-bold text-center mb-8 tracking-tight text-brand-black dark:text-brand-white uppercase">
                    Authenticate
                </h1>
                
                <div className="flex mb-8 border-b border-brand-gray-200 dark:border-brand-gray-800">
                    <button 
                        className={`flex-1 pb-3 text-sm font-semibold tracking-wide uppercase transition-colors ${isLogin ? 'text-brand-black dark:text-brand-white border-b-2 border-brand-black dark:border-brand-white' : 'text-brand-gray-300 dark:text-brand-gray-800'}`}
                        onClick={() => setIsLogin(true)}
                        type="button"
                    >
                        Sign In
                    </button>
                    <button 
                        className={`flex-1 pb-3 text-sm font-semibold tracking-wide uppercase transition-colors ${!isLogin ? 'text-brand-black dark:text-brand-white border-b-2 border-brand-black dark:border-brand-white' : 'text-brand-gray-300 dark:text-brand-gray-800'}`}
                        onClick={() => setIsLogin(false)}
                        type="button"
                    >
                        Register
                    </button>
                </div>

                {error && <div className="bg-brand-black text-brand-white dark:bg-brand-white dark:text-brand-black p-3 mb-6 text-sm font-medium">{error}</div>}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-xs font-bold text-brand-gray-800 dark:text-brand-gray-300 mb-2 uppercase tracking-wide">Username</label>
                        <input
                            type="text"
                            className="w-full p-3 border border-brand-gray-200 dark:border-brand-gray-800 bg-transparent text-brand-black dark:text-brand-white focus:outline-none focus:border-brand-black dark:focus:border-brand-white transition-colors rounded-none"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-brand-gray-800 dark:text-brand-gray-300 mb-2 uppercase tracking-wide">Password</label>
                        <input
                            type="password"
                            className="w-full p-3 border border-brand-gray-200 dark:border-brand-gray-800 bg-transparent text-brand-black dark:text-brand-white focus:outline-none focus:border-brand-black dark:focus:border-brand-white transition-colors rounded-none"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    {!isLogin && (
                        <div>
                            <label className="block text-xs font-bold text-brand-gray-800 dark:text-brand-gray-300 mb-2 uppercase tracking-wide">Avatar (Optional)</label>
                            <input
                                type="file"
                                accept="image/*"
                                className="w-full p-2 text-sm border border-brand-gray-200 dark:border-brand-gray-800 bg-transparent text-brand-black dark:text-brand-white focus:outline-none rounded-none file:mr-4 file:py-2 file:px-4 file:border-0 file:text-xs file:font-semibold file:bg-brand-black file:text-brand-white dark:file:bg-brand-white dark:file:text-brand-black hover:file:opacity-90 cursor-pointer"
                                onChange={(e) => setFile(e.target.files[0])}
                            />
                        </div>
                    )}
                    <button 
                        type="submit" 
                        disabled={loading}
                        className="w-full bg-brand-black text-brand-white dark:bg-brand-white dark:text-brand-black font-bold py-4 px-4 uppercase tracking-widest text-sm hover:opacity-90 transition-opacity mt-2 disabled:opacity-50"
                    >
                        {loading ? "Processing..." : (isLogin ? "Enter" : "Submit")}
                    </button>
                </form>
            </div>
        </div>
    );
}
export default Login;