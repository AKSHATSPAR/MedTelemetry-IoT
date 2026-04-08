/* ═══════════════════════════════════════════════════════════════
   Firebase Configuration — MedTelemetry
   
   ⚠️  SETUP INSTRUCTIONS:
   1. Go to https://console.firebase.google.com
   2. Click "Add Project" → name it "medtelemetry" → Create
   3. Go to Project Settings → General → scroll to "Your apps"
   4. Click the </> (web) icon → Register app as "MedTelemetry Web"
   5. Copy the firebaseConfig object and paste below
   6. Enable Authentication:
      - Go to Authentication → Sign-in method
      - Enable "Email/Password" and "Google"
   7. Enable Firestore:
      - Go to Firestore Database → Create Database
      - Start in Test Mode (we'll add rules later)
      - Choose your nearest region
   ═══════════════════════════════════════════════════════════════ */

// Import Firebase modules from CDN
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
         signInWithPopup, GoogleAuthProvider, signOut, updateProfile } 
         from 'https://www.gstatic.com/firebasejs/10.14.0/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, addDoc, deleteDoc, 
         query, orderBy, limit, serverTimestamp, where }
         from 'https://www.gstatic.com/firebasejs/10.14.0/firebase-firestore.js';

// ════════════════════════════════════════════════
//  PASTE YOUR FIREBASE CONFIG HERE
//  (from Firebase Console → Project Settings)
// ════════════════════════════════════════════════
const firebaseConfig = {
  apiKey: "AIzaSyCii-cJWWY3FBPaBkOHUyFO4gH-bH3Z6XU",
  authDomain: "medtelemetry-af592.firebaseapp.com",
  projectId: "medtelemetry-af592",
  storageBucket: "medtelemetry-af592.firebasestorage.app",
  messagingSenderId: "289451355091",
  appId: "1:289451355091:web:79289ab01899363df99d26",
  measurementId: "G-ZWD2H1XGHP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// ThingSpeak Config
const THINGSPEAK = {
  channelId: '3317905',
  readApiKey: 'GM0GNOAKA9LJKQXJ',
  pollMs: 15000,
  histResults: 30,
};

// Clinical Thresholds (defaults — can be overridden from Firestore user settings)
const THRESHOLDS = {
  bpmLow: 50,
  bpmHigh: 120,
  tempLow: 35.0,
  tempHigh: 38.0,
  humHigh: 70.0,
  offlineMins: 5,
};

// Export everything
export { 
  app, auth, db, googleProvider,
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, signOut, updateProfile,
  collection, doc, setDoc, getDoc, getDocs, addDoc, deleteDoc,
  query, orderBy, limit, serverTimestamp, where,
  THINGSPEAK, THRESHOLDS 
};
