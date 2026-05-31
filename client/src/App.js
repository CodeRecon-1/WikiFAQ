import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import FAQPage from './components/FAQPage';
import ForumPage from './components/ForumPage';
import ThreadDetail from './components/ThreadDetail';
import AskQuestion from './components/AskQuestion';
import Login from './components/Login';
import Register from './components/Register';
import Leaderboard from './components/Leaderboard';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <main className="container">
          <Routes>
            <Route path="/" element={<FAQPage />} />
            <Route path="/forum" element={<ForumPage />} />
            <Route path="/threads/:id" element={<ThreadDetail />} />
            <Route path="/ask" element={<AskQuestion />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}
