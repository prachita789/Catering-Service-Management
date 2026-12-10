import { createContext, useContext, useState, useEffect, useMemo } from "react";
import api from "../api/axios";
import {
  getStoredSession,
  saveSession,
  clearSession,
} from "../utils/authStorage";
import { clearMenuDraft } from "../utils/menuDraftStorage";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // Stores authenticated user data
  const [user, setUser] = useState(null);

  // Indicates whether auth data is still loading
  const [loading, setLoading] = useState(true);

  const [sessionError, setSessionError] = useState(false);

  // Validate stored session when the application starts
  // Validate stored session when the application starts
  useEffect(() => {
    const controller = new AbortController();

    const restoreSession = async () => {
      try {
        const session = getStoredSession();

        // No stored session
        if (!session) return;

        const { user: storedUser, remember } = session;

        // Verify session with the backend
        const { data } = await api.get("/users/me", {
          signal: controller.signal,
          timeout: 10000,
        });

        if (controller.signal.aborted) return;

        const verifiedUser = {
          ...data,
          token: storedUser.token,
        };

        // Preserve the original storage preference
        saveSession(verifiedUser, remember);

        setUser(verifiedUser);
      } catch (error) {
        if (controller.signal.aborted) return;

        if (error.response?.status === 401) {
          clearSession();
          setUser(null);
        } else {
          setSessionError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => controller.abort();
  }, []);

  // Login function saves user data and updates state
  const login = (
    userData,
    remember = getStoredSession()?.remember ?? false,
  ) => {
    saveSession(userData, remember);
    setUser(userData);
  };
  // Logout function clears stored user data
  const logout = ({ redirectToLogin = false } = {}) => {
    clearMenuDraft();
    clearSession();

    if (redirectToLogin) {
      window.location.replace("/login");
      return;
    }

    setUser(null);
  };
  // Helper flags for easier role and auth checking
  const isAuthenticated = !!user;
  const isAdmin = user?.role === "admin";

  // Memoize context value to prevent unnecessary re-renders
  const value = useMemo(
    () => ({
      user,
      login,
      logout,
      loading,
      isAuthenticated,
      isAdmin,
    }),
    [user, loading],
  );

  if (sessionError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h2 className="text-xl font-semibold">Unable to verify your session</h2>

        <p className="text-gray-600">
          Please check your connection and try again.
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="bg-primary text-white px-6 py-3 rounded-lg"
        >
          Try again
        </button>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook for accessing auth context
export const useAuth = () => useContext(AuthContext);
