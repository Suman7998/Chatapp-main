import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import ProtectedRoute from "./components/Auth/ProtectedRoute";
import AdminRoute from "./components/Auth/AdminRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ChatPage from "./pages/ChatPage";
import LandingPage from "./pages/LandingPage";
import AdminPage from "./pages/AdminPage";
import JoinByLinkPage from "./pages/JoinByLinkPage";

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Routes>
          {/* Public */}
          <Route path="/"          element={<LandingPage />} />
          <Route path="/login"     element={<LoginPage />} />
          <Route path="/register"  element={<RegisterPage />} />
          <Route path="/join/:code" element={<JoinByLinkPage />} />

          {/* Protected: all authenticated users */}
          <Route element={<ProtectedRoute />}>
            <Route path="/chat"          element={<ChatPage />} />
            <Route path="/chat/:roomId"  element={<ChatPage />} />
          </Route>

          {/* Protected: admin only */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SocketProvider>
    </AuthProvider>
  );
}
