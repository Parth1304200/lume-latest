import React, { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import NoteCard from '../components/ui/NoteCard';
import Button from '../components/ui/Button';
import { Plus, X, AlertCircle, Hash, Upload, FileText, Download } from 'lucide-react';
import './Dashboard.css';
import { useNotes } from '../context/NotesContext';
import { useAuth } from '../context/AuthContext';
import { checkLimit } from '../services/subscriptionService';
import UpgradeModal from '../components/ui/UpgradeModal';

// React Quill Integration
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import debounce from 'lodash.debounce';

const Dashboard = () => {
    const { notes, addNote, deleteNote, updateNote, togglePinNote, notebooks, uploadFile } = useNotes();
    const { userProfile } = useAuth();
    const [searchQuery, setSearchQuery] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

    // Modal Form State
    const [noteTitle, setNoteTitle] = useState('');
    const [noteContent, setNoteContent] = useState('');
    const [tags, setTags] = useState(''); // String for UI input
    const [selectedNotebookId, setSelectedNotebookId] = useState('');
    const [editingNoteId, setEditingNoteId] = useState(null);
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // Upload mode state
    const [noteMode, setNoteMode] = useState('write');
    const [uploadedFile, setUploadedFile] = useState(null);
    const fileInputRef = useRef(null);

    // Delete Confirmation State
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [noteToDeleteId, setNoteToDeleteId] = useState(null);

    // Custom Drag State
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    const filteredNotes = notes.filter(note => {
        const title = (note.title || '').toLowerCase();
        const preview = (note.preview || '').toLowerCase();
        const query = (searchQuery || '').toLowerCase();
        return title.includes(query) || preview.includes(query);
    });

    // Sort: Pinned first, then by date 
    const sortedNotes = [...filteredNotes].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;

        // Use createdAt for stable sorting
        const timeA = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0;
        const timeB = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0;
        if (timeB !== timeA) return timeB - timeA;

        // Final fallback: stable string comparison of IDs
        return (b.id || '').localeCompare(a.id || '');
    });

    const handleSearch = (term) => {
        setSearchQuery(term);
    };

    // Autosave Logic
    const debouncedSave = useCallback(
        debounce(async (id, data, currentNote) => {
            // Equality Guard: Check if anything actually changed from what's already on the server
            if (currentNote &&
                data.title === currentNote.title &&
                data.content === currentNote.content &&
                JSON.stringify(data.tags) === JSON.stringify(currentNote.tags || []) &&
                data.notebookId === (currentNote.notebookId || null)) {
                return;
            }

            setIsSaving(true);
            try {
                await updateNote(id, data);
            } catch (err) {
                console.error('Autosave failed:', err);
            } finally {
                setIsSaving(false);
            }
        }, 1000),
        [updateNote]
    );

    const handleFieldChange = (field, value) => {
        if (!editingNoteId || !isModalOpen) return;

        const currentNote = notes.find(n => n.id === editingNoteId);

        // Prepare current state for check
        const newState = {
            title: field === 'title' ? value : noteTitle,
            content: field === 'content' ? value : noteContent,
            tags: field === 'tags' ? value.split(',').map(tag => tag.trim()).filter(tag => tag !== '') : tags.split(',').map(tag => tag.trim()).filter(tag => tag !== ''),
            notebookId: field === 'notebookId' ? (value || null) : (selectedNotebookId || null)
        };

        debouncedSave(editingNoteId, newState, currentNote);
    };

    // Replaced aggressive useEffect with explicit field change handlers below

    const handleNewNote = () => {
        if (!checkLimit(userProfile, 'notes', notes.length)) {
            setIsUpgradeModalOpen(true);
            return;
        }
        setEditingNoteId(null);
        setNoteTitle('');
        setNoteContent('');
        setTags('');
        setSelectedNotebookId('');
        setNoteMode('write');
        setUploadedFile(null);
        setError('');
        setIsModalOpen(true);
        setPosition({ x: 0, y: 0 });
    };

    const handleEditNote = (note) => {
        if (note.type === 'file') return; // File notes can't be edited in modal
        setEditingNoteId(note.id);
        setNoteTitle(note.title);
        setNoteContent(note.content || note.preview);
        setTags(note.tags ? note.tags.join(', ') : '');
        setSelectedNotebookId(note.notebookId || '');
        setNoteMode('write');
        setUploadedFile(null);
        setError('');
        setIsModalOpen(true);
        setPosition({ x: 0, y: 0 });
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const allowedTypes = [
            'application/pdf',
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];

        if (!allowedTypes.includes(file.type)) {
            setError('Only PDF, PPT, PPTX, DOC, and DOCX files are allowed.');
            return;
        }

        if (file.size > 25 * 1024 * 1024) {
            setError('File size must be under 25MB.');
            return;
        }

        setUploadedFile(file);
        setError('');
    };

    const formatFileSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const handleDeleteClick = (id) => {
        setNoteToDeleteId(id);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = () => {
        if (noteToDeleteId) {
            deleteNote(noteToDeleteId);
            setIsDeleteModalOpen(false);
            setNoteToDeleteId(null);
        }
    };

    // Drag Handlers
    const handleMouseDown = (e) => {
        if (e.target.closest('.modal-close-btn')) return;
        setIsDragging(true);
        setDragStart({
            x: e.clientX - position.x,
            y: e.clientY - position.y
        });
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        setPosition({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y
        });
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleSaveNote = async () => {
        if (!noteTitle.trim()) {
            setError('Title is required.');
            return;
        }

        setIsSaving(true);
        setError('');

        try {
            const tagsArray = tags.split(',').map(tag => tag.trim()).filter(tag => tag !== '');

            if (noteMode === 'upload') {
                if (!uploadedFile && !editingNoteId) {
                    setError('Please select a file to upload.');
                    setIsSaving(false);
                    return;
                }

                if (uploadedFile) {
                    const { fileUrl, fileName, fileType } = await uploadFile(uploadedFile);

                    const noteData = {
                        title: noteTitle.trim(),
                        content: '',
                        preview: `📎 ${fileName}`,
                        notebookId: selectedNotebookId || null,
                        tags: tagsArray,
                        type: 'file',
                        fileUrl,
                        fileName,
                        fileType
                    };

                    if (editingNoteId) {
                        await updateNote(editingNoteId, noteData);
                    } else {
                        await addNote(noteData);
                    }
                }
            } else {
                const noteData = {
                    title: noteTitle.trim(),
                    content: noteContent,
                    preview: noteContent.replace(/<[^>]*>/g, '').substring(0, 100) + '...',
                    notebookId: selectedNotebookId || null,
                    tags: tagsArray,
                    type: 'text'
                };

                if (editingNoteId) {
                    await updateNote(editingNoteId, noteData);
                } else {
                    await addNote(noteData);
                }
            }

            setIsModalOpen(false);
            setNoteTitle('');
            setNoteContent('');
            setTags('');
            setUploadedFile(null);
            setNoteMode('write');
            setEditingNoteId(null);
        } catch (err) {
            console.error('Error saving note:', err);
            setError(err.message || 'Failed to save note. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="dashboard-layout" onMouseMove={isDragging ? handleMouseMove : undefined} onMouseUp={isDragging ? handleMouseUp : undefined}>
            <Sidebar />
            <main className="main-content">
                <Topbar onSearch={handleSearch} />

                <div className="content-container">
                    <div className="content-header">
                        <div className="header-titles">
                            <h2 className="page-title">Notes</h2>
                            <span className="notes-count">{filteredNotes.length} notes</span>
                        </div>
                        <div className="header-actions">
                            <Button onClick={handleNewNote} className="new-note-btn">
                                <Plus size={16} /> New Note
                            </Button>
                        </div>
                    </div>

                    <div className="notes-grid">
                        {sortedNotes.map(note => (
                            <NoteCard
                                key={note.id}
                                title={note.title}
                                preview={note.preview}
                                date={note.date}
                                pinned={note.pinned}
                                noteType={note.type}
                                fileType={note.fileType}
                                onPin={() => togglePinNote(note.id)}
                                onDelete={() => handleDeleteClick(note.id)}
                                onEdit={() => handleEditNote(note)}
                                onClick={() => handleEditNote(note)}
                            />
                        ))}
                    </div>
                </div>
            </main>

            {/* Note Editor Modal */}
            {isModalOpen && (
                <div
                    className="modal-overlay"
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000
                    }}>
                    <div className="modal-content" style={{
                        backgroundColor: 'var(--bg-card)',
                        padding: '24px',
                        borderRadius: '12px',
                        width: '500px',
                        maxWidth: '90%',
                        border: '1px solid var(--border-color)',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                        transform: `translate(${position.x}px, ${position.y}px)`,
                        position: 'relative'
                    }}>
                        <div
                            className="modal-header-handle"
                            onMouseDown={handleMouseDown}
                            style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', cursor: 'move', userSelect: 'none' }}
                        >
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                    {editingNoteId ? 'Edit Note' : 'Create New Note'}
                                </h3>
                                {isSaving && <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Saving...</span>}
                            </div>
                            <button className="modal-close-btn" onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                                <X size={20} />
                            </button>
                        </div>

                        {error && (
                            <div style={{
                                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                color: '#ef4444',
                                padding: '10px',
                                borderRadius: '8px',
                                marginBottom: '16px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontSize: '14px'
                            }}>
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}

                        {/* Write / Upload Toggle */}
                        {!editingNoteId && (
                            <div className="note-mode-toggle">
                                <button
                                    className={noteMode === 'write' ? 'active' : ''}
                                    onClick={() => { setNoteMode('write'); setError(''); }}
                                >
                                    ✏️ Write Note
                                </button>
                                <button
                                    className={noteMode === 'upload' ? 'active' : ''}
                                    onClick={() => { setNoteMode('upload'); setError(''); }}
                                >
                                    📎 Upload File
                                </button>
                            </div>
                        )}

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Title</label>
                            <input
                                type="text"
                                value={noteTitle}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setNoteTitle(val);
                                    setError('');
                                    handleFieldChange('title', val);
                                }}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    backgroundColor: 'var(--bg-input)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '8px',
                                    color: 'var(--text-primary)',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                                placeholder="Enter note title"
                            />
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Notebook</label>
                            <select
                                value={selectedNotebookId}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedNotebookId(val);
                                    handleFieldChange('notebookId', val);
                                }}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    backgroundColor: 'var(--bg-input)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '8px',
                                    color: 'var(--text-primary)',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                            >
                                <option value="">Select Notebook (Optional)</option>
                                {notebooks.map(nb => (
                                    <option key={nb.id} value={nb.id}>{nb.name || nb.title || 'Untitled Notebook'}</option>
                                ))}
                            </select>
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Tags (comma separated)</label>
                            <input
                                type="text"
                                value={tags}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setTags(val);
                                    handleFieldChange('tags', val);
                                }}
                                style={{
                                    width: '100%',
                                    padding: '10px 12px',
                                    backgroundColor: 'var(--bg-input)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '8px',
                                    color: 'var(--text-primary)',
                                    outline: 'none',
                                    boxSizing: 'border-box'
                                }}
                                placeholder="e.g. school, project, ideas"
                            />
                        </div>

                        {/* Content area: Write or Upload */}
                        {noteMode === 'write' ? (
                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Content</label>
                                <ReactQuill
                                    theme="snow"
                                    value={noteContent}
                                    onChange={(val) => {
                                        setNoteContent(val);
                                        handleFieldChange('content', val);
                                    }}
                                    style={{
                                        height: '250px',
                                        marginBottom: '50px',
                                        color: 'var(--text-primary)'
                                    }}
                                    placeholder="Write your note here..."
                                />
                            </div>
                        ) : (
                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Upload File (PDF, PPT, DOCX — max 25MB)</label>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".pdf,.ppt,.pptx,.doc,.docx"
                                    onChange={handleFileSelect}
                                    style={{ display: 'none' }}
                                />

                                <div
                                    className={`file-upload-area ${uploadedFile ? 'has-file' : ''}`}
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    {!uploadedFile ? (
                                        <>
                                            <Upload size={32} style={{ color: '#71717a', marginBottom: '12px' }} />
                                            <p style={{ color: '#a1a1aa', margin: '0 0 4px 0', fontSize: '14px' }}>Click to select a file</p>
                                            <p style={{ color: '#71717a', margin: 0, fontSize: '12px' }}>PDF, PPT, PPTX, DOC, DOCX</p>
                                        </>
                                    ) : (
                                        <div className="file-info" onClick={(e) => e.stopPropagation()}>
                                            <FileText size={20} style={{ color: '#22c55e', flexShrink: 0 }} />
                                            <span className="file-info-name">{uploadedFile.name}</span>
                                            <span className="file-info-size">{formatFileSize(uploadedFile.size)}</span>
                                            <button
                                                className="file-remove-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setUploadedFile(null);
                                                    if (fileInputRef.current) fileInputRef.current.value = '';
                                                }}
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <Button onClick={() => setIsModalOpen(false)} style={{ backgroundColor: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleSaveNote}
                                disabled={isSaving}
                                style={{
                                    backgroundColor: 'var(--text-primary)',
                                    color: 'var(--bg-app)',
                                    opacity: isSaving ? 0.6 : 1,
                                    cursor: isSaving ? 'not-allowed' : 'pointer'
                                }}
                            >
                                {isSaving ? 'Saving...' : (editingNoteId ? 'Update Note' : 'Save Note')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && (
                <div
                    className="modal-overlay"
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1100
                    }}>
                    <div style={{
                        backgroundColor: 'var(--bg-card)',
                        padding: '24px',
                        borderRadius: '12px',
                        width: '320px',
                        border: '1px solid var(--border-color)',
                        textAlign: 'center'
                    }}>
                        <h3 style={{ marginTop: 0, color: 'var(--text-primary)' }}>Delete Note?</h3>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Are you sure you want to delete this note? This action cannot be undone.</p>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
                            <Button onClick={() => setIsDeleteModalOpen(false)} style={{ backgroundColor: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                                Cancel
                            </Button>
                            <Button onClick={confirmDelete} style={{ backgroundColor: '#ef4444', color: 'white', border: 'none' }}>
                                Delete
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <UpgradeModal
                isOpen={isUpgradeModalOpen}
                onClose={() => setIsUpgradeModalOpen(false)}
            />
        </div>
    );
};

export default Dashboard;
