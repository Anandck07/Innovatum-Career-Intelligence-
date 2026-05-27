/** 
 * VTUNotes Mock Intelligence Layer (V2)
 * This replaces the real Firebase for the Standalone Kit
 */
export const auth = {
    currentUser: {
        uid: "mock-student-123",
        displayName: "Placement Expert",
        photoURL: ""
    }
};

export const onAuthStateChanged = (auth, callback) => {
    callback(auth.currentUser);
};

export const signOut = () => Promise.resolve();

// Firestore Mock Layer for Standalone Compatibility
export const db = {};
export const doc = () => ({});
export const collection = () => ({});
export const query = () => ({});
export const getDoc = () => Promise.resolve({
    exists: () => true,
    data: () => ({
        name: "Placement Expert",
        usn: "1VT24CS001",
        branch: "CSE",
        semester: "4",
        xp: 1500,
        solved_problems: [],
        photoURL: ""
    })
});
export const getDocs = () => Promise.resolve({ empty: true, docs: [] });
export const setDoc = () => Promise.resolve();
export const serverTimestamp = () => new Date();
export const orderBy = () => ({});
export const limit = () => ({});
export const where = () => ({});
