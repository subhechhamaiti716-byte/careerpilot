import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Search, 
  MapPin, 
  Bookmark, 
  BookmarkCheck, 
  ExternalLink,
  Filter,
  CheckCircle,
  HelpCircle,
  Tag
} from 'lucide-react';

export default function LiveJobs({ token, user, searchQuery, setSearchQuery }) {
  const [jobs, setJobs] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [activeTab, setActiveTab] = useState('search'); // search or saved
  const [locationQuery, setLocationQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const url = `/api/v1/jobs/live?role=${encodeURIComponent(searchQuery)}&location=${encodeURIComponent(locationQuery)}`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setJobs(data || []);
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedJobs = async () => {
    try {
      const res = await fetch('/api/v1/saved-jobs', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setSavedJobs(data || []);
    } catch (err) {
      console.error('Error fetching saved jobs:', err);
    }
  };

  useEffect(() => {
    fetchJobs();
    fetchSavedJobs();
  }, [token, searchQuery]); // Auto-fetch when target role query changes from recommendations

  const handleSaveJob = async (jobId) => {
    try {
      const res = await fetch('/api/v1/saved-jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ job_id: jobId })
      });

      if (res.ok) {
        fetchSavedJobs();
      }
    } catch (err) {
      console.error('Error saving job:', err);
    }
  };

  const handleRemoveSavedJob = async (jobId) => {
    try {
      const res = await fetch(`/api/v1/saved-jobs/${jobId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        fetchSavedJobs();
      }
    } catch (err) {
      console.error('Error removing saved job:', err);
    }
  };

  const isJobSaved = (jobId) => {
    return savedJobs.some(sj => sj.job?.id === jobId);
  };

  return (
    <div className="space-y-8 p-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-display flex items-center gap-2">
            <Briefcase className="h-8 w-8 text-blue-400" />
            Live Opportunities
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse match-score calculated job openings from our integrated index.
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-900">
          <button
            onClick={() => setActiveTab('search')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'search' 
                ? 'bg-purple-600/25 text-purple-300' 
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Search Openings
          </button>
          <button
            onClick={() => {
              setActiveTab('saved');
              fetchSavedJobs();
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'saved' 
                ? 'bg-purple-600/25 text-purple-300' 
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved Jobs ({savedJobs.length})
          </button>
        </div>
      </div>

      {activeTab === 'search' ? (
        <>
          {/* Search Inputs */}
          <div className="glass-panel p-4 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-4 border border-slate-800">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search roles (e.g. React, Backend)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full glass-input pl-10 pr-4 py-2.5 rounded-xl text-xs text-slate-200 placeholder-slate-600"
              />
            </div>
            
            <div className="relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="Filter locations (e.g. Bangalore, Remote)..."
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                className="w-full glass-input pl-10 pr-4 py-2.5 rounded-xl text-xs text-slate-200 placeholder-slate-600"
              />
            </div>

            <button
              onClick={fetchJobs}
              className="py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg transition-all"
            >
              Filter Listings
            </button>
          </div>

          {/* Job List */}
          {loading ? (
            <div className="h-60 flex flex-col items-center justify-center space-y-3">
              <div className="h-8 w-8 rounded-full border-4 border-slate-800 border-t-purple-500 animate-spin"></div>
              <p className="text-xs text-slate-500">Searching listings database...</p>
            </div>
          ) : jobs.length > 0 ? (
            <div className="space-y-4">
              {jobs.map((job) => {
                const saved = isJobSaved(job.id);
                return (
                  <div key={job.id} className="glass-panel p-5 rounded-2xl border border-slate-800/80 hover:border-slate-700 transition-all flex flex-col justify-between gap-5 md:flex-row md:items-center">
                    
                    {/* Job Details */}
                    <div className="space-y-3 flex-1">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-slate-200">{job.title}</h3>
                          
                          {/* Match score pill */}
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            job.match_score >= 70 
                              ? 'bg-teal-500/10 border-teal-500/35 text-teal-400' 
                              : job.match_score >= 40 
                              ? 'bg-purple-500/10 border-purple-500/35 text-purple-400' 
                              : 'bg-slate-800 border-slate-700 text-slate-400'
                          }`}>
                            {job.match_score}% Match
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 font-semibold mt-1">
                          {job.company_name} • <span className="text-slate-500">{job.location || 'Remote'}</span>
                        </p>
                      </div>

                      {/* Display matched and missing skill tags */}
                      <div className="space-y-2">
                        {job.matched_skills && job.matched_skills.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider mr-1">Matched:</span>
                            {job.matched_skills.map((s, i) => (
                              <span key={i} className="text-[10px] px-2 py-0.5 bg-teal-500/5 text-teal-300 border border-teal-500/15 rounded-md">
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                        {job.missing_skills && job.missing_skills.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold text-red-400/80 uppercase tracking-wider mr-1">Missing:</span>
                            {job.missing_skills.map((s, i) => (
                              <span key={i} className="text-[10px] px-2 py-0.5 bg-red-500/5 text-red-300/80 border border-red-500/15 rounded-md">
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Salary & Actions */}
                    <div className="flex items-center justify-between md:flex-col md:items-end gap-3 shrink-0 pt-4 md:pt-0 border-t border-slate-900 md:border-none">
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider text-left md:text-right">Estimated Salary</p>
                        <p className="text-sm font-bold text-slate-300 mt-0.5">
                          {job.salary_min ? `₹${(job.salary_min/100000).toFixed(0)}L` : '₹6L'} - {job.salary_max ? `₹${(job.salary_max/100000).toFixed(0)}L` : '₹12L'} PA
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Bookmark Button */}
                        <button
                          onClick={() => saved ? handleRemoveSavedJob(job.id) : handleSaveJob(job.id)}
                          className={`h-9 w-9 flex items-center justify-center rounded-xl border transition-all ${
                            saved 
                              ? 'border-purple-500/35 bg-purple-500/10 text-purple-300' 
                              : 'border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                          }`}
                        >
                          {saved ? <BookmarkCheck className="h-4.5 w-4.5" /> : <Bookmark className="h-4.5 w-4.5" />}
                        </button>

                        {/* Apply Link */}
                        <a
                          href={job.job_url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-md shadow-purple-500/10"
                        >
                          Apply
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass-panel p-10 rounded-2xl text-center space-y-2 max-w-sm mx-auto">
              <HelpCircle className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-sm text-slate-400 font-bold">No jobs matched your search</p>
              <p className="text-xs text-slate-500">Try modifying your role or location filter criteria.</p>
            </div>
          )}
        </>
      ) : (
        /* Saved Bookmarked Jobs Tab */
        savedJobs.length > 0 ? (
          <div className="space-y-4">
            {savedJobs.map((sj) => (
              <div key={sj.id} className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-200">{sj.job?.title}</h3>
                  <p className="text-xs text-slate-400 font-semibold">
                    {sj.job?.company_name} • <span className="text-slate-500">{sj.job?.location || 'Remote'}</span>
                  </p>
                  <p className="text-[10px] text-slate-500 mt-2">Bookmarked on {new Date(sj.saved_at).toLocaleDateString()}</p>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleRemoveSavedJob(sj.job?.id)}
                    className="text-xs font-semibold px-4 py-2 border border-red-500/20 bg-red-500/5 text-red-400 rounded-xl hover:bg-red-500/10 transition-all"
                  >
                    Remove
                  </button>
                  <a
                    href={sj.job?.job_url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 border border-slate-850 hover:bg-slate-800 text-xs font-bold rounded-xl text-slate-200 transition-all"
                  >
                    Apply
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-panel p-10 rounded-2xl text-center space-y-2 max-w-sm mx-auto">
            <Bookmark className="h-8 w-8 text-slate-600 mx-auto animate-pulse" />
            <p className="text-sm text-slate-400 font-bold">No saved jobs found</p>
            <p className="text-xs text-slate-500">Go to the search tab and bookmark job openings to view them here.</p>
          </div>
        )
      )}
    </div>
  );
}
