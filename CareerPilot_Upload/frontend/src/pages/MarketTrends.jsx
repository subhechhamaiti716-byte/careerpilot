import React, { useState, useEffect } from 'react';
import { TrendingUp, RefreshCw, BarChart2, DollarSign, MapPin, Sparkles } from 'lucide-react';

export default function MarketTrends({ token, user }) {
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState(user?.profile?.target_role || 'Backend Developer');

  const fetchTrends = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/analytics/trends?role=${encodeURIComponent(selectedRole)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setTrends(data || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrends();
  }, [token, selectedRole]);

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-display flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-teal-400" />
            Market Trend Intelligence
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Realtime market insights, skill demands, and salary predictions based on live postings metadata.
          </p>
        </div>

        {/* Filter */}
        <select
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
          className="glass-input px-3 py-2 rounded-xl text-xs text-slate-200 w-full sm:w-48"
        >
          <option value="Backend Developer">Backend Developer</option>
          <option value="Frontend Developer">Frontend Developer</option>
          <option value="Fullstack Developer">Fullstack Developer</option>
          <option value="DevOps Engineer">DevOps Engineer</option>
          <option value="Data Analyst">Data Analyst</option>
          <option value="Data Scientist">Data Scientist</option>
          <option value="Mobile Developer">Mobile Developer</option>
          <option value="UI/UX Designer">UI/UX Designer</option>
        </select>
      </div>

      {loading ? (
        <div className="h-96 flex flex-col items-center justify-center space-y-4">
          <div className="h-10 w-10 rounded-full border-4 border-slate-800 border-t-teal-500 animate-spin"></div>
          <p className="text-sm text-slate-400 font-medium">Aggregating market trend index...</p>
        </div>
      ) : trends ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Skill Demand Chart - 2 cols */}
          <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-850 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-200 mb-6 flex items-center gap-2">
                <BarChart2 className="h-5 w-5 text-purple-400" />
                Trending Skills Demand (Job Mentions %)
              </h3>
              
              <div className="space-y-4.5">
                {Object.entries(trends.skills_demand || {}).map(([skill, val]) => {
                  const percent = parseInt(val.replace('%', ''));
                  return (
                    <div key={skill} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-300">{skill}</span>
                        <span className="text-purple-400">{val}</span>
                      </div>
                      <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-1000"
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-900 pt-4 mt-6 text-[10px] text-slate-500 leading-normal flex items-start gap-1.5">
              <Sparkles className="h-4 w-4 text-purple-400 shrink-0 mt-0.5" />
              <span>
                <strong>AI Insight:</strong> Learning <strong>{Object.keys(trends.skills_demand || {})[0]}</strong> will increase your matching compatibility score with open jobs by approximately 25%.
              </span>
            </div>
          </div>

          {/* Salary & Location stats - 1 col */}
          <div className="space-y-6">
            
            {/* Salary Growth Card */}
            <div className="glass-panel p-6 rounded-2xl border border-slate-850">
              <h3 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-teal-400" />
                Salary Trend Growth
              </h3>
              <div className="space-y-4">
                {Object.entries(trends.salary_growth || {}).map(([year, sal]) => (
                  <div key={year} className="flex justify-between items-center py-2 border-b border-slate-900 last:border-none">
                    <span className="text-xs font-bold text-slate-500">{year} Average</span>
                    <span className="text-sm font-bold text-slate-300">{sal}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* City Distribution Card */}
            <div className="glass-panel p-6 rounded-2xl border border-slate-850">
              <h3 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-blue-400" />
                City Opportunity Share
              </h3>
              <div className="space-y-3.5">
                {Object.entries(trends.city_distribution || {}).map(([city, val]) => {
                  const percent = parseInt(val.replace('%', ''));
                  return (
                    <div key={city} className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-400 w-20 shrink-0">{city}</span>
                      <div className="flex-1 bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className="bg-blue-500 h-full rounded-full transition-all duration-1000"
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                      <span className="text-xs font-bold text-slate-500 w-8 text-right">{val}</span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>
      ) : (
        <div className="glass-panel p-10 rounded-2xl text-center">
          <p className="text-sm text-slate-400 font-bold">No trends data available</p>
        </div>
      )}
    </div>
  );
}
