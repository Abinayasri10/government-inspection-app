import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyDjrc5nuLw8nU_Dgr9tX5SH1Pto3-Al-kg",
  authDomain: "government-inspection-app.firebaseapp.com",
  projectId: "government-inspection-app",
  storageBucket: "government-inspection-app.firebasestorage.app",
  messagingSenderId: "872196911461",
  appId: "1:872196911461:web:b719c81522b6218fcef18c"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firestore
export const db = getFirestore(app);

// Auth (different for web vs mobile)
let auth;
if (Platform.OS === "web") {
  auth = getAuth(app); // Web: default browser persistence
} else {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage), // Mobile: AsyncStorage persistence
  });
}
export { auth };

// Storage
export const storage = getStorage(app);
