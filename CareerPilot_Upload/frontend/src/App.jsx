import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import ProfileSetup from './pages/ProfileSetup';
import Dashboard from './pages/Dashboard';
import Recommendations from './pages/Recommendations';
import LiveJobs from './pages/LiveJobs';
import Roadmap from './pages/Roadmap';
import MarketTrends from './pages/MarketTrends';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('landing');
  const [loading, setLoading] = useState(true);
  
  // Shared state filters between pages
  const [targetRoleFilter, setTargetRoleFilter] = useState('');
  const [jobSearchQuery, setJobSearchQuery] = useState('');

  const fetchUserProfile = async (authToken) => {
    try {
      const res = await fetch('/api/v1/users/me', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        // If logged in and page is landing/auth, redirect to dashboard
        if (currentPage === 'landing' || currentPage === 'auth') {
          setCurrentPage('dashboard');
        }
      } else {
        // Token expired or invalid
        handleLogout();
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      setToken(savedToken);
      fetchUserProfile(savedToken);
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = (newToken) => {
    setToken(newToken);
    fetchUserProfile(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    setCurrentPage('landing');
  };

  const reloadUserProfile = () => {
    if (token) {
      fetchUserProfile(token);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-dark-950 space-y-4">
        <div className="h-12 w-12 rounded-full border-4 border-slate-800 border-t-purple-500 animate-spin"></div>
        <p className="text-sm font-semibold text-slate-400">Booting CareerPilot AI engine...</p>
      </div>
    );
  }

  // Determine if sidebar is shown (only show for authenticated dashboard pages)
  const isDashboardView = user && ['dashboard', 'recommendations', 'jobs', 'roadmap', 'trends', 'profile_setup'].includes(currentPage);

  return (
    <div className="min-h-screen bg-[#030712] flex flex-col">
      {/* Header Navbar */}
      <Navbar 
        user={user} 
        onLogout={handleLogout} 
        currentPage={currentPage}
        setCurrentPage={setCurrentPage} 
      />

      <div className="flex flex-1">
        {/* Sidebar Nav */}
        {isDashboardView && (
          <Sidebar currentPage={currentPage} setCurrentPage={setCurrentPage} />
        )}

        {/* Main Content Area */}
        <main className={`flex-1 overflow-y-auto ${isDashboardView ? 'max-w-[calc(100vw-16rem)]' : 'w-full'}`}>
          {currentPage === 'landing' && (
            <LandingPage setCurrentPage={setCurrentPage} user={user} />
          )}
          {currentPage === 'auth' && (
            <AuthPage onLogin={handleLogin} setCurrentPage={setCurrentPage} />
          )}
          {currentPage === 'profile_setup' && (
            <ProfileSetup 
              user={user} 
              token={token} 
              onComplete={reloadUserProfile} 
              setCurrentPage={setCurrentPage} 
            />
          )}
          {currentPage === 'dashboard' && user && (
            <Dashboard 
              user={user} 
              token={token} 
              onReloadUser={reloadUserProfile} 
              setCurrentPage={setCurrentPage} 
            />
          )}
          {currentPage === 'recommendations' && user && (
            <Recommendations 
              token={token} 
              setCurrentPage={setCurrentPage} 
              setTargetRoleFilter={setTargetRoleFilter}
              setJobSearchQuery={setJobSearchQuery}
            />
          )}
          {currentPage === 'jobs' && user && (
            <LiveJobs 
              token={token} 
              user={user} 
              searchQuery={jobSearchQuery} 
              setSearchQuery={setJobSearchQuery}
            />
          )}
          {currentPage === 'roadmap' && user && (
            <Roadmap 
              token={token} 
              user={user} 
              targetRoleFilter={targetRoleFilter}
              setTargetRoleFilter={setTargetRoleFilter}
            />
          )}
          {currentPage === 'trends' && (
            <MarketTrends token={token} user={user} />
          )}
        </main>
      </div>
    </div>
  );
}
