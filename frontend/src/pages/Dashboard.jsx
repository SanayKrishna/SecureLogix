import React, { useState, useEffect } from 'react';
import Lenis from '@studio-freight/lenis';
import ThemeSwitcher from '../components/ThemeSwitcher';
import ProfileDropdown from '../components/ProfileDropdown';
import CreateLogForm from '../components/CreateLogForm';
import LogTable from '../components/LogTable';

const Dashboard = () => {
  // This state is a simple counter. When it changes, it will trigger a refresh.
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    const lenis = new Lenis();
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
    return () => { lenis.destroy(); };
  }, []);

  // This function will be called by the form after a log is created.
  const handleLogCreated = () => {
    // Incrementing the trigger will cause any component that uses it to re-run its effects.
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <main>
      <div className="header">
        <h1>SecureLogix</h1>
        <p>Blockchain-Backed Logs for Transparent, Reliable Monitoring</p>
        <div className="header-controls">
          <ThemeSwitcher />
          <ProfileDropdown />
        </div>
      </div>

      <CreateLogForm onLogCreated={handleLogCreated} />
      
      {/* Pass the trigger down to the LogTable component */}
      <LogTable refreshTrigger={refreshTrigger} />
    </main>
  );
};

export default Dashboard;