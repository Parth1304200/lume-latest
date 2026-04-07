import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    orderBy,
    serverTimestamp,
    where,
    increment
} from 'firebase/firestore';
import { db } from '../firebase';
import { storage } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

/**
 * File Upload Service
 */
export const uploadNoteFile = async (userId, file) => {
    if (!userId || !file) throw new Error('User ID and file are required');
    const maxSize = 25 * 1024 * 1024; // 25MB
    if (file.size > maxSize) throw new Error('File size exceeds 25MB limit');

    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(storage, `users/${userId}/uploads/${timestamp}_${safeName}`);

    await uploadBytes(storageRef, file);
    const fileUrl = await getDownloadURL(storageRef);

    return {
        fileUrl,
        fileName: file.name,
        fileType: file.type
    };
};

/**
 * Notes Service
 */
export const createNote = async (userId, noteData) => {
    if (!userId) throw new Error('User ID is required');
    const docRef = await addDoc(collection(db, 'users', userId, 'notes'), {
        ...noteData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        tags: noteData.tags || []
    });

    // Increment count on user doc
    await updateDoc(doc(db, 'users', userId), {
        notesCount: increment(1)
    });

    return docRef.id;
};

export const getNotesRealtime = (userId, callback) => {
    if (!userId) return null;
    const q = query(
        collection(db, 'users', userId, 'notes'),
        orderBy('createdAt', 'desc'),
        orderBy('__name__', 'desc') // Secondary sort by document ID for stability
    );
    return onSnapshot(q, (snapshot) => {
        const notes = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            // Add a friendly date field for the UI if needed
            date: typeof doc.data().createdAt?.toDate === 'function' ? doc.data().createdAt.toDate().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            }) : 'Just now'
        }));
        callback(notes);
    });
};

export const updateNote = async (userId, noteId, updatedData) => {
    if (!userId || !noteId) throw new Error('User ID and Note ID are required');

    // Clean up updatedData to remove fields that shouldn't be sent back to Firestore
    const { id, date, createdAt, updatedAt, ...cleanData } = updatedData;

    const noteRef = doc(db, 'users', userId, 'notes', noteId);
    await updateDoc(noteRef, {
        ...cleanData,
        updatedAt: serverTimestamp()
    });
};

export const deleteNote = async (userId, noteId) => {
    if (!userId || !noteId) throw new Error('User ID and Note ID are required');
    await deleteDoc(doc(db, 'users', userId, 'notes', noteId));
    
    // Decrement count on user doc
    await updateDoc(doc(db, 'users', userId), {
        notesCount: increment(-1)
    });
};

/**
 * Notebooks Service
 */
export const createNotebook = async (userId, name) => {
    if (!userId) throw new Error('User ID is required');
    const docRef = await addDoc(collection(db, 'users', userId, 'notebooks'), {
        name,
        createdAt: serverTimestamp()
    });
    return docRef.id;
};

export const getNotebooksRealtime = (userId, callback) => {
    if (!userId) return null;
    const q = query(
        collection(db, 'users', userId, 'notebooks'),
        orderBy('createdAt', 'desc')
    );
    return onSnapshot(q, (snapshot) => {
        const notebooks = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        callback(notebooks);
    });
};

export const deleteNotebook = async (userId, notebookId) => {
    if (!userId || !notebookId) throw new Error('User ID and Notebook ID are required');
    await deleteDoc(doc(db, 'users', userId, 'notebooks', notebookId));
};
