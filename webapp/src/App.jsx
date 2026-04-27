import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Splash from './pages/Splash';

const SPLASH_MIN_DURATION_MS = 2500;

function SplashGate({ children }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), SPLASH_MIN_DURATION_MS);
    return () => clearTimeout(t);
  }, []);
  if (!ready) return <Splash />;
  return children;
}

import ResidentLayout from './layouts/ResidentLayout';
import AdminLayout from './layouts/AdminLayout';

import Home from './pages/resident/Home';
import Rent from './pages/resident/Rent';
import RentPay from './pages/resident/RentPay';
import Complaints from './pages/resident/Complaints';
import Planning from './pages/resident/Planning';
import Chat from './pages/resident/Chat';
import Study from './pages/resident/Study';
import KandiChat from './pages/resident/KandiChat';
import Games from './pages/resident/Games';
import ChessGame from './chess/ui/ChessGame';
import TurboDriftGame from './turbodrift/ui/TurboDriftGame';
import GemBlitzGame from './gemblitz/ui/GemBlitzGame';
import Profile from './pages/resident/Profile';
import Notifications from './pages/resident/Notifications';

import AdminDashboard from './pages/admin/Dashboard';
import AdminResidents from './pages/admin/Residents';
import AdminRent from './pages/admin/Rent';
import AdminComplaints from './pages/admin/Complaints';
import AdminPlanning from './pages/admin/Planning';
import AdminSettings from './pages/admin/Settings';
import AdminNews from './pages/admin/News';
import AdminStudyContent from './pages/admin/StudyAdmin';

function PrivateResident({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'resident') return <Navigate to="/admin" replace />;
  return children;
}

function PrivateAdmin({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'super_admin' && user.role !== 'concierge') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <SplashGate>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/" element={<PrivateResident><ResidentLayout /></PrivateResident>}>
        <Route index element={<Home />} />
        <Route path="rent" element={<Rent />} />
        <Route path="rent/payer" element={<RentPay />} />
        <Route path="complaints" element={<Complaints />} />
        <Route path="planning" element={<Planning />} />
        <Route path="chat" element={<Chat />} />
        <Route path="study" element={<Study />} />
        <Route path="study/kandi" element={<KandiChat />} />
        <Route path="games" element={<Games />} />
        <Route path="games/chess" element={<ChessGame />} />
        <Route path="games/turbo-drift" element={<TurboDriftGame />} />
        <Route path="games/ludo" element={<Navigate to="/games/turbo-drift" replace />} />
        <Route path="games/gem-blitz" element={<GemBlitzGame />} />
        <Route path="games/crossword" element={<Navigate to="/games/gem-blitz" replace />} />
        <Route path="profile" element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />
      </Route>
      <Route path="/admin" element={<PrivateAdmin><AdminLayout /></PrivateAdmin>}>
        <Route index element={<AdminDashboard />} />
        <Route path="residents" element={<AdminResidents />} />
        <Route path="rent" element={<AdminRent />} />
        <Route path="complaints" element={<AdminComplaints />} />
        <Route path="planning" element={<AdminPlanning />} />
        <Route path="news" element={<AdminNews />} />
        <Route path="study" element={<AdminStudyContent />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </SplashGate>
  );
}
