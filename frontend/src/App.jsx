import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";

import Auth from "./pages/Auth";
import Landing from "./pages/Landing";
import AdminDashboard from "./pages/AdminDashboard";
import AdminManage from "./pages/AdminManage";
import ArtistDashboard from "./pages/ArtistDashboard";
import UserDashboard from "./pages/UserDashboard";
import Profile from "./pages/Profile";
import AlbumView from "./pages/AlbumView";
import ArtistView from "./pages/ArtistView";
import PlaylistView from "./pages/PlaylistView";
import FavoritesView from "./pages/FavoritesView";

function App() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("access");
    const storedRole = localStorage.getItem("role");
    if (token && storedRole) {
      setIsAuthenticated(true);
      setRole(storedRole);
    }
  }, []);

  const handleLoginSuccess = (roleFromBackend) => {
    setIsAuthenticated(true);
    setRole(roleFromBackend);
  };

  const handleLogout = () => {
    localStorage.clear();
    setIsAuthenticated(false);
    setRole(null);
    toast.success('Logout Successfully')
    // Redirect to login page instead of landing
    navigate('/auth', { replace: true });
  };

  return (
    <>
      <Routes>
        <Route
          path="/"
          element={
            isAuthenticated ? (
              <Navigate to={`/${role}-dashboard`} />
            ) : (
              <Landing />
            )
          }
        />
        <Route
          path="/auth"
          element={
            isAuthenticated ? (
              <Navigate to={`/${role}-dashboard`} />
            ) : (
              <Auth onLoginSuccess={handleLoginSuccess} />
            )
          }
        />
        <Route
          path="/admin-dashboard"
          element={
            isAuthenticated && role === "admin" ? (
              <AdminDashboard onLogout={handleLogout} />
            ) : (
              <Navigate to="/" />
            )
          }
        />
        <Route
          path="/admin-manage"
          element={
            isAuthenticated && role === "admin" ? (
              <AdminManage />
            ) : (
              <Navigate to="/" />
            )
          }
        />
        <Route
          path="/artist-dashboard"
          element={
            isAuthenticated && role === "artist" ? (
              <ArtistDashboard onLogout={handleLogout} />
            ) : (
              <Navigate to="/" />
            )
          }
        />
        <Route
          path="/user-dashboard"
          element={
            isAuthenticated && role === "user" ? (
              <UserDashboard onLogout={handleLogout} />
            ) : (
              <Navigate to="/" />
            )
          }
        />
        <Route
          path="/profile"
          element={
            isAuthenticated ? (
              <Profile />
            ) : (
              <Navigate to="/auth" />
            )
          }
        />
        <Route
          path="/album/:id"
          element={
            isAuthenticated ? <AlbumView /> : <Navigate to="/auth" />
          }
        />
        <Route
          path="/artist/:id"
          element={
            isAuthenticated ? <ArtistView /> : <Navigate to="/auth" />
          }
        />
        <Route
          path="/playlist/:id"
          element={
            isAuthenticated ? <PlaylistView /> : <Navigate to="/auth" />
          }
        />
        <Route
          path="/favorites"
          element={
            isAuthenticated ? <FavoritesView /> : <Navigate to="/auth" />
          }
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <Toaster position="top-center" />
    </>
  );
}

export default App;

