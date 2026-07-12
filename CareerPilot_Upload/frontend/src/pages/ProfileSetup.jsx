import React, { useState } from 'react';
import { Briefcase, MapPin, User, ChevronRight } from 'lucide-react';

export default function ProfileSetup({ user, token, onComplete, setCurrentPage }) {
  const [experience, setExperience] = useState(user?.profile?.experience || 'Entry Level (< 1 year)');
  const [targetRole, setTargetRole] = useState(user?.profile?.target_role || 'Backend Developer');
  const [location, setLocation] = useState(user?.profile?.preferred_location || '');
  const [jobType, setJobType] = useState(user?.profile?.job_type || 'Remote');
  const [salary, setSalary] = useState(user?.profile?.expected_salary || 600000);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/v1/users/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          experience,
          target_role: targetRole,
          preferred_location: location,
          job_type: jobType,
          expected_salary: parseInt(salary)
        })
      });

      if (!res.ok) {
        throw new Error('Failed to update profile');
      }

      onComplete(); // Triggers a reload of profile data in parent App
      setCurrentPage('dashboard');
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-6 py-12">
      <div className="w-full max-w-lg glass-panel p-8 rounded-2xl border border-slate-800 shadow-2xl relative overflow-hidden">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-100 font-display">Configure Career Profile</h2>
          <p className="text-sm text-slate-400 mt-1">Let CareerPilot align job recommendations with your career goals</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Experience Level</label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full glass-input px-3.5 py-3 rounded-xl text-sm text-slate-200"
              >
                <option value="Entry Level (< 1 year)">Entry Level (&lt; 1 year)</option>
                <option value="Junior Level (1-2 years)">Junior Level (1-2 years)</option>
                <option value="Mid Level (2-5 years)">Mid Level (2-5 years)</option>
                <option value="Senior Level (5+ years)">Senior Level (5+ years)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Target Job Role</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full glass-input px-3.5 py-3 rounded-xl text-sm text-slate-200"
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Preferred Location</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="e.g. Bangalore, Remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full glass-input pl-9 pr-3 py-3 rounded-xl text-sm text-slate-200 placeholder-slate-600"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Job Preference</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full glass-input px-3.5 py-3 rounded-xl text-sm text-slate-200"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Expected Salary (INR per annum)
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="200000"
                max="3000000"
                step="50000"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                className="flex-1 accent-purple-500 h-1.5 rounded-lg bg-slate-800"
              />
              <span className="text-sm font-bold text-purple-300 w-24 text-right">
                ₹{(salary / 100000).toFixed(1)} LPA
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-6 border-t border-slate-900 mt-6">
            <button
              type="button"
              onClick={() => setCurrentPage('dashboard')}
              className="text-sm font-semibold text-slate-400 hover:text-slate-200 transition-all"
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-1.5 py-3 px-6 rounded-xl text-sm font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-500/10 glow-button transition-all duration-200 disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save & Continue'}
              {!loading && <ChevronRight className="h-4.5 w-4.5" />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
