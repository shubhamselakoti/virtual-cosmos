import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./store/authStore";
import { useThemeStore } from "./store/themeStore";
import LoginPage from "./pages/LoginPage";
import CosmosPage from "./pages/CosmosPage";

function App() {
  const { user } = useAuthStore();
  const { apply } = useThemeStore();

  useEffect(() => {
    apply();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={user ? <Navigate to="/cosmos" replace /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/login"
          element={user ? <Navigate to="/cosmos" replace /> : <LoginPage />}
        />
        <Route
          path="/cosmos"
          element={user ? <CosmosPage /> : <Navigate to="/login" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
