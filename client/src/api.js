const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API}${endpoint}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  auth: {
    register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    me: () => request('/auth/me'),
  },
  threads: {
    list: (params) => request(`/threads?${new URLSearchParams(params)}`),
    get: (id) => request(`/threads/${id}`),
    create: (body) => request('/threads', { method: 'POST', body: JSON.stringify(body) }),
    upvote: (id) => request(`/threads/${id}/upvote`, { method: 'POST' }),
    downvote: (id) => request(`/threads/${id}/downvote`, { method: 'POST' }),
    checkFAQ: (id) => request(`/threads/check-faq-eligibility/${id}`),
    promoteToFAQ: (id) => request(`/threads/${id}/promote-to-faq`, { method: 'POST' }),
  },
  answers: {
    create: (body) => request('/answers', { method: 'POST', body: JSON.stringify(body) }),
    upvote: (id) => request(`/answers/${id}/upvote`, { method: 'POST' }),
    downvote: (id) => request(`/answers/${id}/downvote`, { method: 'POST' }),
    accept: (id) => request(`/answers/${id}/accept`, { method: 'POST' }),
  },
  faq: {
    list: (params) => request(`/faq?${new URLSearchParams(params)}`),
    tags: () => request('/faq/tags'),
    search: (q) => request(`/faq/search?q=${encodeURIComponent(q)}`),
  },
  users: {
    leaderboard: () => request('/users/leaderboard'),
    get: (id) => request(`/users/${id}`),
  },
};
