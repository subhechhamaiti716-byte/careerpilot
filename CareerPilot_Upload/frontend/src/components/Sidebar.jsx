import React from 'react';
import { 
  LayoutDashboard, 
  Briefcase, 
  Map, 
  TrendingUp, 
  Award, 
  FileCheck,
  UserSquare2
} from 'lucide-react';

export default function Sidebar({ currentPage, setCurrentPage }) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'recommendations', label: 'Recommendations', icon: Award },
    { id: 'jobs', label: 'Live Jobs', icon: Briefcase },
    { id: 'roadmap', label: 'Learning Roadmap', icon: Map },
    { id: 'trends', label: 'Market Trends', icon: TrendingUp },
  ];

  return (
    <aside className="w-64 border-r border-slate-900 bg-slate-950/40 p-4 h-[calc(100vh-4rem)] sticky top-16 flex flex-col justify-between">
      <div className="space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                isActive 
                  ? 'bg-purple-600/15 text-purple-300 border-l-2 border-purple-500 shadow-inner' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
              }`}
            >
              <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-purple-400' : 'text-slate-400'}`} />
              {item.label}
            </button>
          );
        })}
      </div>
      
      {/* Sidebar Footer info */}
      <div className="glass-panel p-3 rounded-xl border border-slate-800 bg-slate-950/20 text-center">
        <p className="text-[10px] text-slate-500 font-medium">CareerPilot AI v1.0</p>
        <p className="text-[9px] text-slate-600 mt-0.5">Powered by spaCy & FastAPI</p>
      </div>
    </aside>
  );
}
