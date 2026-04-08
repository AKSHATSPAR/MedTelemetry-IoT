// Firebase configuration for MedTelemetry Mobile App
import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyCii-cJWWY3FBPaBkOHUyFO4gH-bH3Z6XU",
  authDomain: "medtelemetry-af592.firebaseapp.com",
  projectId: "medtelemetry-af592",
  storageBucket: "medtelemetry-af592.firebasestorage.app",
  messagingSenderId: "289451355091",
  appId: "1:289451355091:web:79289ab01899363df99d26",
  measurementId: "G-ZWD2H1XGHP"
};

const app = initializeApp(firebaseConfig);

const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

const db = getFirestore(app);

// ThingSpeak
export const THINGSPEAK = {
  channelId: '3317905',
  readApiKey: 'GM0GNOAKA9LJKQXJ',
  pollMs: 15000,
};

export const THRESHOLDS = {
  bpmLow: 50,
  bpmHigh: 120,
  tempLow: 35.0,
  tempHigh: 38.0,
  humHigh: 70.0,
  offlineMins: 5,
};

export { app, auth, db };
