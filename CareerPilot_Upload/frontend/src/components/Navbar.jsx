import React from 'react';
import { Compass, User, LogOut, FileText } from 'lucide-react';

export default function Navbar({ user, onLogout, currentPage, setCurrentPage }) {
  return (
    <header className="glass-panel sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-6">
        {/* Logo */}
        <div 
          className="flex items-center gap-2.5 cursor-pointer" 
          onClick={() => user ? setCurrentPage('dashboard') : setCurrentPage('landing')}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/25">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-purple-400">
              CareerPilot
            </span>
            <span className="text-[10px] block font-semibold text-purple-400 tracking-wider uppercase -mt-1">
              AI Job Intelligence
            </span>
          </div>
        </div>

        {/* Search bar & profile */}
        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              {/* User Profile display */}
              <div className="flex items-center gap-3 pl-4 border-l border-slate-800">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-600/20 text-purple-300 border border-purple-500/30">
                  <User className="h-4.5 w-4.5" />
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-slate-200">{user.full_name}</p>
                  <p className="text-[10px] text-slate-400 truncate max-w-[120px]">{user.email}</p>
                </div>
              </div>
              
              {/* Log out */}
              <button 
                onClick={onLogout}
                className="flex items-center justify-center h-9 w-9 rounded-lg border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition-all duration-200"
                title="Log out"
              >
                <LogOut className="h-4.5 w-4.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setCurrentPage('auth')} 
                className="text-sm font-semibold text-slate-300 hover:text-white transition-all px-4 py-2"
              >
                Login
              </button>
              <button 
                onClick={() => setCurrentPage('auth')} 
                className="text-sm font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl shadow-lg shadow-purple-500/10 glow-button transition-all duration-200"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
