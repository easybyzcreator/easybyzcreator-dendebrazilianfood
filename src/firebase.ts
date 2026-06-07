import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCDOEKWIvFq-YFnrnB4R_saPt85B4g9HGg",
  authDomain: "app-dende-braz-food.firebaseapp.com",
  projectId: "app-dende-braz-food",
  storageBucket: "app-dende-braz-food.firebasestorage.app",
  messagingSenderId: "45293121715",
  appId: "1:45293121715:web:f739767bffa73ec89b40c6",
  measurementId: "G-FVRK1EVDSZ"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const analytics = getAnalytics(app);
