import React from 'react';
import { FileText, ShieldAlert, Briefcase, Map, Compass } from 'lucide-react';

export default function LandingPage({ setCurrentPage, user }) {
  const features = [
    {
      icon: FileText,
      color: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
      title: 'Resume Scoring',
      desc: 'Upload your PDF resume and receive immediate AI score based on parsed structure, skills, and projects.'
    },
    {
      icon: ShieldAlert,
      color: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
      title: 'Skill Gap Detection',
      desc: 'Compare your extracted skills against modern target roles to pinpoint precisely what skills you need to learn.'
    },
    {
      icon: Briefcase,
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
      title: 'Live Job Matching',
      desc: 'Automatically crawl active job openings. Compute similarity scores to see which fits you best.'
    },
    {
      icon: Map,
      color: 'text-pink-400 bg-pink-500/10 border-pink-500/20',
      title: 'Learning Roadmap',
      desc: 'Receive a personalized, step-by-step roadmap to acquire missing skills and trace your learning progress.'
    }
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-6 py-12 max-w-6xl mx-auto">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mt-6 space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 text-xs font-semibold uppercase tracking-wider mb-2 animate-pulse">
          <Compass className="h-3.5 w-3.5" />
          Powered by Advanced NLP Models
        </div>
        
        <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-none bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-purple-400">
          Discover Your Career Potential with AI
        </h1>
        
        <p className="text-lg text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed">
          Upload your resume to check your score, extract your technical skill inventory, analyze gaps for target roles, and secure live job opportunities.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <button
            onClick={() => setCurrentPage(user ? 'dashboard' : 'auth')}
            className="w-full sm:w-auto text-base font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-8 py-3.5 rounded-xl shadow-xl shadow-purple-500/20 glow-button transition-all duration-200"
          >
            Get Started Free
          </button>
          <button
            onClick={() => setCurrentPage('trends')}
            className="w-full sm:w-auto text-base font-bold glass-panel border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 px-8 py-3.5 rounded-xl transition-all duration-200"
          >
            Explore Market Trends
          </button>
        </div>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full mt-24">
        {features.map((f, i) => {
          const Icon = f.icon;
          return (
            <div 
              key={i} 
              className="glass-panel glass-panel-hover p-6 rounded-2xl flex flex-col justify-between"
            >
              <div>
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center border ${f.color} mb-5`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-200 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Footer Info */}
      <div className="mt-20 border-t border-slate-900/60 pt-6 text-center text-xs text-slate-500 w-full max-w-sm">
        © 2026 CareerPilot. Free & Open Source Local Engine.
      </div>
    </div>
  );
}
