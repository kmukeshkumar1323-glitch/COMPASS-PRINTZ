import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth, setPersistence, browserSessionPersistence } from "firebase/auth";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDH2u7gpUTdrfSrv03gJyptLfU2kcLgdaA",
  authDomain: "compass-printz.firebaseapp.com",
  projectId: "compass-printz",
  storageBucket: "compass-printz.firebasestorage.app",
  messagingSenderId: "994525501721",
  appId: "1:994525501721:web:4c9146becbd8fd93678d88"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);

// Keep the session only for the current tab/browser session.
// The user stays signed in during normal use and page refreshes,
// but is logged out once the tab or browser is closed and reopened.
setPersistence(auth, browserSessionPersistence).catch((error) => {
  console.error("Failed to set auth persistence:", error);
});

console.log("Firebase initialized:", app);
export default app;
