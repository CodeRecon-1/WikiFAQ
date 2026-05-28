import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function AskQuestion() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSubmitting(true);
    setError('');

    const tags = tagsInput
      .split(/[,\s]+/)
      .map(t => t.replace(/^#/, '').trim().toLowerCase())
      .filter(Boolean);

    try {
      const thread = await api.threads.create({ title, body, tags });
      navigate(`/threads/${thread._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <div className="page">
        <div className="empty-state">
          <h3>Sign in to ask a question</h3>
          <p>You need an account to participate in the community.</p>
          <Link to="/login" className="btn btn-primary">Sign In</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="ask-header">
        <h1>Ask a Question</h1>
        <p>Be specific and imagine you are asking someone for help</p>
      </div>
      <form className="ask-form" onSubmit={handleSubmit}>
        {error && <div className="error-message">{error}</div>}

        <div className="form-group">
          <label>Title</label>
          <input
            type="text"
            placeholder="e.g. How do I reset my password?"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Body</label>
          <textarea
            rows="8"
            placeholder="Provide details about your question..."
            value={body}
            onChange={e => setBody(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Tags</label>
          <input
            type="text"
            placeholder="e.g. react, javascript, mongodb (comma separated)"
            value={tagsInput}
            onChange={e => setTagsInput(e.target.value)}
          />
          <small>The <strong>#question</strong> tag is added automatically</small>
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Posting...' : 'Post Your Question'}
        </button>
      </form>
    </div>
  );
}
