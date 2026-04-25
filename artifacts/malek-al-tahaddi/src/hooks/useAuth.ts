import { useState, useCallback } from 'react';

export interface AppUser {
  username: string;
  isAdmin: boolean;
}

interface StoredUser {
  username: string;
  pin: string;
}

const ADMIN_USERNAME = 'Abdullah';
const ADMIN_PIN = '90003366';

const LS_USERS_KEY = 'mtc-users-v1';
const SS_SESSION_KEY = 'mtc-session-v1';

function loadUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(LS_USERS_KEY);
    if (raw) return JSON.parse(raw) as StoredUser[];
  } catch {}
  return [];
}

function saveUsers(users: StoredUser[]) {
  try { localStorage.setItem(LS_USERS_KEY, JSON.stringify(users)); } catch {}
}

function loadSession(): AppUser | null {
  try {
    const raw = sessionStorage.getItem(SS_SESSION_KEY);
    if (raw) return JSON.parse(raw) as AppUser;
  } catch {}
  return null;
}

function saveSession(user: AppUser | null) {
  try {
    if (user) sessionStorage.setItem(SS_SESSION_KEY, JSON.stringify(user));
    else sessionStorage.removeItem(SS_SESSION_KEY);
  } catch {}
}

export function useAuth() {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => loadSession());
  const [users, setUsersState] = useState<StoredUser[]>(() => loadUsers());

  const setUsers = useCallback((next: StoredUser[]) => {
    saveUsers(next);
    setUsersState(next);
  }, []);

  const login = useCallback((username: string, pin: string): 'ok' | 'wrong-user' | 'wrong-pin' => {
    const trimUser = username.trim();
    const trimPin  = pin.trim();

    if (trimUser.toLowerCase() === ADMIN_USERNAME.toLowerCase()) {
      if (trimPin !== ADMIN_PIN) return 'wrong-pin';
      const user: AppUser = { username: ADMIN_USERNAME, isAdmin: true };
      saveSession(user);
      setCurrentUser(user);
      return 'ok';
    }

    const found = loadUsers().find(u => u.username.toLowerCase() === trimUser.toLowerCase());
    if (!found) return 'wrong-user';
    if (found.pin !== trimPin) return 'wrong-pin';

    const user: AppUser = { username: found.username, isAdmin: false };
    saveSession(user);
    setCurrentUser(user);
    return 'ok';
  }, []);

  const logout = useCallback(() => {
    saveSession(null);
    setCurrentUser(null);
  }, []);

  const addUser = useCallback((username: string, pin: string): 'ok' | 'exists' | 'invalid' => {
    const trimUser = username.trim();
    const trimPin  = pin.trim();
    if (!trimUser || !trimPin) return 'invalid';
    if (trimUser.toLowerCase() === ADMIN_USERNAME.toLowerCase()) return 'exists';
    const current = loadUsers();
    if (current.some(u => u.username.toLowerCase() === trimUser.toLowerCase())) return 'exists';
    setUsers([...current, { username: trimUser, pin: trimPin }]);
    return 'ok';
  }, [setUsers]);

  const removeUser = useCallback((username: string) => {
    if (username.toLowerCase() === ADMIN_USERNAME.toLowerCase()) return;
    setUsers(loadUsers().filter(u => u.username.toLowerCase() !== username.toLowerCase()));
  }, [setUsers]);

  const allUsers: Array<{ username: string; isAdmin: boolean }> = [
    { username: ADMIN_USERNAME, isAdmin: true },
    ...users.map(u => ({ username: u.username, isAdmin: false })),
  ];

  // Returns a shareable base64 code containing all non-admin users (with pins)
  const exportUsersCode = useCallback((): string => {
    const raw = loadUsers();
    return btoa(unescape(encodeURIComponent(JSON.stringify(raw))));
  }, []);

  // Returns a shareable base64 code for a single user only
  const exportUserCode = useCallback((username: string): string => {
    const raw = loadUsers();
    const user = raw.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) return '';
    return btoa(unescape(encodeURIComponent(JSON.stringify([user]))));
  }, []);

  // Imports users from a code produced by exportUsersCode; merges without duplicates
  const importUsersCode = useCallback((code: string): 'ok' | 'invalid' | 'empty' => {
    try {
      const decoded = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      if (!Array.isArray(decoded) || decoded.length === 0) return 'empty';
      const valid = (decoded as unknown[]).filter(
        (u): u is StoredUser =>
          typeof (u as StoredUser).username === 'string' &&
          typeof (u as StoredUser).pin === 'string',
      );
      if (valid.length === 0) return 'invalid';
      const current = loadUsers();
      const merged = [...current];
      for (const u of valid) {
        if (!merged.some(m => m.username.toLowerCase() === u.username.toLowerCase())) {
          merged.push(u);
        }
      }
      setUsers(merged);
      return 'ok';
    } catch {
      return 'invalid';
    }
  }, [setUsers]);

  return { currentUser, login, logout, addUser, removeUser, allUsers, exportUsersCode, exportUserCode, importUsersCode };
}
