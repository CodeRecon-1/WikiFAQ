import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

export default function FAQPage() {
  const [faqs, setFaqs] = useState([]);
  const [tags, setTags] = useState([]);
  const [selectedTag, setSelectedTag] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  async function loadFAQs() {
    setLoading(true);
    try {
      const params = {};
      if (selectedTag) params.tag = selectedTag;
      const data = await api.faq.list(params);
      setFaqs(data.faqs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadFAQs(); }, [selectedTag]);

  useEffect(() => {
    api.faq.tags().then(setTags).catch(() => {});
  }, []);

  async function handleSearch(e) {
    e.preventDefault();
    if (!search.trim()) return loadFAQs();
    setLoading(true);
    try {
      const data = await api.faq.search(search);
      setFaqs(data.faqs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="faq-header">
        <div>
          <h1>Frequently Asked Questions</h1>
          <p className="subtitle">Crowd-sourced knowledge, curated by the community</p>
        </div>
        <div className="faq-actions">
          {user && (
            <button className="btn btn-primary" onClick={() => navigate('/ask')}>
              Ask a Question
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => navigate('/forum')}>
            Discussion Forum
          </button>
        </div>
      </div>

      <form className="search-bar" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search FAQs..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button type="submit">Search</button>
      </form>

      <div className="tag-filters">
        <button
          className={`tag-btn ${!selectedTag ? 'active' : ''}`}
          onClick={() => setSelectedTag('')}
        >All</button>
        {tags.map(tag => (
          <button
            key={tag}
            className={`tag-btn ${selectedTag === tag ? 'active' : ''}`}
            onClick={() => setSelectedTag(tag)}
          >{tag}</button>
        ))}
      </div>

      {loading ? (
        <div className="loading">Loading FAQs...</div>
      ) : faqs.length === 0 ? (
        <div className="empty-state">
          <h3>No FAQs yet</h3>
          <p>Be the first to ask a question in the forum!</p>
          {user ? (
            <button className="btn btn-primary" onClick={() => navigate('/ask')}>Ask a Question</button>
          ) : (
            <button className="btn btn-primary" onClick={() => navigate('/login')}>Sign In to Ask</button>
          )}
        </div>
      ) : (
        <div className="faq-list">
          {faqs.map(faq => (
            <div key={faq._id} className="faq-card">
              <div className="faq-meta">
                <span className="faq-tag">FAQ</span>
                {faq.tags.filter(t => t !== 'question').map(t => (
                  <span key={t} className="tag">#{t}</span>
                ))}
              </div>
              <h3>{faq.question}</h3>
              <p className="faq-body">{faq.body}</p>
              {faq.acceptedAnswer && (
                <div className="accepted-answer">
                  <div className="answer-badge">Accepted Solution</div>
                  <p>{faq.acceptedAnswer.body}</p>
                  <div className="answer-meta">
                    <span>Answered by <strong>{faq.acceptedAnswer.author?.username}</strong></span>
                    <span>{faq.acceptedAnswer.upvotes} upvotes</span>
                  </div>
                </div>
              )}
              <div className="faq-stats">
                <span>{faq.views} views</span>
                <span>{faq.upvotes} upvotes</span>
                <span>Promoted {new Date(faq.promotedAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
