import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyCtiSdFX28XAOGbsqdH-pPKjcOvB85-Hu8",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "smart-task-manager-app-c00bb.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "smart-task-manager-app-c00bb",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "smart-task-manager-app-c00bb.firebasestorage.app",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "915125374673",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "1:915125374673:web:2e4968753c2dcad16e3ff0",
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-5DPCDMQZSG"
};

// Initialize Firebase only if no app exists yet
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const auth = getAuth(app);

// Use initializeFirestore for better web persistence control if needed
const db = getFirestore(app);

export { app, auth, db };