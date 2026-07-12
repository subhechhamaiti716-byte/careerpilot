import React, { useState, useEffect } from 'react';
import { Award, ArrowRight, TrendingUp, Sparkles, Map, Briefcase, HelpCircle } from 'lucide-react';

export default function Recommendations({ token, setCurrentPage, setTargetRoleFilter, setJobSearchQuery }) {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        const res = await fetch('/api/v1/ai/predict-role', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setRecommendations(data.recommended_roles || []);
      } catch (err) {
        console.error('Error fetching recommendations:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [token]);

  const handleAction = (role, page) => {
    if (page === 'roadmap') {
      setTargetRoleFilter(role);
      setCurrentPage('roadmap');
    } else if (page === 'jobs') {
      setJobSearchQuery(role);
      setCurrentPage('jobs');
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center space-y-4">
        <div className="h-10 w-10 rounded-full border-4 border-slate-800 border-t-purple-500 animate-spin"></div>
        <p className="text-sm text-slate-400">Analyzing career paths...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-slate-100 font-display flex items-center gap-2">
          <Award className="h-8 w-8 text-purple-400" />
          Recommended Career Paths
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Based on the skills extracted from your resume, we have matched your profile with major tech roles.
        </p>
      </div>

      {recommendations.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {recommendations.map((item, index) => {
            const isBest = index === 0;
            return (
              <div 
                key={index} 
                className={`glass-panel p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden border ${
                  isBest ? 'border-purple-500/25 shadow-lg shadow-purple-500/5' : 'border-slate-800'
                }`}
              >
                {/* Best match badge */}
                {isBest && (
                  <div className="absolute top-0 right-0 bg-gradient-to-l from-purple-500 to-indigo-500 text-white text-[9px] font-bold uppercase tracking-wider py-1 px-3.5 rounded-bl-xl flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    Best Match
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-200">{item.role}</h3>
                    <p className="text-xs text-slate-500 font-medium mt-1">IT & Software Development</p>
                  </div>

                  {/* Match score gauge */}
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-400">Profile Match Score</span>
                      <span className={item.match_score >= 70 ? 'text-teal-400' : item.match_score >= 40 ? 'text-purple-400' : 'text-slate-400'}>
                        {item.match_score}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${
                          isBest ? 'bg-gradient-to-r from-purple-500 to-indigo-500' : 'bg-slate-700'
                        }`}
                        style={{ width: `${item.match_score}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Detail pills */}
                  <div className="grid grid-cols-2 gap-3 bg-slate-950/40 p-3 rounded-xl border border-slate-900">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Salary Range</p>
                      <p className="text-sm font-bold text-slate-300 mt-0.5">{item.salary_range}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Market Demand</p>
                      <p className="text-sm font-bold text-slate-300 mt-0.5 flex items-center gap-1">
                        <TrendingUp className="h-3.5 w-3.5 text-teal-400" />
                        {item.demand_level}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 mt-6 pt-4 border-t border-slate-900">
                  <button
                    onClick={() => handleAction(item.role, 'roadmap')}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 hover:bg-slate-900/20 text-xs font-bold transition-all"
                  >
                    <Map className="h-4 w-4 text-pink-400" />
                    View Roadmap
                  </button>
                  <button
                    onClick={() => handleAction(item.role, 'jobs')}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-purple-600/10 hover:bg-purple-600/20 text-purple-300 text-xs font-bold transition-all border border-purple-500/10"
                  >
                    <Briefcase className="h-4 w-4 text-purple-400" />
                    Search Jobs
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel p-10 rounded-2xl text-center space-y-3 max-w-md mx-auto">
          <HelpCircle className="h-10 w-10 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400 font-bold">No recommendations generated yet</p>
          <p className="text-xs text-slate-500">Please upload your resume on the dashboard to trigger AI job role matching.</p>
          <button
            onClick={() => setCurrentPage('dashboard')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl shadow-lg transition-all"
          >
            Upload Resume
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
