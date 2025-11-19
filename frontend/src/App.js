import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import "@/App.css";
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import ChatRooms from "./pages/ChatRooms";
import ChatRoom from "./pages/ChatRoom";
import Discussions from "./pages/Discussions";
import DiscussionDetail from "./pages/DiscussionDetail";
import Resources from "./pages/Resources";
import Events from "./pages/Events";
import Profile from "./pages/Profile";
import { Toaster } from "@/components/ui/sonner";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      // Verify token and get user
      fetch(`${process.env.REACT_APP_BACKEND_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.id) {
            setUser(data);
          } else {
            localStorage.removeItem("token");
          }
        })
        .catch(() => localStorage.removeItem("token"))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              user ? <Navigate to="/dashboard" /> : <LoginPage setUser={setUser} />
            }
          />
          <Route
            path="/dashboard"
            element={user ? <Dashboard user={user} /> : <Navigate to="/" />}
          />
          <Route
            path="/chat"
            element={user ? <ChatRooms user={user} /> : <Navigate to="/" />}
          />
          <Route
            path="/chat/:roomId"
            element={user ? <ChatRoom user={user} /> : <Navigate to="/" />}
          />
          <Route
            path="/discussions"
            element={user ? <Discussions user={user} /> : <Navigate to="/" />}
          />
          <Route
            path="/discussions/:discussionId"
            element={user ? <DiscussionDetail user={user} /> : <Navigate to="/" />}
          />
          <Route
            path="/resources"
            element={user ? <Resources user={user} /> : <Navigate to="/" />}
          />
          <Route
            path="/events"
            element={user ? <Events user={user} /> : <Navigate to="/" />}
          />
          <Route
            path="/profile"
            element={user ? <Profile user={user} setUser={setUser} /> : <Navigate to="/" />}
          />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </div>
  );
}

export default App;
