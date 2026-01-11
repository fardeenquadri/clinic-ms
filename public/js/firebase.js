import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBzXelq7-5M-yIGzyhx1HMg8ib0YNTJQbo",
  authDomain: "clinic-ms-43532.firebaseapp.com",
  projectId: "clinic-ms-43532",
  storageBucket: "clinic-ms-43532.firebasestorage.app",
  messagingSenderId: "614778378902",
  appId: "1:614778378902:web:32ae3383760d0f025a80b7",
  measurementId: "G-KGSW8B24W5",
  databaseURL: "https://clinic-ms-43532-default-rtdb.asia-southeast1.firebasedatabase.app/" 
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const rtdb = getDatabase(app);
