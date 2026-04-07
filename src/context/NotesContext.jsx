import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { 
    createNote, 
    getNotesRealtime, 
    updateNote as updateNoteService, 
    deleteNote as deleteNoteService, 
    createNotebook, 
    getNotebooksRealtime, 
    deleteNotebook as deleteNotebookService,
    uploadNoteFile as uploadNoteFileService
} from '../services/firestore';

const NotesContext = createContext();

export const useNotes = () => {
    const context = useContext(NotesContext);
    if (!context) {
        throw new Error('useNotes must be used within a NotesProvider');
    }
    return context;
};

export const NotesProvider = ({ children }) => {
    const { currentUser, logActivity } = useAuth();
    const [notes, setNotes] = useState([]);
    const [notebooks, setNotebooks] = useState([]);
    const [loading, setLoading] = useState(true);

    // Sync Notes & Notebooks from Firestore
    useEffect(() => {
        if (!currentUser) {
            setNotes([]);
            setNotebooks([]);
            setLoading(false);
            return;
        }

        const unsubNotes = getNotesRealtime(currentUser.uid, (notesData) => {
            setNotes(notesData);
        });

        const unsubNotebooks = getNotebooksRealtime(currentUser.uid, (notebooksData) => {
            setNotebooks(notebooksData);
        });

        setLoading(false);

        return () => {
            if (unsubNotes) unsubNotes();
            if (unsubNotebooks) unsubNotebooks();
        };
    }, [currentUser]);

    const addNote = async (note) => {
        if (!currentUser) throw new Error('You must be logged in to add notes.');
        try {
            await createNote(currentUser.uid, {
                ...note,
                pinned: false,
                tags: note.tags || []
            });
            await logActivity(currentUser.uid, `Created note: "${note.title}"`);
        } catch (error) {
            console.error('Error adding note:', error);
            throw error;
        }
    };

    const deleteNote = async (id) => {
        if (!currentUser) return;
        const note = notes.find(n => n.id === id);
        try {
            await deleteNoteService(currentUser.uid, id);
            if (note) {
                await logActivity(currentUser.uid, `Deleted note: "${note.title}"`);
            }
        } catch (error) {
            console.error('Error deleting note:', error);
        }
    };

    const updateNote = async (id, updatedData) => {
        if (!currentUser) throw new Error('You must be logged in to update notes.');
        try {
            await updateNoteService(currentUser.uid, id, updatedData);
        } catch (error) {
            console.error('Error updating note:', error);
            throw error;
        }
    };

    const togglePinNote = async (id) => {
        const note = notes.find(n => n.id === id);
        if (note) {
            try {
                await updateNote(id, { pinned: !note.pinned });
            } catch (error) {
                // Pin toggle failure is non-critical
            }
        }
    };

    const uploadFile = async (file) => {
        if (!currentUser) throw new Error('You must be logged in to upload files.');
        try {
            const result = await uploadNoteFileService(currentUser.uid, file);
            return result;
        } catch (error) {
            console.error('Error uploading file:', error);
            throw error;
        }
    };

    const addNotebook = async (title) => {
        if (!currentUser) return;
        try {
            await createNotebook(currentUser.uid, title);
            await logActivity(currentUser.uid, `Created notebook: "${title}"`);
        } catch (error) {
            console.error('Error adding notebook:', error);
        }
    };

    const deleteNotebook = async (id) => {
        if (!currentUser) return;
        const notebook = notebooks.find(nb => nb.id === id);
        try {
            await deleteNotebookService(currentUser.uid, id);
            
            // Remove notebookId from associated notes
            const associatedNotes = notes.filter(n => n.notebookId === id);
            await Promise.all(associatedNotes.map(n => updateNote(n.id, { notebookId: null })));
            
            if (notebook) {
                await logActivity(currentUser.uid, `Deleted notebook: "${notebook.title || notebook.name}"`);
            }
        } catch (error) {
            console.error('Error deleting notebook:', error);
        }
    };

    const getNotebookName = (id) => {
        const notebook = notebooks.find(nb => nb.id === id);
        return notebook ? (notebook.title || notebook.name) : 'Uncategorized';
    };

    const getNotebookCount = (id) => {
        return notes.filter(n => n.notebookId === id).length;
    };

    return (
        <NotesContext.Provider value={{
            notes,
            notebooks,
            loading,
            addNote,
            deleteNote,
            updateNote,
            togglePinNote,
            addNotebook,
            deleteNotebook,
            getNotebookName,
            getNotebookCount,
            uploadFile
        }}>
            {children}
        </NotesContext.Provider>
    );
};
