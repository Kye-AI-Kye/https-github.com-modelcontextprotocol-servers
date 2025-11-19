/**
 * Full-Stack App - React Frontend
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Files from './pages/Files';
import Projects from './pages/Projects';
import GitHub from './pages/GitHub';
import Login from './pages/Login';
import './App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check authentication status
    const token = localStorage.getItem('token');
    setIsAuthenticated(!!token);
  }, []);

  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }

  return (
    <Router>
      <div className="app">
        <nav className="navbar">
          <div className="nav-brand">MCP Full-Stack App</div>
          <ul className="nav-links">
            <li><Link to="/">Dashboard</Link></li>
            <li><Link to="/files">Files</Link></li>
            <li><Link to="/projects">Projects</Link></li>
            <li><Link to="/github">GitHub</Link></li>
            <li>
              <button onClick={() => {
                localStorage.removeItem('token');
                setIsAuthenticated(false);
              }}>
                Logout
              </button>
            </li>
          </ul>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/files" element={<Files />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/github" element={<GitHub />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
