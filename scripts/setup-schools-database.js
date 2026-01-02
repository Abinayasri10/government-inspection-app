// Mock Schools Database Setup Script for Education Department

const { initializeApp } = require("firebase/app")
const { getFirestore, collection, addDoc, doc, setDoc } = require("firebase/firestore")

// Firebase configuration
const firebaseConfig = {
  // Add your Firebase configuration here
 apiKey: "AIzaSyDjrc5nuLw8nU_Dgr9tX5SH1Pto3-Al-kg",
  authDomain: "government-inspection-app.firebaseapp.com",
  projectId: "government-inspection-app",
  storageBucket: "government-inspection-app.firebasestorage.app",
  messagingSenderId: "872196911461",
  appId: "1:872196911461:web:b719c81522b6218fcef18c"

}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

const mockSchools = [
  {
    id: "school_001",
    name: "Government Primary School Rajajinagar",
    address: "Rajajinagar, Bangalore, Karnataka - 560010",
    schoolType: "Government",
    level: "primary",
    principalName: "Mrs. Sunitha Rao",
    principalPhone: "+91 9876543210",
    totalStudents: 245,
    totalTeachers: 12,
    establishedYear: 1985,
    lastInspectionDate: "2023-08-15",
    coordinates: {
      latitude: 12.9716,
      longitude: 77.5946,
    },
    infrastructure: {
      totalClassrooms: 8,
      hasLibrary: true,
      hasPlayground: true,
      hasToilets: true,
      separateToiletsForGirls: true,
      hasElectricity: true,
      hasWaterSupply: true,
      hasMidDayMealKitchen: true,
    },
    facilities: {
      computerLab: false,
      scienceLab: false,
      smartClassrooms: 2,
      rampForDisabled: true,
    },
  },
  {
    id: "school_002",
    name: "Government High School Malleswaram",
    address: "Malleswaram, Bangalore, Karnataka - 560003",
    schoolType: "Government",
    level: "secondary",
    principalName: "Mr. Rajesh Kumar",
    principalPhone: "+91 9876543211",
    totalStudents: 420,
    totalTeachers: 18,
    establishedYear: 1978,
    lastInspectionDate: "2023-07-22",
    coordinates: {
      latitude: 13.0067,
      longitude: 77.5667,
    },
    infrastructure: {
      totalClassrooms: 15,
      hasLibrary: true,
      hasPlayground: true,
      hasToilets: true,
      separateToiletsForGirls: true,
      hasElectricity: true,
      hasWaterSupply: true,
      hasMidDayMealKitchen: true,
    },
    facilities: {
      computerLab: true,
      scienceLab: true,
      smartClassrooms: 5,
      rampForDisabled: true,
    },
  },
  {
    id: "school_003",
    name: "Government Higher Secondary School Jayanagar",
    address: "Jayanagar 4th Block, Bangalore, Karnataka - 560011",
    schoolType: "Government",
    level: "higher_secondary",
    principalName: "Dr. Priya Sharma",
    principalPhone: "+91 9876543212",
    totalStudents: 680,
    totalTeachers: 28,
    establishedYear: 1965,
    lastInspectionDate: "2023-09-10",
    coordinates: {
      latitude: 12.9279,
      longitude: 77.5837,
    },
    infrastructure: {
      totalClassrooms: 22,
      hasLibrary: true,
      hasPlayground: true,
      hasToilets: true,
      separateToiletsForGirls: true,
      hasElectricity: true,
      hasWaterSupply: true,
      hasMidDayMealKitchen: true,
    },
    facilities: {
      computerLab: true,
      scienceLab: true,
      smartClassrooms: 8,
      rampForDisabled: true,
    },
  },
  {
    id: "school_004",
    name: "Government Primary School Whitefield",
    address: "Whitefield, Bangalore, Karnataka - 560066",
    schoolType: "Government",
    level: "primary",
    principalName: "Mrs. Lakshmi Devi",
    principalPhone: "+91 9876543213",
    totalStudents: 180,
    totalTeachers: 9,
    establishedYear: 1992,
    lastInspectionDate: "2023-06-28",
    coordinates: {
      latitude: 12.9698,
      longitude: 77.75,
    },
    infrastructure: {
      totalClassrooms: 6,
      hasLibrary: false,
      hasPlayground: true,
      hasToilets: true,
      separateToiletsForGirls: true,
      hasElectricity: true,
      hasWaterSupply: true,
      hasMidDayMealKitchen: true,
    },
    facilities: {
      computerLab: false,
      scienceLab: false,
      smartClassrooms: 1,
      rampForDisabled: false,
    },
  },
  {
    id: "school_005",
    name: "Government High School Electronic City",
    address: "Electronic City Phase 1, Bangalore, Karnataka - 560100",
    schoolType: "Government",
    level: "secondary",
    principalName: "Mr. Venkatesh Murthy",
    principalPhone: "+91 9876543214",
    totalStudents: 350,
    totalTeachers: 16,
    establishedYear: 2001,
    lastInspectionDate: "2023-08-05",
    coordinates: {
      latitude: 12.8456,
      longitude: 77.6603,
    },
    infrastructure: {
      totalClassrooms: 12,
      hasLibrary: true,
      hasPlayground: true,
      hasToilets: true,
      separateToiletsForGirls: true,
      hasElectricity: true,
      hasWaterSupply: true,
      hasMidDayMealKitchen: true,
    },
    facilities: {
      computerLab: true,
      scienceLab: true,
      smartClassrooms: 4,
      rampForDisabled: true,
    },
  },
]

const setupSchoolsDatabase = async () => {
  try {
    console.log("🏫 Setting up schools database...")

    // Add schools to Firestore
    for (const school of mockSchools) {
      await setDoc(doc(db, "schools", school.id), school)
      console.log(`✅ Added school: ${school.name}`)
    }

    console.log("🎉 Schools database setup completed successfully!")
    console.log(`📊 Total schools added: ${mockSchools.length}`)
  } catch (error) {
    console.error("❌ Error setting up schools database:", error)
  }
}

// Run the setup
setupSchoolsDatabase()
