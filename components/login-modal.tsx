'use client';

import { useState } from 'react';

interface LoginModalProps {
  onClose?: () => void;
  onLogin?: (user: any) => void;
}

export default function LoginModal({ onClose, onLogin }: LoginModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const url = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body: any = { email, password };
      if (mode === 'register') {
        body.username = username || email.split('@')[0];
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '操作失败');
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onLogin?.(data.user);
      onClose?.();
    } catch (err) {
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[rgba(0,0,0,0.6)] flex items-center justify-center z-[100]">
      <div className="w-[400px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-[28px] h-[28px] rounded-full bg-[#2d2f34] flex items-center justify-center hover:bg-[#35373c] transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2 2l8 8M10 2l-8 8" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        <div className="flex flex-col items-center mb-8 mt-4">
          <div className="w-[64px] h-[64px] rounded-2xl bg-gradient-to-br from-[#00c8d4] to-[#0088aa] flex items-center justify-center mb-4">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path d="M16 4L28 16L16 28L4 16L16 4z" fill="white" />
              <path d="M16 8L24 16L16 24L8 16L16 8z" fill="#00c8d4" />
            </svg>
          </div>
          <h2 className="text-[20px] font-medium text-white">
            {mode === 'login' ? '登录口袋画匠AI' : '注册口袋画匠AI'}
          </h2>
          <p className="text-[13px] text-[#8b8c8f] mt-2">
            {mode === 'login' ? '心中有想法，口袋有画匠' : '创建账号，开启创作之旅'}
          </p>
        </div>

        {error && (
          <div className="mb-4 px-4 py-2 rounded-lg bg-[rgba(255,71,87,0.1)] border border-[rgba(255,71,87,0.2)] text-[13px] text-[#ff4757] text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-3">
            {mode === 'register' && (
              <input
                type="text"
                placeholder="用户名"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-[44px] px-4 rounded-xl bg-[#2d2f34] border border-[rgba(255,255,255,0.08)] text-white text-[14px] placeholder:text-[#8b8c8f] outline-none focus:border-[#00c8d4] transition-colors"
              />
            )}
            <input
              type={mode === 'login' ? 'text' : 'email'}
              placeholder={mode === 'login' ? '用户名或邮箱' : '邮箱地址'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-[44px] px-4 rounded-xl bg-[#2d2f34] border border-[rgba(255,255,255,0.08)] text-white text-[14px] placeholder:text-[#8b8c8f] outline-none focus:border-[#00c8d4] transition-colors"
              required
            />
            <input
              type="password"
              placeholder="密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-[44px] px-4 rounded-xl bg-[#2d2f34] border border-[rgba(255,255,255,0.08)] text-white text-[14px] placeholder:text-[#8b8c8f] outline-none focus:border-[#00c8d4] transition-colors"
              required
              minLength={6}
            />
            <button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full h-[44px] rounded-xl bg-[#00c8d4] text-white text-[15px] font-medium hover:bg-[#00b8c4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '处理中...' : mode === 'login' ? '登录' : '注册'}
            </button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <span className="text-[13px] text-[#8b8c8f]">
            {mode === 'login' ? '还没有账号？' : '已有账号？'}
            <button
              onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
              className="text-[#00c8d4] hover:underline ml-1"
            >
              {mode === 'login' ? '立即注册' : '去登录'}
            </button>
          </span>
        </div>

        <p className="text-[11px] text-[#8b8c8f] text-center mt-6 leading-[16px]">
          登录即代表你同意{' '}
          <a href="#" className="text-[#00c8d4] hover:underline">用户协议</a>
          {' '}和{' '}
          <a href="#" className="text-[#00c8d4] hover:underline">隐私政策</a>
        </p>
      </div>
    </div>
  );
}
