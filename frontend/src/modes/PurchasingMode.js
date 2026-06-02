import React, { useState } from 'react';

export default function PurchasingMode({ apiClient, onPurchaseCheckComplete }) {
  const [isbnInput, setIsbnInput] = useState('');
  const [bookInfo, setBookInfo] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [searchHistory, setSearchHistory] = useState([]);

  const handleSearch = async (isbn) => {
    if (!isbn.trim()) return;

    setIsProcessing(true);
    setError('');
    setBookInfo(null);

    try {
      const response = await apiClient.post('/search/lookup', { isbn: isbn.trim() });
      const { book, alreadyInCollection } = response.data;

      const info = {
        isbn: isbn.trim(),
        title: book.title || 'Unknown',
        author: book.author || 'Unknown',
        coverUrl: book.cover_image_url,
        publisher: book.publisher || 'Unknown',
        pages: book.pages,
        alreadyInCollection,
        searchedAt: new Date().toLocaleTimeString(),
      };

      setBookInfo(info);
      setSearchHistory([info, ...searchHistory.slice(0, 9)]);
      setIsbnInput('');
    } catch (err) {
      setError(`Failed to lookup book: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>Purchasing Mode</h2>
      <p>Scan a book while shopping to check if you already own it.</p>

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
              handleSearch(isbnInput);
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
          onClick={() => handleSearch(isbnInput)}
          disabled={isProcessing || !isbnInput.trim()}
          style={{
            padding: '10px 20px',
            backgroundColor: isProcessing ? '#ccc' : '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            width: '100%',
          }}
        >
          {isProcessing ? 'Looking up...' : 'Check Book'}
        </button>
      </div>

      {bookInfo && (
        <div
          style={{
            border: '2px solid ' + (bookInfo.alreadyInCollection ? '#f59e0b' : '#16a34a'),
            borderRadius: '8px',
            padding: '20px',
            marginBottom: '20px',
            backgroundColor: bookInfo.alreadyInCollection ? '#fffbeb' : '#f0fdf4',
          }}
        >
          <div style={{ display: 'flex', gap: '20px' }}>
            {bookInfo.coverUrl && (
              <img
                src={bookInfo.coverUrl}
                alt={bookInfo.title}
                style={{ maxWidth: '150px', borderRadius: '4px' }}
              />
            )}
            <div style={{ flex: 1 }}>
              {bookInfo.alreadyInCollection && (
                <div
                  style={{
                    backgroundColor: '#f59e0b',
                    color: 'white',
                    padding: '10px',
                    borderRadius: '4px',
                    marginBottom: '10px',
                    fontWeight: 'bold',
                    textAlign: 'center',
                  }}
                >
                  ✓ You already own this book!
                </div>
              )}
              {!bookInfo.alreadyInCollection && (
                <div
                  style={{
                    backgroundColor: '#16a34a',
                    color: 'white',
                    padding: '10px',
                    borderRadius: '4px',
                    marginBottom: '10px',
                    fontWeight: 'bold',
                    textAlign: 'center',
                  }}
                >
                  ✓ Not in your collection
                </div>
              )}

              <h3 style={{ margin: '10px 0 5px 0' }}>{bookInfo.title}</h3>
              <p style={{ margin: '0 0 5px 0', color: '#666' }}>{bookInfo.author}</p>
              <p style={{ margin: '0 0 5px 0', color: '#666', fontSize: '14px' }}>
                {bookInfo.publisher} {bookInfo.pages && `• ${bookInfo.pages} pages`}
              </p>
              <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#999' }}>
                ISBN: {bookInfo.isbn}
              </p>

              {!bookInfo.alreadyInCollection && (
                <div style={{ marginTop: '15px' }}>
                  <p style={{ fontSize: '14px', marginBottom: '10px' }}>
                    💡 <strong>Resale Value:</strong>
                  </p>
                  <p style={{ fontSize: '13px', color: '#666', marginBottom: '10px' }}>
                    To check resale value, visit:
                  </p>
                  <ul style={{ fontSize: '13px', marginTop: '5px', paddingLeft: '20px' }}>
                    <li>
                      <a href={`https://www.thriftbooks.com/search/?q=${bookInfo.isbn}`} target="_blank" rel="noopener noreferrer">
                        ThriftBooks
                      </a>
                    </li>
                    <li>
                      <a href={`https://www.abebooks.com/servlet/SearchResults?isbn=${bookInfo.isbn}`} target="_blank" rel="noopener noreferrer">
                        AbeBooks
                      </a>
                    </li>
                    <li>
                      <a href={`https://www.alibris.com/search/books?isbn=${bookInfo.isbn}`} target="_blank" rel="noopener noreferrer">
                        Alibris
                      </a>
                    </li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {searchHistory.length > 0 && (
        <div>
          <h3>Recent Searches</h3>
          <div
            style={{
              maxHeight: '300px',
              overflowY: 'auto',
              border: '1px solid #ddd',
              borderRadius: '4px',
            }}
          >
            {searchHistory.map((book, idx) => (
              <div
                key={idx}
                style={{
                  padding: '10px',
                  borderBottom: idx < searchHistory.length - 1 ? '1px solid #eee' : 'none',
                  cursor: 'pointer',
                  backgroundColor: book.alreadyInCollection ? '#fffbeb' : 'white',
                }}
                onClick={() => {
                  setBookInfo(book);
                  window.scrollTo(0, 0);
                }}
              >
                <div style={{ fontWeight: 'bold' }}>{book.title}</div>
                <div style={{ fontSize: '12px', color: '#666' }}>
                  {book.author} • {book.searchedAt}
                </div>
                {book.alreadyInCollection && (
                  <div style={{ fontSize: '12px', color: '#f59e0b', marginTop: '4px' }}>
                    ✓ In collection
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
