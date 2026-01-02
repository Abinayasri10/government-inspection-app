// Firebase setup script for creating users and initial data

import { initializeApp } from "firebase/app"
import { getFirestore, collection, addDoc, doc, setDoc } from "firebase/firestore"
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth"

// Your Firebase config
const firebaseConfig = {
  // Add your Firebase configuration here
 apiKey: "AIzaSyDjrc5nuLw8nU_Dgr9tX5SH1Pto3-Al-kg",
  authDomain: "government-inspection-app.firebaseapp.com",
  projectId: "government-inspection-app",
  storageBucket: "government-inspection-app.firebasestorage.app",
  messagingSenderId: "872196911461",
  appId: "1:872196911461:web:b719c81522b6218fcef18c"

}

const app = initializeApp(firebaseConfig)
const db = getFirestore(app)
const auth = getAuth(app)

// Updated sample users data with DEO
const sampleUsers = [
  {
    name: "Rajesh Kumar",
    aadhaar: "123456789012",
    department: "education",
    role: "beo",
    email: "123456789012@gov.in",
  },
  {
    name: "Dr. Sunita Sharma", // DEO User
    aadhaar: "567890123456",
    department: "education",
    role: "deo",
    email: "567890123456@gov.in",
  },
  {
    name: "Amit Singh", // CEO User
    aadhaar: "678901234567",
    department: "education",
    role: "ceo",
    email: "678901234567@gov.in",
  },
  {
    name: "Priya Sharma",
    aadhaar: "234567890123",
    department: "health",
    role: "officer",
    email: "234567890123@gov.in",
  },
  {
    name: "Dr. Ramesh Gupta", // BMO User
    aadhaar: "789012345678",
    department: "health",
    role: "bmo",
    email: "789012345678@gov.in",
  },
  {
    name: "Dr. Kavita Patel", // CMO User
    aadhaar: "890123456789",
    department: "health",
    role: "cmo",
    email: "890123456789@gov.in",
  },
  {
    name: "Amit Singh",
    aadhaar: "345678901234",
    department: "food",
    role: "inspector",
    email: "345678901234@gov.in",
  },
  {
    name: "Dr. Ravi Kumar", // DHO User
    aadhaar: "901234567890",
    department: "food",
    role: "dho",
    email: "901234567890@gov.in",
  },
  {
    name: "Sunita Devi",
    aadhaar: "456789012345",
    department: "construction",
    role: "auditor",
    email: "456789012345@gov.in",
  },
  {
    name: "Eng. Vikram Singh", // AE User
    aadhaar: "012345678901",
    department: "construction",
    role: "ae",
    email: "012345678901@gov.in",
  },
  {
    name: "Collector Rajesh",
    aadhaar: "111111111111",
    department: "admin",
    role: "collector",
    email: "111111111111@gov.in",
  },
  {
    name: "Admin User",
    aadhaar: "999999999999",
    department: "admin",
    role: "admin",
    email: "999999999999@gov.in",
  },
]

// Sample locations for assignments
const sampleLocations = [
  {
    name: "Government Primary School, Sector 1",
    address: "Sector 1, Block A, District XYZ",
    department: "education",
    coordinates: { latitude: 28.6139, longitude: 77.209 },
  },
  {
    name: "Government High School, Sector 2",
    address: "Sector 2, Block B, District XYZ",
    department: "education",
    coordinates: { latitude: 28.7041, longitude: 77.1025 },
  },
  {
    name: "Primary Health Center, Village ABC",
    address: "Village ABC, Block B, District XYZ",
    department: "health",
    coordinates: { latitude: 28.7041, longitude: 77.1025 },
  },
  {
    name: "District Hospital, Main City",
    address: "Main City, District XYZ",
    department: "health",
    coordinates: { latitude: 28.5355, longitude: 77.391 },
  },
  {
    name: "Government School Kitchen, Sector 2",
    address: "Sector 2, Block C, District XYZ",
    department: "food",
    coordinates: { latitude: 28.5355, longitude: 77.391 },
  },
  {
    name: "School Construction Site, Village DEF",
    address: "Village DEF, Block D, District XYZ",
    department: "construction",
    coordinates: { latitude: 28.4595, longitude: 77.0266 },
  },
]

async function setupFirebaseData() {
  try {
    console.log("Setting up Firebase data...")

    // Create users in Firebase Auth and Firestore
    for (const userData of sampleUsers) {
      try {
        const password = `${userData.aadhaar}${userData.role}`

        // Create user in Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(auth, userData.email, password)

        // Add user profile to Firestore
        await setDoc(doc(db, "users", userCredential.user.uid), {
          ...userData,
          uid: userCredential.user.uid,
          createdAt: new Date().toISOString(),
          isActive: true,
        })

        console.log(`Created user: ${userData.name} (${userData.role})`)
      } catch (error) {
        console.error(`Error creating user ${userData.name}:`, error)
      }
    }

    // Add sample locations
    for (const location of sampleLocations) {
      await addDoc(collection(db, "locations"), {
        ...location,
        createdAt: new Date().toISOString(),
      })
      console.log(`Added location: ${location.name}`)
    }

    console.log("Firebase setup completed successfully!")
  } catch (error) {
    console.error("Error setting up Firebase data:", error)
  }
}

// Run the setup
setupFirebaseData()
