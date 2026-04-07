import React, { useState, useRef } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { Upload, File, FileType, Play, Download, Trash2, Clock, CheckCircle, Loader2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { saveAs } from 'file-saver';
import './FileConverter.css';

const FileConverter = () => {
    const [dragActive, setDragActive] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [targetFormat, setTargetFormat] = useState('pdf');
    const [isConverting, setIsConverting] = useState(false);
    const [history, setHistory] = useState([]);
    const fileInputRef = useRef(null);

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFiles(e.dataTransfer.files);
        }
    };

    const handleChange = (e) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFiles(e.target.files);
        }
    };

    const handleFiles = (files) => {
        const newFiles = Array.from(files).map(file => ({
            file,
            id: Math.random().toString(36).substr(2, 9),
            name: file.name,
            size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
            type: file.name.split('.').pop().toLowerCase()
        }));
        setSelectedFiles(prev => [...prev, ...newFiles]);
    };

    const removeFile = (id) => {
        setSelectedFiles(prev => prev.filter(f => f.id !== id));
    };

    const readFileAsDataURL = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };

    const readFileAsText = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsText(file);
        });
    };

    const performConversion = async (fileObj, targetFmt) => {
        const { file } = fileObj;

        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('targetFormat', targetFmt);

            // Connect to local backend
            const response = await fetch('http://localhost:5000/convert', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || 'Local conversion failed');
            }

            const blob = await response.blob();
            return blob;

        } catch (error) {
            console.error("Conversion failed:", error);
            const errorMsg = `Conversion failed: ${error.message}. \n\nCheck if local server (port 5000) is running and LibreOffice is installed.`;
            return new Blob([errorMsg], { type: 'text/plain' });
        }
    };

    const handleConvert = async () => {
        if (selectedFiles.length === 0) return;

        setIsConverting(true);

        const newHistoryItems = [];

        await Promise.all(selectedFiles.map(async (fileObj) => {
            const resultBlob = await performConversion(fileObj, targetFormat);

            newHistoryItems.push({
                id: Math.random(),
                name: fileObj.name,
                size: fileObj.size,
                type: fileObj.type,
                target: targetFormat,
                date: 'Just now',
                status: 'Completed',
                resultBlob: resultBlob
            });
        }));

        setHistory(prev => [...newHistoryItems, ...prev]);
        setSelectedFiles([]);
        setIsConverting(false);
    };

    const handleDownload = (item) => {
        if (item.resultBlob) {
            const nameWithoutExt = item.name.substring(0, item.name.lastIndexOf('.'));
            saveAs(item.resultBlob, `${nameWithoutExt}_converted.${item.target}`);
        } else if (item.mock) {
            // Legacy mock item handling
            const content = `Mock content for ${item.name}`;
            const blob = new Blob([content], { type: 'text/plain' });
            saveAs(blob, `mock_${item.name}.txt`);
        }
    };

    const formats = ['pdf', 'docx', 'jpg', 'png', 'txt']; // Expanded target formats

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />
                <div className="file-converter-container">
                    <div className="converter-header">
                        <h1 className="converter-title">File Converter</h1>
                        <p className="converter-subtitle">Convert your files instantly</p>
                    </div>

                    <div
                        className={`upload-zone ${dragActive ? 'drag-active' : ''}`}
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current.click()}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            onChange={handleChange}
                            style={{ display: 'none' }}
                        />
                        <Upload size={48} className="upload-icon" />
                        <p className="upload-text">Drag & Drop files here or click to upload</p>
                        <p className="upload-subtext">Supports PNG, JPG, TXT - PDF/DOCX</p>
                    </div>

                    {selectedFiles.length > 0 && (
                        <div className="conversion-controls">
                            <div className="selected-files-list">
                                {selectedFiles.map(file => (
                                    <div key={file.id} className="file-item">
                                        <div className="file-info">
                                            <File size={20} className="text-secondary" />
                                            <div>
                                                <div className="file-name">{file.name}</div>
                                                <div className="file-size">{file.size}</div>
                                            </div>
                                        </div>
                                        <button onClick={() => removeFile(file.id)} className="action-btn">
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="conversion-actions">
                                <div className="format-selector">
                                    <span>Convert to:</span>
                                    {formats.map(fmt => (
                                        <button
                                            key={fmt}
                                            className={`format-btn ${targetFormat === fmt ? 'active' : ''}`}
                                            onClick={() => setTargetFormat(fmt)}
                                        >
                                            {fmt.toUpperCase()}
                                        </button>
                                    ))}
                                </div>
                                <button
                                    className="convert-btn"
                                    onClick={handleConvert}
                                    disabled={isConverting}
                                >
                                    {isConverting ? (
                                        <>
                                            <Loader2 size={20} className="animate-spin" />
                                            Converting...
                                        </>
                                    ) : (
                                        <>
                                            <Play size={20} />
                                            Convert Now
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="history-section">
                        <div className="flex items-center gap-2 mb-4">
                            <Clock size={20} className="text-secondary" />
                            <h2 className="history-title" style={{ marginBottom: 0 }}>Recent Conversions</h2>
                        </div>
                        <div className="history-table-wrapper">
                            {history.length > 0 ? (
                                <table className="history-table">
                                    <thead>
                                        <tr>
                                            <th>File Name</th>
                                            <th>Size</th>
                                            <th>Format</th>
                                            <th>Date</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {history.map(item => (
                                            <tr key={item.id}>
                                                <td className="file-name-cell">
                                                    <div className="flex items-center gap-2">
                                                        <FileType size={16} className="text-secondary" />
                                                        {item.name}
                                                    </div>
                                                </td>
                                                <td>{item.size}</td>
                                                <td>
                                                    <span className="text-secondary">{item.type.toUpperCase()}</span>
                                                    <span className="mx-2">→</span>
                                                    <span className="font-medium">{item.target.toUpperCase()}</span>
                                                </td>
                                                <td>{item.date}</td>
                                                <td>
                                                    <span className={`status-badge ${item.status === 'Completed' ? 'status-completed' : 'status-processing'}`}>
                                                        {item.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button
                                                        className="action-btn"
                                                        title="Download"
                                                        onClick={() => handleDownload(item)}
                                                    >
                                                        <Download size={18} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className="empty-history">
                                    <Clock size={32} style={{ opacity: 0.3, marginBottom: '12px' }} />
                                    <p>No recent conversions yet.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default FileConverter;
