import React, { useState, useEffect } from 'react';
import { api } from '../api';

export default function Leaderboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.users.leaderboard()
      .then(setUsers)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <h1>Community Leaderboard</h1>
      <p className="subtitle">Top contributors ranked by reputation</p>
      {loading ? <div className="loading">Loading...</div> : (
        <div className="leaderboard-table">
          <div className="lb-header">
            <span className="lb-rank">#</span>
            <span className="lb-user">User</span>
            <span className="lb-stat">Reputation</span>
            <span className="lb-stat">Trust Score</span>
            <span className="lb-stat">Accepted</span>
            <span className="lb-stat">Upvotes</span>
          </div>
          {users.map((u, i) => (
            <div key={u._id} className={`lb-row ${i < 3 ? 'top-' + (i + 1) : ''}`}>
              <span className="lb-rank">{i + 1}</span>
              <span className="lb-user">{u.username}</span>
              <span className="lb-stat">{u.reputation}</span>
              <span className="lb-stat">{u.trustScore}</span>
              <span className="lb-stat">{u.acceptedAnswers}</span>
              <span className="lb-stat">{u.upvotesReceived}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
