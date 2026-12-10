import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import type { UserProfile } from './user-profile';

/**
 * Subscribes to the user's Firestore profile in real time.
 *
 * `onData` receives `null` when the document does not exist yet, which lets
 * the page present an empty-but-editable state instead of an error.
 */
export function subscribeToUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      onData(snapshot.exists() ? (snapshot.data() as UserProfile) : null);
    },
    (error) => onError(error),
  );
}

export interface SaveUserProfileOptions {
  isNew: boolean;
  email?: string | null;
}

/**
 * Persists profile changes with `merge: true`, so fields owned by other
 * features (plan, scores, onboarding metadata) are never overwritten.
 */
export async function saveUserProfile(
  uid: string,
  profile: UserProfile,
  options: SaveUserProfileOptions,
): Promise<void> {
  const payload: Record<string, unknown> = {
    ...profile,
    updatedAt: serverTimestamp(),
  };

  if (options.email) payload.email = options.email;

  if (options.isNew) {
    payload.createdAt = serverTimestamp();
    payload.plan = profile.plan ?? 'free';
  }

  for (const key of Object.keys(payload)) {
    if (payload[key] === undefined) delete payload[key];
  }

  await setDoc(doc(db, 'users', uid), payload, { merge: true });
}
