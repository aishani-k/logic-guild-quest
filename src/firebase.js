import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCdUIRWVJ5lseqZmZh1m-FGo_Q_w0xLNaY",
  authDomain: "logic-guild.firebaseapp.com",
  projectId: "logic-guild",
  storageBucket: "logic-guild.firebasestorage.app",
  messagingSenderId: "852416750001",
  appId: "1:852416750001:web:ef2c91aa5e944c6b691d90"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services
export const auth = getAuth(app);
export const db = getFirestore(app);

/**
 * Helper to fetch a user's role from Firestore
 */
export const getUserRole = async (uid) => {
  try {
    const userDoc = await getDoc(doc(db, "users", uid));
    if (userDoc.exists()) {
      return userDoc.data().role; // returns 'admin' or 'student'
    }
    return null;
  } catch (error) {
    console.error("Error fetching role:", error);
    return null;
  }
};