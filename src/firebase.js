import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD6YbvfW4OwB7G0CE9vIN-itGBb__tHpck",
  authDomain: "alemtiaz-clinic.firebaseapp.com",
  projectId: "alemtiaz-clinic",
  storageBucket: "alemtiaz-clinic.firebasestorage.app",
  messagingSenderId: "275701117078",
  appId: "1:275701117078:web:ab7f83670f5837a30d52b7"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
