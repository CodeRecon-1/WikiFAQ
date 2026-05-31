import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

function EditableField({ label, value, onSave, multiline }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');

  useEffect(() => { setDraft(value || ''); }, [value]);

  async function handleSave() {
    if (!draft.trim()) return;
    await onSave(draft.trim());
    setEditing(false);
  }

  if (!editing) {
    return (
      <div className="editable-field">
        <label>{label}</label>
        <div className="ef-value">
          {multiline ? <p>{value || '(not set)'}</p> : <span>{value || '(not set)'}</span>}
          <button className="btn-link ef-edit-btn" onClick={() => setEditing(true)}>Edit</button>
        </div>
      </div>
    );
  }

  return (
    <div className="editable-field editing">
      <label>{label}</label>
      {multiline ? (
        <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={4} />
      ) : (
        <input type="text" value={draft} onChange={e => setDraft(e.target.value)} />
      )}
      <div className="ef-actions">
        <button className="btn btn-primary btn-sm" onClick={handleSave}>Save</button>
        <button className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>Cancel</button>
      </div>
    </div>
  );
}

function AnswerFormulator({ thread, onUpdate }) {
  const [mode, setMode] = useState('accepted');
  const [customText, setCustomText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const acceptedAnswer = thread.answers?.find(a => a.isAccepted);
  const currentAnswer = thread.adminEditedAnswer;

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      if (mode === 'accepted') {
        if (!acceptedAnswer) { setError('No accepted answer exists'); setSaving(false); return; }
        await api.admin.formulateAnswer(thread._id, acceptedAnswer.body, 'accepted');
      } else if (mode === 'edited') {
        if (!acceptedAnswer) { setError('No accepted answer to edit'); setSaving(false); return; }
        await api.admin.formulateAnswer(thread._id, customText || acceptedAnswer.body, 'edited');
      } else {
        if (!customText.trim()) { setError('Answer text is required'); setSaving(false); return; }
        await api.admin.formulateAnswer(thread._id, customText, 'custom');
      }
      onUpdate();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="answer-formulator">
      <h4>Formulate Answer</h4>
      {error && <div className="error-message">{error}</div>}

      <div className="af-mode-select">
        <label className={`af-mode ${mode === 'accepted' ? 'active' : ''}`}>
          <input type="radio" name={`mode-${thread._id}`} value="accepted"
            checked={mode === 'accepted'} onChange={() => setMode('accepted')} />
          <div>
            <strong>Use Accepted Answer</strong>
            {acceptedAnswer ? <span className="af-preview">{acceptedAnswer.body.substring(0, 100)}...</span>
              : <span className="af-empty">No accepted answer</span>}
          </div>
        </label>

        <label className={`af-mode ${mode === 'edited' ? 'active' : ''}`}>
          <input type="radio" name={`mode-${thread._id}`} value="edited"
            checked={mode === 'edited'} onChange={() => { setMode('edited'); setCustomText(acceptedAnswer?.body || ''); }} />
          <div>
            <strong>Edit Accepted Answer</strong>
            {mode === 'edited' && (
              <textarea value={customText} onChange={e => setCustomText(e.target.value)}
                rows={4} placeholder="Edit the accepted answer..." />
            )}
          </div>
        </label>

        <label className={`af-mode ${mode === 'custom' ? 'active' : ''}`}>
          <input type="radio" name={`mode-${thread._id}`} value="custom"
            checked={mode === 'custom'} onChange={() => setMode('custom')} />
          <div>
            <strong>Write Custom Answer</strong>
            {mode === 'custom' && (
              <textarea value={customText} onChange={e => setCustomText(e.target.value)}
                rows={4} placeholder="Write a brand new answer..." />
            )}
          </div>
        </label>
      </div>

      {currentAnswer && (
        <div className="af-current">
          <strong>Current formulated answer:</strong>
          <p>{currentAnswer}</p>
        </div>
      )}

      <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : 'Save Answer'}
      </button>
    </div>
  );
}

