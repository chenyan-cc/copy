'use client';

interface LoginModalProps {
  onClose?: () => void;
}

export default function LoginModal({ onClose }: LoginModalProps) {
  return (
    <div className="fixed inset-0 bg-[rgba(0,0,0,0.6)] flex items-center justify-center z-[100]">
      <div className="w-[400px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] p-6 relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-[28px] h-[28px] rounded-full bg-[#2d2f34] flex items-center justify-center hover:bg-[#35373c] transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2 2l8 8M10 2l-8 8" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        {/* Logo */}
        <div className="flex flex-col items-center mb-8 mt-4">
          <div className="w-[64px] h-[64px] rounded-2xl bg-gradient-to-br from-[#00c8d4] to-[#0088aa] flex items-center justify-center mb-4">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path d="M16 4L28 16L16 28L4 16L16 4z" fill="white" />
              <path d="M16 8L24 16L16 24L8 16L16 8z" fill="#00c8d4" />
            </svg>
          </div>
          <h2 className="text-[20px] font-medium text-white">登录即梦AI</h2>
          <p className="text-[13px] text-[#8b8c8f] mt-2">开启你的AI创作之旅</p>
        </div>

        {/* Login options */}
        <div className="flex flex-col gap-3">
          <button className="w-full h-[44px] rounded-xl bg-[#00c8d4] text-white text-[15px] font-medium hover:bg-[#00b8c4] transition-colors">
            手机号登录
          </button>
          <button className="w-full h-[44px] rounded-xl bg-[#2d2f34] text-white text-[15px] font-medium hover:bg-[#35373c] transition-colors flex items-center justify-center gap-2">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 2a8 8 0 100 16 8 8 0 000-16z" stroke="#8b8c8f" strokeWidth="1.2" />
              <path d="M6 10h8M10 6v8" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            微信登录
          </button>
          <button className="w-full h-[44px] rounded-xl bg-[#2d2f34] text-white text-[15px] font-medium hover:bg-[#35373c] transition-colors flex items-center justify-center gap-2">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="8" stroke="#8b8c8f" strokeWidth="1.2" />
              <path d="M7 10l2 2 4-4" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            抖音登录
          </button>
        </div>

        {/* Terms */}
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
