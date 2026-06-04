// Auth service.
// Uses Firebase Auth when configured, falls back to a localStorage-based
// mock so the app works out of the box in demo mode.

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  updateProfile,
  type User as FbUser,
} from "firebase/auth";
import { auth, isFirebaseConfigured } from "@/firebase/config";

export type AppUser = {
  uid: string;
  email: string;
  displayName: string | null;
};

const DEMO_USER_KEY = "ai-code-reviewer:demo-user";
const DEMO_USERS_KEY = "ai-code-reviewer:demo-users";

// ---- helpers for demo mode (localStorage) ----
type DemoStoredUser = { uid: string; email: string; password: string; displayName: string | null };

function readDemoUsers(): DemoStoredUser[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(DEMO_USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeDemoUsers(users: DemoStoredUser[]) {
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
}

function setActiveDemoUser(u: AppUser | null) {
  if (typeof window === "undefined") return;
  if (u) {
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(u));
  } else {
    localStorage.removeItem(DEMO_USER_KEY);
  }
  // Notify listeners in the same tab. Storage events only fire across tabs.
  window.dispatchEvent(new CustomEvent("demo-auth-changed"));
}

function getActiveDemoUser(): AppUser | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem(DEMO_USER_KEY) || "null");
  } catch {
    return null;
  }
}

// ---- Public API ----

export async function signUp(email: string, password: string, displayName: string): Promise<AppUser> {
  if (isFirebaseConfigured && auth) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (displayName) await updateProfile(cred.user, { displayName });
    return mapUser(cred.user);
  }
  const users = readDemoUsers();
  if (users.some((u) => u.email === email)) {
    throw new Error("Email already registered");
  }
  const uid = crypto.randomUUID();
  users.push({ uid, email, password, displayName });
  writeDemoUsers(users);
  const user: AppUser = { uid, email, displayName };
  setActiveDemoUser(user);
  return user;
}

export async function signIn(email: string, password: string): Promise<AppUser> {
  if (isFirebaseConfigured && auth) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return mapUser(cred.user);
  }
  const stored = readDemoUsers().find((u) => u.email === email && u.password === password);
  if (!stored) throw new Error("Invalid email or password");
  const user: AppUser = { uid: stored.uid, email: stored.email, displayName: stored.displayName };
  setActiveDemoUser(user);
  return user;
}

export async function signOut() {
  if (isFirebaseConfigured && auth) {
    await fbSignOut(auth);
    return;
  }
  setActiveDemoUser(null);
}

export function subscribeAuth(callback: (user: AppUser | null) => void): () => void {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, (u) => callback(u ? mapUser(u) : null));
  }
  // demo mode
  const emit = () => callback(getActiveDemoUser());
  emit();
  const handler = () => emit();
  window.addEventListener("demo-auth-changed", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("demo-auth-changed", handler);
    window.removeEventListener("storage", handler);
  };
}

function mapUser(u: FbUser): AppUser {
  return { uid: u.uid, email: u.email ?? "", displayName: u.displayName };
}
