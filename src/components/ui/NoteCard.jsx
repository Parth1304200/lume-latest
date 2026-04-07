import React from 'react';
import { Pin, Trash2, Edit2, FileText } from 'lucide-react';
import './NoteCard.css';

const NoteCard = ({ title, preview, date, pinned, onClick, onDelete, onPin, onEdit, noteType, fileType }) => {
    const handleAction = (e, callback) => {
        e.stopPropagation();
        callback && callback();
    };

    const getFileTypeLabel = (ft) => {
        if (!ft) return 'FILE';
        if (ft.includes('pdf')) return 'PDF';
        if (ft.includes('presentation') || ft.includes('powerpoint')) return 'PPT';
        if (ft.includes('word') || ft.includes('document')) return 'DOCX';
        return 'FILE';
    };

    return (
        <div className="note-card" onClick={onClick}>
            <div className="note-header">
                <h3 className="note-title">{title}</h3>
                <div className="note-actions">
                    <button
                        className={`action-btn pin-btn ${pinned ? 'active' : ''}`}
                        onClick={(e) => handleAction(e, onPin)}
                        title={pinned ? "Unpin note" : "Pin note"}
                    >
                        <Pin size={16} className={pinned ? "fill-current" : ""} />
                    </button>
                </div>
            </div>
            <p className="note-preview">{preview}</p>
            <div className="note-footer">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="note-date">{date}</span>
                    {noteType === 'file' && (
                        <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 8px',
                            background: '#27272a',
                            borderRadius: '4px',
                            fontSize: '10px',
                            fontWeight: 600,
                            color: '#a1a1aa',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                        }}>
                            <FileText size={10} />
                            {getFileTypeLabel(fileType)}
                        </span>
                    )}
                </div>
                <div className="card-hover-actions">
                    <button
                        className="action-btn edit-btn"
                        onClick={(e) => handleAction(e, onEdit)}
                        title="Edit note"
                    >
                        <Edit2 size={14} />
                    </button>
                    <button
                        className="action-btn delete-btn"
                        onClick={(e) => handleAction(e, onDelete)}
                        title="Delete note"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default NoteCard;
