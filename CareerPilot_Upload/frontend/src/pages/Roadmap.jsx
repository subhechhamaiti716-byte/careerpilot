import React, { useState, useEffect } from 'react';
import { Map, RefreshCw, CheckCircle, Circle, Calendar, ChevronRight, HelpCircle } from 'lucide-react';

export default function Roadmap({ token, user, targetRoleFilter, setTargetRoleFilter }) {
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [selectedRole, setSelectedRole] = useState(targetRoleFilter || user?.profile?.target_role || 'Backend Developer');

  const fetchRoadmap = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/roadmap', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setSteps(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoadmap();
  }, [token]);

  const handleToggleStep = async (stepId, currentStatus) => {
    const newStatus = currentStatus === 'Completed' ? 'Pending' : 'Completed';
    try {
      const res = await fetch(`/api/v1/roadmap/progress/${stepId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        // Update state locally
        setSteps(prev => prev.map(step => 
          step.id === stepId ? { ...step, status: newStatus } : step
        ));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegenerateRoadmap = async () => {
    setRegenerating(true);
    try {
      const res = await fetch(`/api/v1/roadmap/generate?role=${encodeURIComponent(selectedRole)}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setSteps(data || []);
      setTargetRoleFilter(selectedRole); // sync filter global state
    } catch (err) {
      console.error(err);
    } finally {
      setRegenerating(false);
    }
  };

  // Calculate percentage
  const total = steps.length;
  const completed = steps.filter(s => s.status === 'Completed').length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  if (loading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center space-y-4">
        <div className="h-10 w-10 rounded-full border-4 border-slate-800 border-t-purple-500 animate-spin"></div>
        <p className="text-sm text-slate-400">Loading learning path...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-display flex items-center gap-2">
            <Map className="h-8 w-8 text-pink-400" />
            Your Learning Roadmap
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Personalized sequential milestones constructed based on your target career profile gaps.
          </p>
        </div>

        {/* Regenerator Panel */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="glass-input px-3 py-2 rounded-xl text-xs text-slate-200"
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
          <button
            onClick={handleRegenerateRoadmap}
            disabled={regenerating}
            className="flex items-center gap-1.5 px-4.5 py-2 rounded-xl text-xs font-bold bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-200 transition-all shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            Regen
          </button>
        </div>
      </div>

      {steps.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Roadmap Timeline - 2 cols */}
          <div className="lg:col-span-2 space-y-6 relative pl-6 before:absolute before:left-2 before:top-4 before:bottom-4 before:w-[2px] before:bg-slate-900">
            {steps.map((step, index) => {
              const isDone = step.status === 'Completed';
              return (
                <div key={step.id} className="relative group">
                  {/* Timeline point */}
                  <button
                    onClick={() => handleToggleStep(step.id, step.status)}
                    className="absolute -left-8.5 top-1 h-5 w-5 rounded-full border bg-slate-950 flex items-center justify-center transition-all z-10"
                  >
                    {isDone ? (
                      <CheckCircle className="h-5 w-5 text-teal-400 bg-slate-950 rounded-full fill-teal-500/10" />
                    ) : (
                      <Circle className="h-4.5 w-4.5 text-slate-700 hover:text-purple-400 bg-slate-950 rounded-full" />
                    )}
                  </button>

                  {/* Card content */}
                  <div className={`glass-panel p-5 rounded-2xl border transition-all ${
                    isDone 
                      ? 'border-teal-500/15 bg-teal-500/5' 
                      : 'border-slate-850 hover:border-slate-800 hover:bg-slate-900/10'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Step {index + 1}</span>
                        <h3 className={`text-base font-bold text-slate-200 mt-0.5 ${isDone ? 'line-through text-slate-400' : ''}`}>
                          {step.step_title}
                        </h3>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-slate-950/60 px-2.5 py-1 rounded-md border border-slate-900 self-start sm:self-center shrink-0">
                        <Calendar className="h-3 w-3 text-purple-400" />
                        {step.estimated_time || '1 week'}
                      </span>
                    </div>

                    <p className={`text-xs text-slate-400 leading-relaxed mt-2.5 ${isDone ? 'text-slate-500 line-through' : ''}`}>
                      {step.step_title.toLowerCase().includes('learn') 
                        ? `Focus on standard programming syntax, build 3 mini projects using ${step.skill_name}, study standard design patterns, and test integrations.` 
                        : `Read documentation for ${step.skill_name}, understand configuration basics, set up container files, and run local pipelines.`}
                    </p>
                    
                    <div className="mt-3.5 flex justify-between items-center text-[10px] font-bold">
                      <span className="text-slate-500 uppercase tracking-wider">Focus: {step.skill_name}</span>
                      <button
                        onClick={() => handleToggleStep(step.id, step.status)}
                        className={`text-xs font-semibold px-3 py-1 rounded-lg border transition-all ${
                          isDone 
                            ? 'border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-200' 
                            : 'border-purple-500/20 bg-purple-600/10 text-purple-400 hover:bg-purple-600/20 hover:text-purple-300'
                        }`}
                      >
                        {isDone ? 'Mark Incomplete' : 'Mark Complete'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Progress Card - 1 col */}
          <div className="space-y-6">
            <div className="glass-panel p-6 rounded-2xl border border-slate-800 bg-slate-950/20 sticky top-36">
              <h3 className="text-base font-bold text-slate-200 mb-4">Roadmap Statistics</h3>
              
              <div className="space-y-4">
                {/* Dial/Progress bar */}
                <div>
                  <div className="flex justify-between items-baseline text-xs font-bold text-slate-400 mb-2">
                    <span>Roadmap Completion</span>
                    <span className="text-teal-400 text-lg">{percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-850">
                    <div 
                      className="bg-gradient-to-r from-purple-500 via-indigo-500 to-teal-500 h-full rounded-full transition-all duration-1000"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-slate-900 pt-4 mt-4">
                  <div className="text-center">
                    <p className="text-lg font-bold text-slate-300">{completed}</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mt-0.5">Completed</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-slate-300">{total - completed}</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mt-0.5">Remaining</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/10 text-[10px] text-purple-300/90 leading-normal">
                  💡 <strong>Recommendation:</strong> Complete your roadmap steps in sequence. Keep testing your skills by building minor portfolio projects using your newly learned tech.
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel p-10 rounded-2xl text-center space-y-3 max-w-md mx-auto">
          <HelpCircle className="h-10 w-10 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400 font-bold">No roadmap steps found</p>
          <p className="text-xs text-slate-500">
            Please run an analysis of your resume on the dashboard first, or select a target role above and click **Regen** to generate a roadmap.
          </p>
        </div>
      )}
    </div>
  );
}
