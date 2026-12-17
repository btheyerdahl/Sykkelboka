// Oppstart av Firebase: innlogging og Firestore med lokal (offline) lagring.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, connectAuthEmulator,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch, getDocFromServer, deleteField,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  // Data lagres i nettleseren, så appen virker uten dekning.
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

// Bare for lokal testing: http://localhost:…/?emulator kobler til Firebase-emulatoren.
if (location.hostname === 'localhost' && location.search.includes('emulator')) {
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, 'localhost', 8080);
}

export {
  onAuthStateChanged, signInWithEmailAndPassword, signOut,
  collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch, getDocFromServer, deleteField,
};
