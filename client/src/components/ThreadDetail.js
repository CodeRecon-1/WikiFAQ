import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function ThreadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [thread, setThread] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [answerBody, setAnswerBody] = useState('');
  const [error, setError] = useState('');
  const [faqStatus, setFaqStatus] = useState(null);
  const [submitMsg, setSubmitMsg] = useState('');

  async function loadThread() {
    try {
      const data = await api.threads.get(id);
      setThread(data.thread);
      setAnswers(data.answers);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadThread(); }, [id]);

  async function handleSubmitAnswer(e) {
    e.preventDefault();
    if (!answerBody.trim()) return;
    try {
      await api.answers.create({ body: answerBody, threadId: id });
      setAnswerBody('');
      loadThread();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpvoteAnswer(answerId) {
    try {
      await api.answers.upvote(answerId);
      loadThread();
    } catch (err) { setError(err.message); }
  }

  async function handleDownvoteAnswer(answerId) {
    try {
      await api.answers.downvote(answerId);
      loadThread();
    } catch (err) { setError(err.message); }
  }

  async function handleAcceptAnswer(answerId) {
    try {
      await api.answers.accept(answerId);
      loadThread();
    } catch (err) { setError(err.message); }
  }

  async function handleUpvoteThread() {
    try {
      await api.threads.upvote(id);
      loadThread();
    } catch (err) { setError(err.message); }
  }

  async function handleDownvoteThread() {
    try {
      await api.threads.downvote(id);
      loadThread();
    } catch (err) { setError(err.message); }
  }

  async function handleCheckFAQ() {
    setSubmitMsg('');
    try {
      const result = await api.threads.checkFAQ(id);
      setFaqStatus(result);
    } catch (err) { setError(err.message); }
  }

  async function handleSubmitForReview() {
    try {
      await api.threads.promoteToFAQ(id);
      setSubmitMsg('Submitted for admin review! A moderator will review your question.');
      setFaqStatus(null);
      loadThread();
    } catch (err) { setError(err.message); }
  }

  const isOP = user && thread && thread.author?._id === user._id;
  const isMod = user && (user.role === 'moderator' || user.role === 'admin');

  if (loading) return <div className="page"><div className="loading">Loading thread...</div></div>;
  if (error) return <div className="page"><div className="error">{error}</div></div>;
  if (!thread) return <div className="page"><div className="error">Thread not found</div></div>;

  return (
    <div className="page">
      <Link to="/forum" className="back-link">&larr; Back to Forum</Link>

      <div className="thread-detail">
        <div className="thread-votes">
          <button className="vote-btn" onClick={handleUpvoteThread} title="Upvote">▲</button>
          <span className="vote-count">{thread.upvotes}</span>
          <button className="vote-btn" onClick={handleDownvoteThread} title="Downvote">▼</button>
        </div>
        <div className="thread-main">
          <div className="thread-detail-header">
            {thread.isFAQ && <span className="faq-tag-lg">Featured FAQ</span>}
            {thread.adminApprovalStatus === 'pending' && <span className="pending-badge">Pending Admin Review</span>}
            <h1>{thread.title}</h1>
            <div className="thread-detail-meta">
              <span>Asked by <strong>{thread.author?.username}</strong></span>
              <span>{new Date(thread.createdAt).toLocaleDateString()}</span>
              <span>{thread.views} views</span>
              <span>Status: {thread.status}</span>
            </div>
            <div className="thread-detail-tags">
              {thread.tags?.filter(t => t !== 'question').map(t => (
                <span key={t} className="tag">#{t}</span>
              ))}
            </div>
          </div>
          <div className="thread-body">
            <p>{thread.body}</p>
          </div>

          {submitMsg && <div className="success-message">{submitMsg}</div>}

          {!thread.isFAQ && thread.adminApprovalStatus !== 'pending' && thread.adminApprovalStatus !== 'dismissed' && user && (isOP || isMod) && (
            <div className="faq-promotion">
              <button className="btn btn-secondary" onClick={handleCheckFAQ}>
                Check FAQ Eligibility
              </button>
              {faqStatus && (
                <div className={`faq-check ${faqStatus.passed ? 'passed' : 'failed'}`}>
                  <h4>{faqStatus.passed ? 'Eligible! Submit for admin review.' : 'Not eligible yet'}</h4>
                  {faqStatus.details.map((d, i) => <p key={i}>{d}</p>)}
                  {faqStatus.passed && (
                    <button className="btn btn-primary" onClick={handleSubmitForReview}>
                      Submit for Admin Review
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {thread.adminApprovalStatus === 'pending' && (
            <div className="info-message">
              This question has been submitted for admin review. A moderator will review and publish it if approved.
            </div>
          )}

          {thread.adminApprovalStatus === 'dismissed' && (
            <div className="info-message warning">
              This question was reviewed but not approved for the FAQ. Contact a moderator for details.
            </div>
          )}
        </div>
      </div>

      <div className="answers-section">
        <h2>{answers.length} Answer{answers.length !== 1 ? 's' : ''}</h2>

        {answers.map(answer => (
          <div key={answer._id} className={`answer-card ${answer.isAccepted ? 'accepted' : ''}`}>
            <div className="answer-votes">
              <button className="vote-btn" onClick={() => handleUpvoteAnswer(answer._id)}>▲</button>
              <span className="vote-count">{answer.upvotes}</span>
              <button className="vote-btn" onClick={() => handleDownvoteAnswer(answer._id)}>▼</button>
            </div>
            <div className="answer-content">
              {answer.isAccepted && <div className="accepted-badge">Accepted Solution</div>}
              <p>{answer.body}</p>
              <div className="answer-meta">
                <span>Answered by <strong>{answer.author?.username}</strong></span>
                <span>{new Date(answer.createdAt).toLocaleDateString()}</span>
                {(isOP || isMod) && !answer.isAccepted && (
                  <button className="btn-link accept-btn" onClick={() => handleAcceptAnswer(answer._id)}>
                    Accept as Solution
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {user ? (
          <form className="answer-form" onSubmit={handleSubmitAnswer}>
            <h3>Your Answer</h3>
            <textarea
              rows="5"
              placeholder="Write your answer..."
              value={answerBody}
              onChange={e => setAnswerBody(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary">Post Answer</button>
          </form>
        ) : (
          <div className="login-prompt">
            <Link to="/login">Sign in</Link> to post an answer
          </div>
        )}
      </div>
    </div>
  );
}
