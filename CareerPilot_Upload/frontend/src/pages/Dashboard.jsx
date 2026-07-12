import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  UploadCloud, 
  Plus, 
  Minus, 
  BrainCircuit, 
  Map, 
  Briefcase, 
  AlertCircle,
  FileCheck,
  CheckCircle,
  TrendingUp,
  Settings
} from 'lucide-react';

export default function Dashboard({ user, token, onReloadUser, setCurrentPage }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [statusSteps, setStatusSteps] = useState([]);
  const [activeStep, setActiveStep] = useState(0);
  const [stats, setStats] = useState({
    score: 0,
    skills: 0,
    missing: 0,
    matches: 0
  });

  const steps = [
    'Extracting text using PyMuPDF...',
    'Running spaCy NLP NER to extract skills...',
    'Performing skill gap analysis against target role...',
    'Calculating career similarity scores...',
    'Generating learning roadmap and caching live jobs...'
  ];

  // Fetch count of jobs matching target role
  useEffect(() => {
    if (!user) return;
    
    // Set baseline stats from user object
    const skillsCount = user.skills?.length || 0;
    const score = user.resume?.resume_score || 0;
    
    // Fetch skill gap and job match counts dynamically
    const fetchDashboardCounts = async () => {
      try {
        const gapRes = await fetch('/api/v1/ai/skill-gap', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const gapData = await gapRes.json();
        
        const jobsRes = await fetch('/api/v1/jobs/live', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const jobsData = await jobsRes.json();

        setStats({
          score: score,
          skills: skillsCount,
          missing: gapData.missing_skills?.length || 0,
          matches: jobsData.length || 0
        });
      } catch (err) {
        console.error(err);
      }
    };
    
    fetchDashboardCounts();
  }, [user]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setActiveStep(0);
    setStatusSteps([]);

    // Progress animation loop
    const stepInterval = setInterval(() => {
      setActiveStep((prev) => {
        if (prev < steps.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 1200);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/v1/resume/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to parse resume');
      }

      // Finish progress animation
      clearInterval(stepInterval);
      setActiveStep(steps.length);
      
      setTimeout(() => {
        onReloadUser();
        setFile(null);
        setUploading(false);
      }, 1000);

    } catch (err) {
      clearInterval(stepInterval);
      alert(err.message);
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-display">Dashboard</h1>
          <p className="text-sm text-slate-400">Welcome to CareerPilot. Here is your current profile standing.</p>
        </div>
        <button
          onClick={() => setCurrentPage('profile_setup')}
          className="flex items-center gap-2 px-4 py-2 border border-slate-800 rounded-xl text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-all font-semibold text-sm"
        >
          <Settings className="h-4 w-4" />
          Edit Preferences
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Score Card */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-xl"></div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Resume Score</p>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="text-4xl font-extrabold text-slate-100 font-display">{stats.score}</span>
            <span className="text-sm text-slate-500">/ 100</span>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-4 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${stats.score}%` }}
            ></div>
          </div>
          <p className="text-[10px] text-slate-500 mt-2">
            {stats.score >= 80 ? 'Excellent score!' : stats.score >= 50 ? 'Good, but needs improvement.' : 'Upload a resume to analyze.'}
          </p>
        </div>

        {/* Skills Card */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-full blur-xl"></div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Detected Skills</p>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="text-4xl font-extrabold text-slate-100 font-display">{stats.skills}</span>
            <span className="text-sm text-slate-500">skills</span>
          </div>
          <div className="flex items-center gap-1.5 mt-5 text-[10px] text-teal-400 font-semibold">
            <CheckCircle className="h-3.5 w-3.5" />
            Extracted from Profile
          </div>
        </div>

        {/* Missing Skills Card */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl"></div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Missing Skills</p>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="text-4xl font-extrabold text-red-400 font-display">{stats.missing}</span>
            <span className="text-sm text-slate-500">skills</span>
          </div>
          <div className="flex items-center gap-1.5 mt-5 text-[10px] text-slate-500 font-medium">
            <AlertCircle className="h-3.5 w-3.5 text-red-500/60" />
            Target: {user?.profile?.target_role || 'Not Set'}
          </div>
        </div>

        {/* Job Matches Card */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl"></div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Job Matches</p>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="text-4xl font-extrabold text-slate-100 font-display">{stats.matches}</span>
            <span className="text-sm text-slate-500">opportunities</span>
          </div>
          <div className="flex items-center gap-1.5 mt-5 text-[10px] text-slate-500 font-medium">
            <Briefcase className="h-3.5 w-3.5 text-blue-400" />
            Seeded Live Database
          </div>
        </div>
      </div>

      {/* Main Grid: Upload & Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Upload Zone - takes 2 cols if not uploading */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col justify-between min-h-[300px]">
          <h2 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-purple-400" />
            {uploading ? 'Processing Resume' : 'Analyze PDF Resume'}
          </h2>

          {uploading ? (
            /* AI Processing Screen */
            <div className="flex-1 flex flex-col items-center justify-center py-6 space-y-6">
              <div className="relative flex items-center justify-center">
                {/* Loader animation */}
                <div className="h-16 w-16 rounded-full border-4 border-slate-800 border-t-purple-500 animate-spin"></div>
                <BrainCircuit className="h-6 w-6 text-purple-400 absolute animate-pulse" />
              </div>
              
              <div className="text-center space-y-3 max-w-sm">
                <p className="text-sm font-bold text-purple-300">CareerPilot AI Engine active</p>
                <div className="space-y-1.5 text-left border border-slate-900 bg-slate-950/50 p-4 rounded-xl">
                  {steps.map((step, index) => {
                    const isDone = index < activeStep;
                    const isActive = index === activeStep;
                    return (
                      <div key={index} className="flex items-center gap-2 text-xs">
                        <span className={isDone ? 'text-green-400' : isActive ? 'text-purple-400 animate-pulse font-semibold' : 'text-slate-600'}>
                          {isDone ? '✔' : isActive ? '●' : '○'}
                        </span>
                        <span className={isDone ? 'text-slate-400 line-through' : isActive ? 'text-slate-200' : 'text-slate-500'}>
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Regular Dropzone */
            <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-slate-700 bg-slate-950/20 rounded-xl p-8 text-center transition-all cursor-pointer relative">
              <input 
                type="file" 
                accept=".pdf" 
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
              />
              <FileText className="h-12 w-12 text-slate-500 mb-4" />
              <p className="text-sm font-bold text-slate-300">
                {file ? file.name : 'Drag & Drop Resume PDF Here'}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">Only PDF documents are supported (Max 10MB)</p>
              
              {file && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleUpload();
                  }}
                  className="mt-5 text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-lg shadow-md transition-all duration-200"
                >
                  Analyze Resume
                </button>
              )}
            </div>
          )}

          <div className="flex justify-between items-center text-xs text-slate-500 mt-4 border-t border-slate-900 pt-3">
            <span>Last Analyzed: {user.resume ? new Date(user.resume.uploaded_at).toLocaleDateString() : 'Never'}</span>
            {user.resume && <span className="text-slate-400 font-semibold">Engine status: Ready</span>}
          </div>
        </div>

        {/* Detected Skills list */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-teal-400" />
              Detected Skills
            </h2>
            
            {user.skills && user.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2 max-h-[220px] overflow-y-auto pr-1">
                {user.skills.map((skill, index) => (
                  <span 
                    key={index}
                    className="text-xs font-semibold px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-teal-300 rounded-lg hover:border-teal-500/30 transition-all cursor-default"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 space-y-2">
                <p className="text-sm text-slate-500 font-medium">No skills detected yet.</p>
                <p className="text-xs text-slate-600">Upload a resume to automatically extract your skills.</p>
              </div>
            )}
          </div>

          <div className="border-t border-slate-900 pt-4 mt-4 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500">Current Role:</span>
            <span className="text-purple-400">{user.profile?.target_role || 'Not Set'}</span>
          </div>
        </div>
      </div>

      {/* Action Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-900 pt-6">
        <button
          onClick={() => setCurrentPage('jobs')}
          className="flex items-center justify-center gap-2 p-4 rounded-xl border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 hover:bg-slate-900/20 transition-all font-bold text-sm"
        >
          <Briefcase className="h-4.5 w-4.5 text-blue-400" />
          View Live Jobs
        </button>
        <button
          onClick={() => setCurrentPage('roadmap')}
          className="flex items-center justify-center gap-2 p-4 rounded-xl border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 hover:bg-slate-900/20 transition-all font-bold text-sm"
        >
          <Map className="h-4.5 w-4.5 text-pink-400" />
          Track Learning Roadmap
        </button>
        <button
          onClick={() => setCurrentPage('trends')}
          className="flex items-center justify-center gap-2 p-4 rounded-xl border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 hover:bg-slate-900/20 transition-all font-bold text-sm"
        >
          <TrendingUp className="h-4.5 w-4.5 text-teal-400" />
          Analyze Market Trends
        </button>
      </div>
    </div>
  );
}
