// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyBW5iWg5mCgbzjF9MBdR32VJi4uX2JHf0A",
  authDomain: "mcb-database-b9815.firebaseapp.com",
  projectId: "mcb-database-b9815",
  storageBucket: "mcb-database-b9815.appspot.com",
  messagingSenderId: "541175340452",
  appId: "1:541175340452:web:156f7c14ef081bde633531",
  measurementId: "G-Y2DY5J84RL"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// IndexedDB for offline storage
let dbPromise = indexedDB.open("mcb-db", 1);
dbPromise.onupgradeneeded = (e) => {
  let db = e.target.result;
  if (!db.objectStoreNames.contains("jobs")) {
    db.createObjectStore("jobs", { keyPath: "id", autoIncrement: true });
  }
};

function saveJobOffline(job) {
  let tx = dbPromise.result.transaction("jobs", "readwrite");
  tx.objectStore("jobs").add(job);
}

// Google Login
function login() {
  const provider = new firebase.auth.GoogleAuthProvider();
  auth.signInWithPopup(provider)
    .then(result => console.log("Signed in:", result.user.displayName))
    .catch(err => console.error(err));
}
function logout() { auth.signOut(); }

// Track auth state
auth.onAuthStateChanged(user => {
  if (user) {
    document.getElementById("user-info").innerText = `Signed in as ${user.displayName}`;
    document.getElementById("login-btn").style.display = "none";
    document.getElementById("logout-btn").style.display = "block";
    document.getElementById("app-content").style.display = "block";
    loadJobs();
  } else {
    document.getElementById("user-info").innerText = "Not signed in";
    document.getElementById("login-btn").style.display = "block";
    document.getElementById("logout-btn").style.display = "none";
    document.getElementById("app-content").style.display = "none";
  }
});

// Handle job form
document.getElementById("jobForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  let jobName = document.getElementById("jobName").value;
  if (!jobName) return;

  const job = { name: jobName, timestamp: Date.now() };
  saveJobOffline(job);

  const user = auth.currentUser;
  if (user) {
    await db.collection("jobs").add({ ...job, uid: user.uid });
  }

  document.getElementById("jobName").value = "";
  loadJobs();
});

async function loadJobs() {
  const list = document.getElementById("jobList");
  list.innerHTML = "";

  const user = auth.currentUser;
  if (!user) return;

  let snapshot = await db.collection("jobs").where("uid", "==", user.uid).get();
  snapshot.forEach(doc => {
    let li = document.createElement("li");
    li.textContent = doc.data().name;
    list.appendChild(li);
  });
}