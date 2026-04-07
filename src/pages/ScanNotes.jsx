import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { createWorker } from 'tesseract.js';
import { jsPDF } from 'jspdf';
import { Upload, FileText, Download, Loader2, RefreshCw } from 'lucide-react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import './ScanNotes.css';

const ScanNotes = () => {
    const [file, setFile] = useState(null);
    const [scanning, setScanning] = useState(false);
    const [progress, setProgress] = useState(0);
    const [scannedText, setScannedText] = useState('');
    const [status, setStatus] = useState('idle'); // idle, scanning, complete, error

    const onDrop = useCallback((acceptedFiles) => {
        const selectedFile = acceptedFiles[0];
        if (selectedFile) {
            setFile(selectedFile);
            handleScan(selectedFile);
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/*': ['.jpeg', '.jpg', '.png', '.bmp', '.webp'],
            'application/pdf': ['.pdf']
        },
        multiple: false
    });

    const handleScan = async (uploadedFile) => {
        setScanning(true);
        setStatus('scanning');
        setProgress(0);
        setScannedText('');

        try {
            const worker = await createWorker('eng', 1, {
                logger: m => {
                    if (m.status === 'recognizing text') {
                        setProgress(Math.round(m.progress * 100));
                    }
                }
            });

            // For PDFs, we'd need more complex handling (converting PDF pages to images), 
            // but for MVP we focus on images which is Tesseract's strength.
            // If it's a PDF, we might need pdf.js to render it first, 
            // but let's assume image input for Tesseract for now as per "upload handwritten or printed notes".

            const { data: { text } } = await worker.recognize(uploadedFile);

            setScannedText(text);
            setStatus('complete');
            await worker.terminate();
        } catch (error) {
            console.error("Scanning failed:", error);
            setStatus('error');
        } finally {
            setScanning(false);
        }
    };

    const generatePDF = () => {
        const doc = new jsPDF();

        // Add title
        doc.setFontSize(18);
        doc.text("Scanned Note", 20, 20);

        // Add date
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generated on ${new Date().toLocaleDateString()}`, 20, 30);

        // Add content
        doc.setFontSize(12);
        doc.setTextColor(0);

        // Split text to fit page width
        const splitText = doc.splitTextToSize(scannedText, 170);
        doc.text(splitText, 20, 40);

        doc.save("scanned-note.pdf");
    };

    const resetScan = () => {
        setFile(null);
        setScannedText('');
        setStatus('idle');
        setProgress(0);
    };

    return (
        <div className="scan-notes-page">
            <Sidebar />
            <main className="main-content">
                <Topbar />
                <div className="scan-content-container">
                    <div className="scan-header">
                        <h2>Scan Notes</h2>
                        <p>Upload handwritten or printed notes to extract text</p>
                    </div>

                    <div className="dropzone-container">
                        {status === 'idle' && (
                            <div {...getRootProps()} className={`dropzone-area ${isDragActive ? 'active' : ''}`}>
                                <input {...getInputProps()} />
                                <Upload size={48} className="dropzone-icon" />
                                <h3 className="dropzone-text">Upload a file to scan</h3>
                                <p className="dropzone-subtext">Supports images (JPG, PNG)</p>
                                <button className="upload-btn">Choose File</button>
                            </div>
                        )}

                        {status === 'scanning' && (
                            <div className="scanning-overlay">
                                <div className="loader"></div>
                                <h3>Scanning...</h3>
                                <p>{progress}% complete</p>
                            </div>
                        )}

                        {status === 'complete' && (
                            <div className="result-area">
                                <div className="result-header">
                                    <h3>Extracted Text</h3>
                                </div>
                                <div className="text-preview">
                                    {scannedText}
                                </div>
                                <div className="result-actions">
                                    <button onClick={resetScan} className="upload-btn" style={{ background: 'var(--bg-input)' }}>
                                        <RefreshCw size={16} style={{ marginRight: '8px' }} /> Scan Another
                                    </button>
                                    <button onClick={generatePDF} className="upload-btn" style={{ background: 'var(--accent-color)' }}>
                                        <Download size={16} style={{ marginRight: '8px' }} /> Download PDF
                                    </button>
                                </div>
                            </div>
                        )}

                        {status === 'error' && (
                            <div className="dropzone-area">
                                <p style={{ color: '#ef4444', marginBottom: '1rem' }}>Something went wrong during scanning.</p>
                                <button onClick={resetScan} className="upload-btn">Try Again</button>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default ScanNotes;
