// Reviews persistence.
// Stores reviews in Firestore when configured, otherwise in localStorage.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/firebase/config";

export type Review = {
  id: string;
  uid: string;
  title: string;
  language: string;
  mode: string;
  code: string;
  review: string;
  createdAt: number;
};

const LS_KEY = "ai-code-reviewer:reviews";

// ---- localStorage helpers (demo mode) ----
function readLocal(): Review[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "[]");
  } catch {
    return [];
  }
}
function writeLocal(items: Review[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(items));
}

// ---- Public API ----

export async function saveReview(
  uid: string,
  payload: Omit<Review, "id" | "uid" | "createdAt">,
): Promise<Review> {
  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, "reviews"), {
      ...payload,
      uid,
      createdAt: serverTimestamp(),
    });
    return {
      id: ref.id,
      uid,
      ...payload,
      createdAt: Date.now(),
    };
  }
  const all = readLocal();
  const item: Review = {
    id: crypto.randomUUID(),
    uid,
    createdAt: Date.now(),
    ...payload,
  };
  all.unshift(item);
  writeLocal(all);
  return item;
}

export async function listReviews(uid: string): Promise<Review[]> {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, "reviews"),
      where("uid", "==", uid),
      orderBy("createdAt", "desc"),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Omit<Review, "id" | "createdAt"> & {
        createdAt?: { toMillis?: () => number };
      };
      return {
        id: d.id,
        uid: data.uid,
        title: data.title,
        language: data.language,
        mode: data.mode,
        code: data.code,
        review: data.review,
        createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
      };
    });
  }
  return readLocal().filter((r) => r.uid === uid);
}

export async function getReview(uid: string, id: string): Promise<Review | null> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, "reviews", id));
    if (!snap.exists()) return null;
    const data = snap.data() as Omit<Review, "id" | "createdAt"> & {
      createdAt?: { toMillis?: () => number };
    };
    if (data.uid !== uid) return null;
    return {
      id: snap.id,
      uid: data.uid,
      title: data.title,
      language: data.language,
      mode: data.mode,
      code: data.code,
      review: data.review,
      createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
    };
  }
  return readLocal().find((r) => r.id === id && r.uid === uid) ?? null;
}

export async function deleteReview(uid: string, id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, "reviews", id));
    return;
  }
  writeLocal(readLocal().filter((r) => !(r.id === id && r.uid === uid)));
}
