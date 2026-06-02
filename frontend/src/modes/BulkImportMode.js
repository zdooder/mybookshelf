import React, { useState } from 'react';
import axios from 'axios';

export default function BulkImportMode({ apiClient, onBooksAdded }) {
  const [scannedBooks, setScannedBooks] = useState([]);
  const [isbnInput, setIsbnInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const handleScanOrInput = async (isbn) => {
    if (!isbn.trim()) return;

    // Check if already scanned
    if (scannedBooks.some((b) => b.isbn === isbn.trim())) {
      setError('This book has already been scanned');
      setIsbnInput('');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      // Look up book metadata
      const response = await apiClient.post('/search/lookup', { isbn: isbn.trim() });
      const { book, alreadyInCollection } = response.data;

      setScannedBooks([
        ...scannedBooks,
        {
          isbn: isbn.trim(),
          title: book.title || 'Unknown',
          author: book.author || 'Unknown',
          coverUrl: book.cover_image_url,
          alreadyInCollection,
          status: 'pending',
        },
      ]);

      setIsbnInput('');
    } catch (err) {
      setError(`Failed to lookup book: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddToCollection = async (isbn) => {
    try {
      const book = scannedBooks.find((b) => b.isbn === isbn);
      await apiClient.post('/books', {
        isbn,
        title: book.title,
        author: book.author,
      });

      setScannedBooks(
        scannedBooks.map((b) =>
          b.isbn === isbn ? { ...b, status: 'added' } : b
        )
      );
    } catch (err) {
      setError(`Failed to add book: ${err.message}`);
    }
  };

  const handleFinalize = () => {
    const addedCount = scannedBooks.filter((b) => b.status === 'added').length;
    onBooksAdded?.(addedCount);
    setScannedBooks([]);
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>Bulk Import Mode</h2>
      <p>Scan multiple books quickly. Review and add them to your collection.</p>

      {error && (
        <div style={{ color: 'red', marginBottom: '10px', padding: '10px', backgroundColor: '#fee' }}>
          {error}
        </div>
      )}

      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Scan barcode or enter ISBN..."
          value={isbnInput}
          onChange={(e) => setIsbnInput(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              handleScanOrInput(isbnInput);
            }
          }}
          disabled={isProcessing}
          style={{
            width: '100%',
            padding: '10px',
            fontSize: '16px',
            marginBottom: '10px',
          }}
        />
        <button
          onClick={() => handleScanOrInput(isbnInput)}
          disabled={isProcessing || !isbnInput.trim()}
          style={{
            padding: '10px 20px',
            backgroundColor: isProcessing ? '#ccc' : '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          {isProcessing ? 'Looking up...' : 'Add Book'}
        </button>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3>Scanned Books ({scannedBooks.length})</h3>
        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {scannedBooks.length === 0 ? (
            <p style={{ color: '#999' }}>No books scanned yet</p>
          ) : (
            scannedBooks.map((book) => (
              <div
                key={book.isbn}
                style={{
                  padding: '10px',
                  marginBottom: '10px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  backgroundColor: book.status === 'added' ? '#f0fdf4' : '#fff',
                }}
              >
                <div style={{ display: 'flex', gap: '10px' }}>
                  {book.coverUrl && (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      style={{ width: '50px', height: '70px', objectFit: 'cover' }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 5px 0' }}>{book.title}</h4>
                    <p style={{ margin: '0 0 5px 0', fontSize: '14px' }}>{book.author}</p>
                    <p style={{ margin: '0 0 5px 0', fontSize: '12px', color: '#666' }}>
                      ISBN: {book.isbn}
                    </p>
                    {book.alreadyInCollection && (
                      <p style={{ margin: '0', fontSize: '12px', color: '#f59e0b' }}>
                        ⚠️ Already in collection
                      </p>
                    )}
                  </div>
                </div>
                {book.status === 'pending' && (
                  <button
                    onClick={() => handleAddToCollection(book.isbn)}
                    style={{
                      marginTop: '10px',
                      padding: '8px 16px',
                      backgroundColor: '#2563eb',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    Add to Collection
                  </button>
                )}
                {book.status === 'added' && (
                  <p style={{ marginTop: '10px', color: '#16a34a', fontWeight: 'bold' }}>
                    ✓ Added
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {scannedBooks.some((b) => b.status === 'added') && (
        <button
          onClick={handleFinalize}
          style={{
            padding: '10px 20px',
            backgroundColor: '#16a34a',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            width: '100%',
          }}
        >
          Finish Import ({scannedBooks.filter((b) => b.status === 'added').length} books)
        </button>
      )}
    </div>
  );
}
