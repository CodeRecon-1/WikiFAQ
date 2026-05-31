import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (user && (user.role === 'moderator' || user.role === 'admin')) {
      api.admin.queueCount()
        .then(data => setPendingCount(data.count))
        .catch(() => {});
    }
  }, [user]);

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <div className="nav-inner">
        <Link to="/" className="nav-brand">
          <span className="brand-icon">?</span>
          <span className="brand-text">WikiFAQ</span>
        </Link>
        <div className="nav-links">
          <Link to="/" className="nav-link">FAQ</Link>
          <Link to="/forum" className="nav-link">Forum</Link>
          <Link to="/leaderboard" className="nav-link">Leaderboard</Link>
          {user && (user.role === 'moderator' || user.role === 'admin') && (
            <Link to="/admin" className="nav-link admin-link">
              Admin
              {pendingCount > 0 && <span className="nav-badge">{pendingCount}</span>}
            </Link>
          )}
          {user ? (
            <div className="nav-user">
              <span className="nav-username">{user.username}</span>
              {user.role !== 'user' && <span className="role-badge">{user.role}</span>}
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">Sign In</Link>
          )}
        </div>
      </div>
    </nav>
  );
}
