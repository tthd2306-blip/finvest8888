import { Link, useNavigate } from "react-router-dom";
import { TrendingUp, ArrowRight } from "lucide-react";
import React, { useState } from "react";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate login
    navigate("/app");
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none">
              <defs>
                <linearGradient id="finvest-grad-login" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="50%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
              <path d="M12 22C12 16.4772 7.52285 12 2 12C7.52285 12 12 7.52285 12 2C12 7.52285 16.4772 12 22 12C16.4772 12 12 16.4772 12 22Z" fill="url(#finvest-grad-login)" />
              <path d="M19.5 8.5C19.5 6.567 17.933 5 16 5C17.933 5 19.5 3.433 19.5 1.5C19.5 3.433 21.067 5 23 5C21.067 5 19.5 6.567 19.5 8.5Z" fill="#06b6d4" />
              <path d="M4.5 22.5C4.5 20.567 2.933 19 1 19C2.933 19 4.5 17.433 4.5 15.5C4.5 17.433 6.067 19 8 19C6.067 19 4.5 20.567 4.5 22.5Z" fill="#a855f7" />
            </svg>
            <span className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-[#a855f7] via-[#3b82f6] to-[#06b6d4] tracking-tight">
              FinVest
            </span>
          </Link>
          <h2 className="text-2xl font-bold text-white mb-2">Đăng nhập</h2>
          <p className="text-slate-400 text-sm">Chào mừng bạn quay trở lại. Vui lòng đăng nhập.</p>
        </div>

        <form onSubmit={handleLogin} className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Ex: phaiyen2709@gmail.com"
                className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Mật khẩu</label>
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center justify-between mt-6 mb-8">
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-400 hover:text-slate-300">
              <input type="checkbox" className="rounded border-white/10 bg-slate-950 text-cyan-500 focus:ring-cyan-500 focus:ring-offset-slate-900" />
              Ghi nhớ đăng nhập
            </label>
            <a href="#" className="text-sm text-cyan-400 hover:text-cyan-300 font-medium">Quên mật khẩu?</a>
          </div>

          <button type="submit" className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white rounded-xl py-3 font-semibold transition-all shadow-[0_0_20px_rgba(34,211,238,0.2)] flex items-center justify-center gap-2">
            Đăng nhập <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
