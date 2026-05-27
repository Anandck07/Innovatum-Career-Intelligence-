// Feedback Firebase Integration
import { db } from './firebase-config.js';
import { collection, addDoc, getDocs, query, orderBy, limit, where } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const FEEDBACK_COLLECTION = 'page_feedback';

export async function submitFeedback(pageId, type, text) {
  // pageId: identifier for the current page (e.g. 'ada_bcs401')
  // type: 'yes' | 'no' | 'suggestion'
  // text: suggestion string
  try {
    await addDoc(collection(db, FEEDBACK_COLLECTION), {
      pageId,
      type,
      text: text || '',
      created: new Date().toISOString()
    });
    return true;
  } catch (e) {
    console.error("Error submitting feedback:", e);
    return false;
  }
}

export async function getFeedbackStats(pageId) {
  // Returns {yes: count, no: count, suggestions: [text]} specific to pageId
  const q = query(
    collection(db, FEEDBACK_COLLECTION), 
    where('pageId', '==', pageId),
    orderBy('created', 'desc'), 
    limit(20)
  );
  
  try {
    const snap = await getDocs(q);
    let yes = 0, no = 0, suggestions = [];
    snap.forEach(doc => {
      const d = doc.data();
      if (d.type === 'yes') yes++;
      else if (d.type === 'no') no++;
      else if (d.type === 'suggestion' && d.text) suggestions.push(d.text);
    });
    return { yes, no, suggestions };
  } catch (e) {
    console.error("Error getting feedback stats:", e);
    return { yes: 0, no: 0, suggestions: [] };
  }
}
