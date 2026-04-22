const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, serverTimestamp } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: "AIzaSyCtiSdFX28XAOGbsqdH-pPKjcOvB85-Hu8",
  authDomain: "smart-task-manager-app-c00bb.firebaseapp.com",
  projectId: "smart-task-manager-app-c00bb",
  storageBucket: "smart-task-manager-app-c00bb.firebasestorage.app",
  messagingSenderId: "915125374673",
  appId: "1:915125374673:web:2e4968753c2dcad16e3ff0",
  measurementId: "G-5DPCDMQZSG"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function testConnection() {
  console.log("🚀 Testing Firestore Connection...");
  try {
    const docRef = await addDoc(collection(db, "test_tasks"), {
      title: "Connection Test Task",
      status: "success",
      timestamp: new Date().toISOString(),
      message: "If you see this, your Firebase connection is WORKING!"
    });
    console.log("✅ SUCCESS! Data stored with ID:", docRef.id);
    console.log("Please check your Firebase Console -> Firestore Database -> Data tab.");
    process.exit(0);
  } catch (e) {
    console.error("❌ FAILED to store data:", e.message);
    if (e.message.includes("permission-denied")) {
      console.log("\nTIP: You need to go to Firebase Console -> Firestore -> Rules and set them to 'allow read, write: if true;'");
    } else if (e.message.includes("not found")) {
      console.log("\nTIP: You need to click 'Create Database' in the Firebase Console under Firestore Database.");
    }
    process.exit(1);
  }
}

testConnection();
