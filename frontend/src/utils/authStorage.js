const STORAGE_KEY = "userInfo";

// Read the stored session and its persistence preference
export const getStoredSession = () => {
  const storageOptions = [
    { storage: sessionStorage, remember: false },
    { storage: localStorage, remember: true },
  ];

  for (const { storage, remember } of storageOptions) {
    const raw = storage.getItem(STORAGE_KEY);

    if (raw === null) continue;

    try {
      const user = JSON.parse(raw);

      if (
        typeof user?.token === "string" &&
        user.token.trim()
      ) {
        return { user, remember };
      }
    } catch {
      // Invalid JSON will be removed below
    }

    storage.removeItem(STORAGE_KEY);
  }

  return null;
};

// Remove stored authentication data
export const clearSession = () => {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
};

// Save session according to Remember me preference
export const saveSession = (user, remember = false) => {
  clearSession();

  const storage = remember
    ? localStorage
    : sessionStorage;

  storage.setItem(STORAGE_KEY, JSON.stringify(user));
};