function QueueItem({ item, onUpdate, onAction }) {
  const [expanded, setExpanded] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  async function handleApprove() {
    setActionLoading(true);
    setActionError('');
    try {
      await api.admin.approve(item._id);
      onAction('approved', item._id);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDismiss() {
    setActionLoading(true);
    setActionError('');
    try {
      await api.admin.dismiss(item._id);
      onAction('dismissed', item._id);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSaveQuestion(q) {
    await api.admin.editQuestion(item._id, q);
    onUpdate();
  }

  async function handleSaveAnswer() {
    onUpdate();
  }

  const acceptedAnswer = item.answers?.find(a => a.isAccepted);

  return (
    <div className={`queue-item ${expanded ? 'expanded' : ''}`}>
      <div className="qi-header" onClick={() => setExpanded(!expanded)}>
        <div className="qi-stats">
          <span className="qi-stat">{item.upvotes} ▲</span>
          <span className="qi-stat">{item.views} views</span>
          <span className="qi-stat">{item.answerCount} answers</span>
        </div>
        <div className="qi-title-area">
          <h3>{item.question}</h3>
          <div className="qi-meta">
            <span>by {item.author?.username}</span>
            {item.tags?.filter(t => t !== 'question').map(t => (
              <span key={t} className="tag">#{t}</span>
            ))}
            <span>{new Date(item.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
        <div className="qi-expand-icon">{expanded ? '▲' : '▼'}</div>
      </div>

      {expanded && (
        <div className="qi-body">
          {actionError && <div className="error-message">{actionError}</div>}

          <div className="qi-section">
            <h4>Original Question</h4>
            <p>{item.body}</p>
          </div>

          {acceptedAnswer && (
            <div className="qi-section accepted-display">
              <h4>Accepted Answer (by {acceptedAnswer.author?.username})</h4>
              <p>{acceptedAnswer.body}</p>
            </div>
          )}

          <div className="qi-admin-controls">
            <h4>Admin Review Controls</h4>
            <EditableField
              label="Edit Question"
              value={item.adminEditedQuestion || item.question}
              onSave={handleSaveQuestion}
            />

            <AnswerFormulator thread={item} onUpdate={handleSaveAnswer} />

            {item.adminEditedAnswer && (
              <div className="qi-preview">
                <h4>Preview - What will be published:</h4>
                <div className="qi-preview-card">
                  <div className="qi-preview-question">
                    <strong>Q:</strong> {item.adminEditedQuestion || item.question}
                  </div>
                  <div className="qi-preview-answer">
                    <strong>A:</strong> {item.adminEditedAnswer}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="qi-actions">
            <button className="btn btn-primary" onClick={handleApprove} disabled={actionLoading}>
              {actionLoading ? 'Processing...' : 'Approve & Publish'}
            </button>
            <button className="btn btn-danger" onClick={handleDismiss} disabled={actionLoading}>
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [dismissedItems, setDismissedItems] = useState([]);
  const [tab, setTab] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'pending') {
        const [queueData, countData] = await Promise.all([
          api.admin.queue({}),
          api.admin.queueCount()
        ]);
        setItems(queueData.queue);
        setPendingCount(countData.count);
      } else {
        const data = await api.admin.dismissed({});
        setDismissedItems(data.queue);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => { loadQueue(); }, [loadQueue]);

  async function handleAction(action, id) {
    if (action === 'approved' || action === 'dismissed') {
      await loadQueue();
    }
  }

  if (!user || (user.role !== 'moderator' && user.role !== 'admin')) {
    return (
      <div className="page">
        <div className="empty-state">
          <h3>Access Denied</h3>
          <p>Only moderators and admins can access this page.</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>Go Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <div className="admin-tabs">
          <button className={`tab-btn ${tab === 'pending' ? 'active' : ''}`} onClick={() => setTab('pending')}>
            Pending Review {pendingCount > 0 && <span className="pending-count">{pendingCount}</span>}
          </button>
          <button className={`tab-btn ${tab === 'dismissed' ? 'active' : ''}`} onClick={() => setTab('dismissed')}>
            Dismissed
          </button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="loading">Loading queue...</div>
      ) : tab === 'pending' ? (
        items.length === 0 ? (
          <div className="empty-state">
            <h3>All caught up!</h3>
            <p>No questions pending admin review.</p>
          </div>
        ) : (
          <div className="queue-list">
            {items.map(item => (
              <QueueItem key={item._id} item={item}
                onUpdate={loadQueue}
                onAction={handleAction} />
            ))}
          </div>
        )
      ) : (
        dismissedItems.length === 0 ? (
          <div className="empty-state">
            <h3>No dismissed items</h3>
            <p>No questions have been dismissed from the queue.</p>
          </div>
        ) : (
          <div className="dismissed-list">
            {dismissedItems.map(item => (
              <div key={item._id} className="dismissed-item">
                <div className="di-info">
                  <h3>{item.question}</h3>
                  <p className="di-meta">
                    by {item.author?.username} | Dismissed {item.dismissedAt ? new Date(item.dismissedAt).toLocaleDateString() : ''}
                    {item.dismissedBy && ` by ${item.dismissedBy.username}`}
                  </p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={async () => {
                  try { await api.admin.restore(item._id); loadQueue(); }
                  catch (err) { setError(err.message); }
                }}>Restore to Queue</button>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
