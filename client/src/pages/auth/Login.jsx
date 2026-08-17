import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ErrorBanner } from "../../components/Feedback";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(user.role === "ADMIN" ? "/admin/dashboard" : "/author/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    if (role === "author") {
      setEmail("priya.sharma@email.com");
    } else {
      setEmail("admin@bookleaf.com");
    }
    setPassword("password123");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-brand-600">BookLeaf</h1>
          <p className="text-sm text-slate-500 mt-1">Author Support & Communication Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <ErrorBanner message={error} />

          <div>
            <label className="text-sm font-medium text-slate-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-600 hover:bg-brand-700 text-white font-medium py-2 rounded-lg text-sm disabled:opacity-60"
          >
            {submitting ? "Logging in..." : "Log In"}
          </button>
        </form>

        <div className="mt-4 bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-500">
          <p className="font-medium text-slate-600 mb-2">Demo credentials (password: password123)</p>
          <div className="flex gap-2">
            <button onClick={() => fillDemo("author")} className="px-2 py-1 border rounded-md hover:bg-slate-50">
              Fill Author Login
            </button>
            <button onClick={() => fillDemo("admin")} className="px-2 py-1 border rounded-md hover:bg-slate-50">
              Fill Admin Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
