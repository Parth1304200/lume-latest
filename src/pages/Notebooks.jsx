import React, { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import Button from '../components/ui/Button';
import { useNavigate } from 'react-router-dom';
import mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

import { Plus, Book, Trash2, X, AlertCircle, ArrowLeft, Pin, Edit2, Hash, Upload, FileText, Download, ZoomIn, ZoomOut, Maximize, Sparkles, Brain, Loader2 } from 'lucide-react';
import '../pages/Dashboard.css';
import { useNotes } from '../context/NotesContext';

// React Quill Integration
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import debounce from 'lodash.debounce';

const Notebooks = () => {
    const { notebooks, notes, addNotebook, deleteNotebook, addNote, deleteNote, togglePinNote, updateNote, getNotebookCount, uploadFile } = useNotes();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newNotebookTitle, setNewNotebookTitle] = useState('');
    const [selectedNotebookId, setSelectedNotebookId] = useState(null);
    const [selectedNoteId, setSelectedNoteId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState('');
    const [isAILoading, setIsAILoading] = useState(false);
    const navigate = useNavigate();

    // Delete Confirmation State
    const [isDeleteNotebookModalOpen, setIsDeleteNotebookModalOpen] = useState(false);
    const [notebookToDeleteId, setNotebookToDeleteId] = useState(null);
    const [isDeleteNoteModalOpen, setIsDeleteNoteModalOpen] = useState(false);
    const [noteToDeleteId, setNoteToDeleteId] = useState(null);

    // Edit/Create Note State
    const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
    const [editingNoteId, setEditingNoteId] = useState(null);
    const [noteTitle, setNoteTitle] = useState('');
    const [noteContent, setNoteContent] = useState('');
    const [tags, setTags] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [detailContent, setDetailContent] = useState('');

    // Edit mode toggle for detail view
    const [isEditingDetail, setIsEditingDetail] = useState(false);

    // Note creation mode: 'write' or 'upload'
    const [noteMode, setNoteMode] = useState('write');
    const [uploadedFile, setUploadedFile] = useState(null);
    const fileInputRef = useRef(null);

    // Zoom state for file viewer
    const [zoomLevel, setZoomLevel] = useState(100);

    // Custom Drag State for Modals
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    // Notebook selection for note modal
    const [noteNotebookId, setNoteNotebookId] = useState(null);

    const handleCreateNotebook = () => {
        if (!newNotebookTitle.trim()) {
            setError('Notebook name is required.');
            return;
        }

        const isDuplicate = notebooks.some(nb =>
            (nb.title || nb.name || '').toLowerCase() === newNotebookTitle.trim().toLowerCase()
        );

        if (isDuplicate) {
            setError('A notebook with this name already exists.');
            return;
        }

        addNotebook(newNotebookTitle.trim());
        setNewNotebookTitle('');
        setIsModalOpen(false);
    };

    const handleDeleteNotebookClick = (id) => {
        setNotebookToDeleteId(id);
        setIsDeleteNotebookModalOpen(true);
    };

    const confirmDeleteNotebook = () => {
        if (notebookToDeleteId) {
            deleteNotebook(notebookToDeleteId);
            if (selectedNotebookId === notebookToDeleteId) {
                setSelectedNotebookId(null);
                setSelectedNoteId(null);
            }
            setIsDeleteNotebookModalOpen(false);
            setNotebookToDeleteId(null);
        }
    };

    const handleDeleteNoteClick = (id) => {
        setNoteToDeleteId(id);
        setIsDeleteNoteModalOpen(true);
    };

    const confirmDeleteNote = () => {
        if (noteToDeleteId) {
            deleteNote(noteToDeleteId);
            if (selectedNoteId === noteToDeleteId) {
                setSelectedNoteId(null);
            }
            setIsDeleteNoteModalOpen(false);
            setNoteToDeleteId(null);
        }
    };

    const handleNewNote = () => {
        setEditingNoteId(null);
        setNoteTitle('');
        setNoteContent('');
        setTags('');
        setNoteMode('write');
        setUploadedFile(null);
        setNoteNotebookId(selectedNotebookId);
        setError('');
        setIsNoteModalOpen(true);
        setPosition({ x: 0, y: 0 });
    };

    const handleEditNote = (note) => {
        // If it's a file note, can't edit content — just toggle edit mode in detail
        if (note.type === 'file') {
            return; // File notes don't open in edit modal
        }
        setEditingNoteId(note.id);
        setNoteTitle(note.title);
        setNoteContent(note.content || note.preview);
        setTags(note.tags ? note.tags.join(', ') : '');
        setNoteMode('write');
        setUploadedFile(null);
        setNoteNotebookId(note.notebookId || selectedNotebookId);
        setError('');
        setIsNoteModalOpen(true);
        setPosition({ x: 0, y: 0 });
    };

    // Sync detail content when selecting a different note
    useEffect(() => {
        if (selectedNoteId) {
            const note = notes.find(n => n.id === selectedNoteId);
            if (note) {
                setDetailContent(note.content || note.preview || '');
            }
        } else {
            setDetailContent('');
        }
        // Reset edit mode and zoom when switching notes
        setIsEditingDetail(false);
        setZoomLevel(100);
    }, [selectedNoteId, notes]); // Use full notes array to catch content updates from Firestore

    // Autosave Logic for Detail View
    const debouncedSave = useCallback(
        debounce(async (id, data) => {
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

    const handleDetailContentChange = (content) => {
        if (!selectedNoteId) return;

        setDetailContent(content);

        const note = notes.find(n => n.id === selectedNoteId);
        if (!note) return;

        if (content === (note.content || note.preview || '')) {
            return;
        }

        debouncedSave(selectedNoteId, {
            ...note,
            content: content,
            preview: content.replace(/<[^>]*>/g, '').substring(0, 100) + '...'
        });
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
                    // Upload file to Firebase Storage
                    const { fileUrl, fileName, fileType } = await uploadFile(uploadedFile);

                    const noteData = {
                        title: noteTitle.trim(),
                        content: '',
                        preview: `📎 ${fileName}`,
                        notebookId: noteNotebookId || selectedNotebookId,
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
                // Write mode
                const noteData = {
                    title: noteTitle.trim(),
                    content: noteContent,
                    preview: noteContent.replace(/<[^>]*>/g, '').substring(0, 100) + '...',
                    notebookId: noteNotebookId || selectedNotebookId,
                    tags: tagsArray,
                    type: 'text'
                };

                if (editingNoteId) {
                    await updateNote(editingNoteId, noteData);
                } else {
                    await addNote(noteData);
                }
            }

            // Close modal after successful save
            setIsNoteModalOpen(false);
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

    const extractText = async (note) => {
        if (note.type === 'text') return note.content.replace(/<[^>]*>/g, '');

        try {
            const response = await fetch(note.fileUrl);
            const blob = await response.blob();
            const arrayBuffer = await blob.arrayBuffer();

            if (note.fileType?.includes('pdf')) {
                const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
                const pdf = await loadingTask.promise;
                let fullText = '';
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    fullText += textContent.items.map(item => item.str).join(' ') + '\n';
                }
                return fullText;
            } else if (note.fileType?.includes('word') || note.fileType?.includes('document')) {
                const result = await mammoth.extractRawText({ arrayBuffer });
                return result.value;
            }
            return '';
        } catch (err) {
            console.error('Text extraction failed:', err);
            return '';
        }
    };

    const handleAISummary = async () => {
        if (!selectedNote) return;
        setIsAILoading(true);
        try {
            const text = await extractText(selectedNote);
            const response = await fetch('http://127.0.0.1:8000/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: `Summarize this text concisely with key bullet points: ${text.substring(0, 5000)}` })
            });
            const data = await response.json();
            
            const confirmAction = window.confirm("Summary complete! Do you want to save this summary as a NEW note? (Click 'Cancel' to copy to clipboard instead)");
            if (confirmAction) {
                await addNote({
                    title: `Summary: ${selectedNote.title}`,
                    content: `<p><strong>AI Summary:</strong></p>\n<p>${data.reply}</p>`,
                    preview: data.reply.substring(0, 100),
                    notebookId: selectedNote.notebookId,
                    tags: [...(selectedNote.tags || []), 'summary'],
                    type: 'text'
                });
                alert("Summary saved as a copy!");
            } else {
                navigator.clipboard.writeText(data.reply);
                alert("Summary copied to clipboard!");
            }
        } catch (err) {
            console.error('AI Summary failed:', err);
            alert('Failed to generate summary. Ensure the backend is running.');
        } finally {
            setIsAILoading(false);
        }
    };

    const handleGenerateMockTest = async () => {
        if (!selectedNote) return;
        
        if (window.confirm("Are you sure you want to generate a mock test based on this note?")) {
            if (window.confirm("This will cost AI credits and take a few moments. Proceed to generation?")) {
                setIsAILoading(true);
                try {
                    const text = await extractText(selectedNote);
                    navigate('/mock-test-generator', { 
                        state: { 
                            predefinedTopic: selectedNote.title, 
                            predefinedText: text,
                            autoStart: true 
                        } 
                    });
                } catch (err) {
                    console.error('Text extraction failed:', err);
                    alert("Failed to extract note text.");
                } finally {
                    setIsAILoading(false);
                }
            }
        }
    };

    // Filter notes for the selected notebook with stable sorting
    const notebookNotes = selectedNotebookId
        ? notes
            .filter(note => note.notebookId === selectedNotebookId)
            .filter(note => {
                const title = (note.title || '').toLowerCase();
                const preview = (note.preview || '').toLowerCase();
                const query = (searchQuery || '').toLowerCase();
                return title.includes(query) || preview.includes(query);
            })
            .sort((a, b) => {
                if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
                const timeA = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0;
                const timeB = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0;
                if (timeB !== timeA) return timeB - timeA;
                return (b.id || '').localeCompare(a.id || '');
            })
        : [];

    const selectedNote = selectedNoteId ? notes.find(n => n.id === selectedNoteId) : null;
    const selectedNotebook = selectedNotebookId ? notebooks.find(nb => nb.id === selectedNotebookId) : null;

    // Helper to detect if note is a file type
    const isFileNote = selectedNote && selectedNote.type === 'file';

    // Helper to get file extension icon name
    const getFileTypeLabel = (fileType) => {
        if (!fileType) return 'File';
        if (fileType.includes('pdf')) return 'PDF';
        if (fileType.includes('presentation') || fileType.includes('powerpoint')) return 'PPT';
        if (fileType.includes('word') || fileType.includes('document')) return 'DOCX';
        return 'File';
    };

    // Render file preview in detail view with zoom and scroll
    const renderFilePreview = (note) => {
        if (!note.fileUrl) {
            return (
                <div className="file-download-fallback">
                    <FileText size={48} style={{ color: '#71717a' }} />
                    <p style={{ color: '#a1a1aa' }}>File not available</p>
                </div>
            );
        }

        const isPdf = note.fileType && note.fileType.includes('pdf');
        const viewerUrl = isPdf
            ? note.fileUrl
            : `https://docs.google.com/gview?url=${encodeURIComponent(note.fileUrl)}&embedded=true`;

        return (
            <div className="file-viewer-wrapper">
                {/* Toolbar */}
                <div className="file-viewer-toolbar">
                    <div className="file-viewer-toolbar-left">
                        <span className="file-type-badge">
                            <FileText size={14} />
                            {getFileTypeLabel(note.fileType)}
                        </span>
                        <span className="file-name-label">{note.fileName || 'Document'}</span>
                    </div>
                    <div className="file-viewer-toolbar-right">
                        <button
                            className="file-viewer-tool-btn"
                            onClick={() => setZoomLevel(prev => Math.max(25, prev - 25))}
                            title="Zoom Out"
                            disabled={zoomLevel <= 25}
                        >
                            <ZoomOut size={16} />
                        </button>
                        <span className="file-viewer-zoom-label">{zoomLevel}%</span>
                        <button
                            className="file-viewer-tool-btn"
                            onClick={() => setZoomLevel(prev => Math.min(200, prev + 25))}
                            title="Zoom In"
                            disabled={zoomLevel >= 200}
                        >
                            <ZoomIn size={16} />
                        </button>
                        <button
                            className="file-viewer-tool-btn"
                            onClick={() => setZoomLevel(100)}
                            title="Reset Zoom"
                        >
                            <Maximize size={16} />
                        </button>
                        <div className="file-viewer-toolbar-divider" />
                        <a
                            href={note.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="file-viewer-tool-btn"
                            title={`Download ${getFileTypeLabel(note.fileType)}`}
                        >
                            <Download size={16} />
                        </a>
                    </div>
                </div>
                {/* Scrollable + Zoomable document area */}
                <div className="file-viewer-scroll-area">
                    <div
                        className="file-viewer-zoom-wrapper"
                        style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
                    >
                        <iframe
                            src={viewerUrl}
                            title={note.fileName || 'Document Preview'}
                            className="file-viewer-iframe"
                        />
                    </div>
                </div>
            </div>
        );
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

    return (
        <div className="dashboard-layout" onMouseMove={isDragging ? handleMouseMove : undefined} onMouseUp={isDragging ? handleMouseUp : undefined}>
            <Sidebar />
            <main className="main-content">
                <Topbar onSearch={setSearchQuery} />

                <div className="content-container">
                    {!selectedNotebookId ? (
                        /* VIEW 1: All Notebooks */
                        <>
                            <div className="content-header">
                                <div className="header-titles">
                                    <h2 className="page-title">Notebooks</h2>
                                    <span className="notes-count">Organize your notes into collections</span>
                                </div>
                                <div className="header-actions">
                                    <Button className="new-note-btn" onClick={() => {
                                        setIsModalOpen(true);
                                        setError('');
                                        setPosition({ x: 0, y: 0 });
                                    }}>
                                        <Plus size={16} /> New Notebook
                                    </Button>
                                </div>
                            </div>

                            <div className="notebooks-list-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                                {notebooks
                                    .filter(nb => {
                                        const query = (searchQuery || '').toLowerCase();
                                        const title = (nb.title || nb.name || '').toLowerCase();
                                        return title.includes(query);
                                    })
                                    .map(notebook => (
                                    <div
                                        key={notebook.id}
                                        onClick={() => setSelectedNotebookId(notebook.id)}
                                        style={{
                                            backgroundColor: 'var(--bg-card)',
                                            border: '1px solid var(--border-color)',
                                            borderRadius: '12px',
                                            padding: '24px',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s ease',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '12px'
                                        }}
                                        className="notebook-card-hover"
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <Book size={32} style={{ color: '#fff', opacity: 0.8 }} />
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteNotebookClick(notebook.id);
                                                }}
                                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#71717a' }}
                                                className="delete-notebook-btn"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                        <div>
                                            <h3 style={{ margin: '0 0 4px 0', fontSize: '18px', color: 'var(--text-primary)' }}>{notebook.title || notebook.name}</h3>
                                            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{getNotebookCount(notebook.id)} notes</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        /* VIEW 2: Inside Notebook (Notes List + Detail) */
                        <div className="notebook-detail-view">
                            <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <button
                                    onClick={() => {
                                        setSelectedNotebookId(null);
                                        setSelectedNoteId(null);
                                    }}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        color: '#a1a1aa',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        fontSize: '14px'
                                    }}
                                >
                                    <ArrowLeft size={14} /> Back to Notebooks
                                </button>
                                <span style={{ color: '#a1a1aa' }}>/</span>
                                <span style={{ color: '#fff', fontWeight: '500' }}>{selectedNotebook?.title || selectedNotebook?.name}</span>
                            </div>

                            <div className="notebook-detail-content">
                                {/* Left Column: Notes List */}
                                <div className="notes-list-column">

                                    <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 16px 0', color: '#fff' }}>{selectedNotebook?.title || selectedNotebook?.name}</h2>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', marginTop: '-12px' }}>
                                        <span style={{ fontSize: '14px', color: '#a1a1aa' }}>{notebookNotes.length} Notes</span>
                                        <Button className="new-note-btn" onClick={handleNewNote} style={{ padding: '6px 12px', fontSize: '13px' }}>
                                            <Plus size={14} style={{ marginRight: '6px' }} /> New Note
                                        </Button>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {notebookNotes.length === 0 ? (
                                            <div style={{ padding: '20px', textAlign: 'center', color: '#71717a', border: '1px dashed #27272a', borderRadius: '8px' }}>
                                                Empty Notebook
                                            </div>
                                        ) : (
                                            notebookNotes.map(note => (
                                                <div
                                                    key={note.id}
                                                    onClick={() => setSelectedNoteId(note.id)}
                                                    style={{
                                                        backgroundColor: selectedNoteId === note.id ? '#27272a' : '#18181b',
                                                        border: selectedNoteId === note.id ? '1px solid #71717a' : '1px solid #27272a',
                                                        borderRadius: '8px',
                                                        padding: '16px',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.2s ease',
                                                        position: 'relative'
                                                    }}
                                                >
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                                        {note.type === 'file' ? (
                                                            <FileText size={16} style={{ color: '#a1a1aa' }} />
                                                        ) : (
                                                            <Book size={16} style={{ color: '#a1a1aa' }} />
                                                        )}
                                                        <h4 style={{ margin: 0, fontSize: '15px', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>{note.title}</h4>
                                                        {note.pinned && <Pin size={12} style={{ color: '#fff', transform: 'rotate(45deg)' }} />}
                                                    </div>
                                                    <p style={{ margin: 0, fontSize: '13px', color: '#a1a1aa', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: '1.4' }}>
                                                        {note.type === 'file' ? `📎 ${note.fileName || 'Uploaded file'}` : note.preview}
                                                    </p>
                                                    <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#71717a' }}>
                                                        <span>{note.date}</span>
                                                        {note.type === 'file' && (
                                                            <span style={{ background: '#27272a', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', color: '#a1a1aa' }}>
                                                                {getFileTypeLabel(note.fileType)}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>

                                {/* Right Column: Note Detail */}
                                <div className="note-viewer-container">
                                    {selectedNote ? (
                                        <>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', borderBottom: '1px solid #27272a', paddingBottom: '20px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                    <button
                                                        onClick={() => togglePinNote(selectedNote.id)}
                                                        style={{ background: 'none', border: 'none', color: selectedNote.pinned ? '#fff' : '#71717a', cursor: 'pointer' }}
                                                        title={selectedNote.pinned ? "Unpin Note" : "Pin Note"}
                                                    >
                                                        <Pin size={20} className={selectedNote.pinned ? "fill-white" : ""} />
                                                    </button>
                                                    <h1 style={{ margin: 0, fontSize: '28px', color: '#fff' }}>{selectedNote.title}</h1>
                                                </div>

                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                    {!isFileNote && (
                                                        <button
                                                            onClick={() => setIsEditingDetail(!isEditingDetail)}
                                                            style={{
                                                                background: isEditingDetail ? '#3b82f6' : '#27272a',
                                                                border: 'none',
                                                                borderRadius: '6px',
                                                                padding: '8px',
                                                                color: isEditingDetail ? '#fff' : '#a1a1aa',
                                                                cursor: 'pointer',
                                                                transition: 'all 0.2s'
                                                            }}
                                                            title={isEditingDetail ? "Stop Editing" : "Edit Note"}
                                                        >
                                                            <Edit2 size={18} />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleDeleteNoteClick(selectedNote.id)}
                                                        style={{ background: '#27272a', border: 'none', borderRadius: '6px', padding: '8px', color: '#ef4444', cursor: 'pointer', transition: 'colors 0.2s' }}
                                                        title="Delete Note"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </div>

                                            <div style={{ flex: 1, color: '#d4d4d8', fontSize: '16px', lineHeight: '1.6', display: 'flex', flexDirection: 'column' }}>
                                                {isFileNote ? (
                                                    /* File note: render file preview */
                                                    renderFilePreview(selectedNote)
                                                ) : isEditingDetail ? (
                                                    /* Text note in edit mode: show Quill */
                                                    <>
                                                        {isSaving && <div style={{ fontSize: '12px', color: '#a1a1aa', marginBottom: '8px' }}>Saving...</div>}
                                                        <ReactQuill
                                                            theme="snow"
                                                            value={detailContent}
                                                            onChange={handleDetailContentChange}
                                                            style={{ height: 'calc(100% - 40px)', color: 'var(--text-primary)' }}
                                                        />
                                                    </>
                                                ) : (
                                                    /* Text note in read-only mode: render HTML */
                                                    <div
                                                        className="note-readonly-content"
                                                        dangerouslySetInnerHTML={{ __html: detailContent || '<p style="color: #71717a;">No content yet. Click the pencil icon to start editing.</p>' }}
                                                    />
                                                )}
                                            </div>

                                            <div style={{ marginTop: 'auto', paddingTop: '32px', borderTop: '1px solid #27272a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div style={{ color: '#71717a', fontSize: '13px' }}>
                                                    <p>Created {selectedNote.date} - {selectedNote.readTime || '3 min read'}</p>
                                                </div>
                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                    <Button 
                                                        onClick={handleAISummary} 
                                                        disabled={isAILoading}
                                                        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px', background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', color: 'white', border: 'none' }}
                                                    >
                                                        {isAILoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                                                        {isAILoading ? 'Processing...' : 'AI Summary'}
                                                    </Button>
                                                    <Button 
                                                        onClick={handleGenerateMockTest} 
                                                        disabled={isAILoading}
                                                        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px', background: '#27272a', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                                                    >
                                                        <Brain size={14} /> Generate Mock Test
                                                    </Button>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#71717a' }}>
                                            <Book size={64} style={{ marginBottom: '24px', opacity: 0.2 }} />
                                            <p style={{ fontSize: '18px' }}>Select a note to view its details</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* Create Notebook Modal */}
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
                        width: '400px',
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
                            <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '600', color: 'var(--text-primary)' }}>Create Notebook</h3>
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

                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Notebook Name</label>
                            <input
                                type="text"
                                value={newNotebookTitle}
                                onChange={(e) => {
                                    setNewNotebookTitle(e.target.value);
                                    setError('');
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
                                placeholder="e.g. Computer Science"
                                onKeyDown={(e) => e.key === 'Enter' && handleCreateNotebook()}
                            />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <Button onClick={() => setIsModalOpen(false)} style={{ backgroundColor: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                                Cancel
                            </Button>
                            <Button onClick={handleCreateNotebook} style={{ backgroundColor: 'var(--text-primary)', color: 'var(--bg-app)' }}>
                                Create
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Create/Edit Note Modal */}
            {isNoteModalOpen && (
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
                        position: 'relative',
                        maxHeight: '90vh',
                        overflowY: 'auto'
                    }}>
                        <div
                            className="modal-header-handle"
                            onMouseDown={handleMouseDown}
                            style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', cursor: 'move', userSelect: 'none' }}
                        >
                            <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '600', color: 'var(--text-primary)' }}>
                                {editingNoteId ? 'Edit Note' : 'Create New Note'}
                            </h3>
                            <button className="modal-close-btn" onClick={() => setIsNoteModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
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

                        {/* Title */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Title</label>
                            <input
                                type="text"
                                value={noteTitle}
                                onChange={(e) => {
                                    setNoteTitle(e.target.value);
                                    setError('');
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

                        {/* Tags */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Tags (comma separated)</label>
                            <input
                                type="text"
                                value={tags}
                                onChange={(e) => setTags(e.target.value)}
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
                                placeholder="e.g. math, notes, review"
                            />
                        </div>

                        {/* Notebook Selection */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Notebook</label>
                            <select
                                value={noteNotebookId || ''}
                                onChange={(e) => setNoteNotebookId(e.target.value || null)}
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
                                <option value="">No Notebook</option>
                                {notebooks.map(nb => (
                                    <option key={nb.id} value={nb.id}>{nb.title || nb.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Content area: Write or Upload */}
                        {noteMode === 'write' ? (
                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>Content</label>
                                <ReactQuill
                                    theme="snow"
                                    value={noteContent}
                                    onChange={setNoteContent}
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
                            <Button onClick={() => setIsNoteModalOpen(false)} style={{ backgroundColor: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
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

            {/* Top-level Delete Notebook Confirmation Modal */}
            {isDeleteNotebookModalOpen && (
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
                        <h3 style={{ marginTop: 0, color: 'var(--text-primary)' }}>Delete Notebook?</h3>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Are you sure you want to delete this notebook? All notes inside it will be permanently deleted.</p>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
                            <Button onClick={() => setIsDeleteNotebookModalOpen(false)} style={{ backgroundColor: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                                Cancel
                            </Button>
                            <Button onClick={confirmDeleteNotebook} style={{ backgroundColor: '#ef4444', color: 'white', border: 'none' }}>
                                Delete
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Top-level Delete Note Confirmation Modal */}
            {isDeleteNoteModalOpen && (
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
                            <Button onClick={() => setIsDeleteNoteModalOpen(false)} style={{ backgroundColor: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                                Cancel
                            </Button>
                            <Button onClick={confirmDeleteNote} style={{ backgroundColor: '#ef4444', color: 'white', border: 'none' }}>
                                Delete
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Notebooks;
