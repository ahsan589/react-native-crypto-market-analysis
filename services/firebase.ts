import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getReactNativePersistence,
  initializeAuth,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCeBE6QO2qCWFJSfAoWZASYmzCLJKU47V0",
  authDomain: "cryptomarket-46bfd.firebaseapp.com",
  projectId: "cryptomarket-46bfd",
  storageBucket: "cryptomarket-46bfd.firebasestorage.app",
  messagingSenderId: "398899205776",
  appId: "1:398899205776:web:bfcef98e5f9a6ec7fbea15",
  measurementId: "G-CFXEGYET81",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
