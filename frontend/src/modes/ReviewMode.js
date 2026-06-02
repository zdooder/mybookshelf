import React, { useState, useEffect } from 'react';

export default function ReviewMode({ apiClient, onReviewComplete }) {
  const [books, setBooks] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [edited, setEdited] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    loadBooks();
  }, []);

  const loadBooks = async () => {
    try {
      const response = await apiClient.get('/books?limit=100&offset=0');
      setBooks(response.data.books);
      setLoading(false);
    } catch (err) {
      setError('Failed to load books');
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Loading books...</div>;
  }

  if (books.length === 0) {
    return (
      <div style={{ padding: '20px' }}>
        <h2>Review New Additions</h2>
        <p>No books in your collection yet. Scan some books first!</p>
      </div>
    );
  }

  const currentBook = books[currentIndex];
  const currentEdits = edited[currentIndex] || {};

  const handleFieldChange = (field, value) => {
    setEdited({
      ...edited,
      [currentIndex]: { ...currentEdits, [field]: value },
    });
  };

  const handleSave = async () => {
    try {
      const updates = {
        ...currentBook,
        ...currentEdits,
      };

      await apiClient.put(`/books/${currentBook.user_book_id}`, {
        title: updates.title,
        author: updates.author,
        notes: updates.notes,
        condition: updates.condition,
      });

      // Update local state
      const updatedBooks = [...books];
      updatedBooks[currentIndex] = { ...currentBook, ...currentEdits };
      setBooks(updatedBooks);
      setEdited({ ...edited, [currentIndex]: {} });

      // Move to next
      if (currentIndex < books.length - 1) {
        setCurrentIndex(currentIndex + 1);
      }
    } catch (err) {
      setError(`Failed to save: ${err.message}`);
    }
  };

  const handleNext = () => {
    if (currentIndex < books.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>Review New Additions</h2>
      <p>
        Book {currentIndex + 1} of {books.length}
      </p>

      {error && (
        <div style={{ color: 'red', marginBottom: '10px', padding: '10px', backgroundColor: '#fee' }}>
          {error}
        </div>
      )}

      <div
        style={{
          border: '1px solid #ddd',
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '20px',
        }}
      >
        {currentBook.cover_image_url && (
          <img
            src={currentBook.cover_image_url}
            alt={currentBook.title}
            style={{ maxWidth: '200px', marginBottom: '20px' }}
          />
        )}

        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Title
          </label>
          <input
            type="text"
            value={currentEdits.title || currentBook.title || ''}
            onChange={(e) => handleFieldChange('title', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px',
            }}
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Author
          </label>
          <input
            type="text"
            value={currentEdits.author || currentBook.author || ''}
            onChange={(e) => handleFieldChange('author', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px',
            }}
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            ISBN
          </label>
          <input
            type="text"
            value={currentBook.isbn || ''}
            disabled
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              backgroundColor: '#f5f5f5',
              fontSize: '14px',
            }}
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Condition
          </label>
          <select
            value={currentEdits.condition || currentBook.condition || 'good'}
            onChange={(e) => handleFieldChange('condition', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px',
            }}
          >
            <option value="excellent">Excellent</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="poor">Poor</option>
          </select>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Notes
          </label>
          <textarea
            value={currentEdits.notes || currentBook.notes || ''}
            onChange={(e) => handleFieldChange('notes', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              minHeight: '80px',
              fontSize: '14px',
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
        <button
          onClick={handlePrevious}
          disabled={currentIndex === 0}
          style={{
            padding: '10px 20px',
            backgroundColor: currentIndex === 0 ? '#ccc' : '#666',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: currentIndex === 0 ? 'default' : 'pointer',
          }}
        >
          ← Previous
        </button>

        <button
          onClick={handleSave}
          style={{
            padding: '10px 20px',
            backgroundColor: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Save & Next
        </button>

        <button
          onClick={handleNext}
          disabled={currentIndex === books.length - 1}
          style={{
            padding: '10px 20px',
            backgroundColor: currentIndex === books.length - 1 ? '#ccc' : '#666',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: currentIndex === books.length - 1 ? 'default' : 'pointer',
          }}
        >
          Next →
        </button>
      </div>

      {currentIndex === books.length - 1 && (
        <button
          onClick={onReviewComplete}
          style={{
            marginTop: '20px',
            width: '100%',
            padding: '10px 20px',
            backgroundColor: '#16a34a',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '16px',
          }}
        >
          Review Complete
        </button>
      )}
    </div>
  );
}
