import { getFirestore } from 'firebase/firestore';
import app from './firebase-app';
export { auth } from './firebase-auth';

export const db = getFirestore(app);
export default app;
