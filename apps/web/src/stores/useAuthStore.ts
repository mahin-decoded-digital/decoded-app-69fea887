import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '@/types';

interface AuthState {
  users: AuthUser[];
  currentUser: AuthUser | null;
  register: (email: string, password: string, name: string) => { ok: boolean; error?: string };
  login: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      users: [],
      currentUser: null,

      register: (email, password, name) => {
        const existing = get().users.find((u) => u.email === email);
        if (existing) {
          return { ok: false, error: 'Email already registered' };
        }
        const newUser: AuthUser = {
          id: crypto.randomUUID(),
          email,
          password,
          name,
          createdAt: new Date(),
        };
        set((state) => ({
          users: [...state.users, newUser],
          currentUser: newUser,
        }));
        return { ok: true };
      },

      login: (email, password) => {
        const user = get().users.find((u) => u.email === email && u.password === password);
        if (user) {
          set({ currentUser: user });
          return { ok: true };
        }
        return { ok: false, error: 'Invalid credentials' };
      },

      logout: () => {
        set({ currentUser: null });
      },
    }),
    { name: 'equipulse-auth' }
  )
);
