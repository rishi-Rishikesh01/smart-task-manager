import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCtiSdFX28XAOGbsqdH-pPKjcOvB85-Hu8",
  authDomain: "smart-task-manager-app-c00bb.firebaseapp.com",
  projectId: "smart-task-manager-app-c00bb",
  storageBucket: "smart-task-manager-app-c00bb.firebasestorage.app",
  messagingSenderId: "915125374673",
  appId: "1:915125374673:web:2e4968753c2dcad16e3ff0",
  measurementId: "G-5DPCDMQZSG"
};

// Initialize Firebase only if no app exists yet (prevents duplicate-app error)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };