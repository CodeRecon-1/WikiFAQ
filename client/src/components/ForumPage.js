import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { Link, useSearchParams } from 'react-router-dom';

export default function ForumPage() {
  const [threads, setThreads] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const tag = searchParams.get('tag') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;
  const limit = 20;

  useEffect(() => {
    setLoading(true);
    const params = { page, limit };
    if (tag) params.tag = tag;
    if (sort === 'views') params.sort = 'views';
    if (sort === 'upvotes') params.sort = 'upvotes';
    api.threads.list(params)
      .then(data => { setThreads(data.threads); setTotal(data.total); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [tag, sort, page]);

  function updateParam(key, value) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value); else params.delete(key);
    if (key !== 'page') params.delete('page');
    setSearchParams(params);
  }

  const pages = Math.ceil(total / limit);

  return (
    <div className="page">
      <div className="forum-header">
        <h1>Discussion Forum</h1>
        <div className="forum-controls">
          <div className="sort-tabs">
            <button className={sort === 'newest' ? 'active' : ''} onClick={() => updateParam('sort', 'newest')}>Newest</button>
            <button className={sort === 'views' ? 'active' : ''} onClick={() => updateParam('sort', 'views')}>Most Viewed</button>
            <button className={sort === 'upvotes' ? 'active' : ''} onClick={() => updateParam('sort', 'upvotes')}>Most Upvoted</button>
          </div>
          <Link to="/ask" className="btn btn-primary">Ask Question</Link>
        </div>
      </div>

      {tag && (
        <div className="filter-notice">
          Filtering by tag: <strong>#{tag}</strong>
          <button className="btn-link" onClick={() => updateParam('tag', '')}>Clear</button>
        </div>
      )}

      {loading ? (
        <div className="loading">Loading threads...</div>
      ) : threads.length === 0 ? (
        <div className="empty-state">
          <h3>No threads yet</h3>
          <p>Start the discussion by asking the first question!</p>
          <Link to="/ask" className="btn btn-primary">Ask a Question</Link>
        </div>
      ) : (
        <>
          <div className="thread-list">
            {threads.map(thread => (
              <Link to={`/threads/${thread._id}`} key={thread._id} className="thread-card">
                <div className="thread-stats">
                  <div className="stat"><strong>{thread.upvotes}</strong> votes</div>
                  <div className="stat"><strong>{thread.answerCount}</strong> answers</div>
                  <div className="stat"><strong>{thread.views}</strong> views</div>
                </div>
                <div className="thread-content">
                  <h3>
                    {thread.isFAQ && <span className="faq-tag-sm">FAQ</span>}
                    {thread.title}
                  </h3>
                  <p>{thread.body?.substring(0, 150)}...</p>
                  <div className="thread-meta">
                    <span>by {thread.author?.username}</span>
                    <div className="thread-tags">
                      {thread.tags?.filter(t => t !== 'question').map(t => (
                        <span key={t} className="tag" onClick={e => { e.preventDefault(); updateParam('tag', t); }}>#{t}</span>
                      ))}
                    </div>
                    <span>{new Date(thread.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {pages > 1 && (
            <div className="pagination">
              {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn ${p === page ? 'active' : ''}`}
                  onClick={() => updateParam('page', String(p))}>{p}</button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
