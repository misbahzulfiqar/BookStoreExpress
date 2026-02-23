import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Worker, Viewer } from '@react-pdf-viewer/core';
import { defaultLayoutPlugin } from '@react-pdf-viewer/default-layout';
import bookService from './bookService';
import { API_BASE } from '../../services/bookApi';

// Import styles
import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';

function PDFReaderPage() {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const blobUrlRef = useRef(null);

  const [book, setBook] = useState(null);
  const [pdfUrl, setPdfUrl] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [pdfLoadedSuccess, setPdfLoadedSuccess] = useState(false);

  const defaultLayoutPluginInstance = defaultLayoutPlugin();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setIsLoading(true);
        setError('');
        const bookData = await bookService.getBookById(bookId);
        if (!bookData) throw new Error('Book not found');
        setBook(bookData);

        const res = await fetch(`${API_BASE}/api/v1/books/${bookId}/pdf`, { credentials: 'include' });
        if (res.ok) {
          const blob = await res.blob();
          if (cancelled) return;
          if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = URL.createObjectURL(blob);
          setPdfUrl(blobUrlRef.current);
          setIsLoading(false);
          return;
        }
        if (res.status === 404) {
          const directUrl = bookData.pdfFileId || bookData.pdfUrl || bookData.pdfFile;
          const urlStr = directUrl && typeof directUrl === 'string' ? directUrl : '';
          const pathUrl = urlStr.startsWith('/') ? `${API_BASE.replace(/\/$/, '')}${urlStr}` : '';
          if (pathUrl) {
            const pathRes = await fetch(pathUrl, { credentials: 'include' });
            if (pathRes.ok) {
              const blob = await pathRes.blob();
              if (cancelled) return;
              if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
              blobUrlRef.current = URL.createObjectURL(blob);
              setPdfUrl(blobUrlRef.current);
              setIsLoading(false);
              return;
            }
          }
        }
        throw new Error(res.status === 404 ? 'This book has no PDF file' : 'Could not load PDF');
      } catch (err) {
        if (!cancelled) {
          setError(typeof err.message === 'string' ? err.message : 'Failed to load PDF');
          setIsLoading(false);
        }
      }
    };
    if (bookId) load();
    return () => {
      cancelled = true;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [bookId]);
  
  // OPEN PDF IN NEW TAB
  const openInNewTab = () => {
    if (pdfUrl) {
      window.open(pdfUrl, '_blank');
    }
  };
  
  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Loading PDF...</h3>
          <p className="text-gray-500">Book: {book?.title || 'Loading...'}</p>
          <p className="text-sm text-gray-400 mt-2">Checking PDF availability...</p>
        </div>
      </div>
    );
  }
  
  // Error state: friendly message when no PDF, otherwise generic error
  const isNoPdf = error === 'This book has no PDF file';
  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="text-center max-w-md p-8 bg-white rounded-xl shadow-lg">
          <div className="text-5xl mb-4">{isNoPdf ? '📖' : '❌'}</div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">
            {isNoPdf ? 'No PDF available' : 'PDF Loading Failed'}
          </h3>
          <p className={isNoPdf ? 'text-gray-600 mb-4' : 'text-red-600 mb-4'}>
            {isNoPdf ? "This book doesn't have a PDF file yet. Add a PDF from your library to read it here." : String(error)}
          </p>
          
          {!isNoPdf && (
            <div className="mb-4 p-3 bg-gray-100 rounded text-left">
              <p className="text-sm">
                <strong>Book:</strong> {String(book?.title || 'Unknown')}<br/>
                <strong>PDF File ID:</strong> {String(book?.pdfFileId || 'None')}<br/>
                <strong>Issue:</strong> PDF file permissions or missing file
              </p>
            </div>
          )}
          
          <div className="mt-6 space-y-3">
            <button
              onClick={() => navigate(-1)}
              className="w-full px-6 py-3 bg-[#8b5a2b] hover:bg-[#a67c52] text-white font-semibold rounded-lg"
            >
              ← Go Back
            </button>
            
            {!isNoPdf && book?.pdfFileId && (
              <button
                onClick={openInNewTab}
                className="w-full px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg"
              >
                Try Direct Access
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div>
      {/* Header */}
      <div className="bg-white shadow-lg px-6 py-4 sticky top-0 z-10 pdfs-div">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="px-4 py-2 bg-[#8b5a2b] hover:bg-blue-600 text-white rounded-lg h-13 w-30"
            >
              ← Back
            </button>
            <div>
              <h1 className="text-xl font-bold text-gray-800">{book?.title}</h1>
              <p className="text-gray-600 text-sm">by {book?.author}</p>
              {pdfLoadedSuccess && (
                <p className="text-green-600 text-sm font-medium mt-1">PDF loaded successfully</p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={openInNewTab}
              className="px-4 py-2 bg-[#8b5a2b] hover:bg-green-600 text-white rounded-lg h-13 w-40"
            >
              Open in New Tab
            </button>
          </div>
        </div>
      </div>
      
      {/* PDF Viewer */}
      <div className="h-screen">
        <div className="h-full">
          <Worker workerUrl={`https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js`}>
            <div style={{ height: 'calc(100vh - 100px)' }}>
              <Viewer
                fileUrl={pdfUrl}
                plugins={[defaultLayoutPluginInstance]}
                onDocumentLoad={() => setPdfLoadedSuccess(true)}
                onDocumentLoadError={(e) => {
                  console.error('❌ PDF viewer error:', e);
                  setError('PDF viewer cannot load this file. Try opening in new tab.');
                }}
              />
            </div>
          </Worker>
        </div>
      </div>
    </div>
  ); 
}

export default PDFReaderPage;