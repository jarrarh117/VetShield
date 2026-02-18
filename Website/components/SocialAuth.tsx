
import React from 'react';

interface SocialAuthProps {
  onGoogleAuth: () => void;
  isLoading?: boolean;
}

const SocialAuth: React.FC<SocialAuthProps> = ({ onGoogleAuth, isLoading }) => {
  return (
    <div className="space-y-5">
      <div className="relative py-2">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/5"></div>
        </div>
        <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-[0.3em]">
          <span className="bg-[#0a0f1e] px-4 text-slate-500">Secure Third-Party Entry</span>
        </div>
      </div>

      <button
        onClick={onGoogleAuth}
        disabled={isLoading}
        className="group w-full flex items-center justify-center gap-4 px-6 py-4 bg-white hover:bg-slate-50 text-slate-900 rounded-2xl font-bold transition-all duration-300 transform hover:-translate-y-1 hover:shadow-[0_15px_30px_rgba(0,0,0,0.3)] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed border-2 border-transparent hover:border-violet-500/20"
      >
        <div className="relative transition-transform group-hover:scale-110 duration-300">
            <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
            />
            <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
            />
            <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                fill="#FBBC05"
            />
            <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 6.27l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
            />
            </svg>
        </div>
        <span className="tracking-wide">Continue with Google</span>
      </button>
    </div>
  );
};

export default SocialAuth;
