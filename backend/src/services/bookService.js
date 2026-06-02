const axios = require('axios');

const OPENLIBRARY_API = process.env.OPENLIB_API_URL || 'https://openlibrary.org';
const GOOGLE_BOOKS_API_KEY = process.env.GOOGLE_BOOKS_API_KEY;

/**
 * Search for a book by ISBN on OpenLibrary
 */
async function searchOpenLibrary(isbn) {
  try {
    const response = await axios.get(`${OPENLIBRARY_API}/api/books`, {
      params: { bibkeys: `ISBN:${isbn}`, format: 'json' },
      timeout: 5000,
    });

    const key = `ISBN:${isbn}`;
    if (response.data[key]) {
      const bookData = response.data[key];
      return {
        isbn,
        title: bookData.title || '',
        author: bookData.authors?.[0]?.name || '',
        publisher: bookData.publishers?.[0]?.name || '',
        published_year: bookData.publish_date ? parseInt(bookData.publish_date) : null,
        pages: bookData.number_of_pages || null,
        cover_image_url: bookData.cover?.medium || bookData.cover?.small || null,
        description: bookData.first_sentence?.[0] || '',
        metadata_source: 'openlibrary',
        metadata_json: bookData,
      };
    }
    return null;
  } catch (error) {
    console.error('OpenLibrary API error:', error.message);
    return null;
  }
}

/**
 * Search for a book by ISBN on Google Books API
 */
async function searchGoogleBooks(isbn) {
  if (!GOOGLE_BOOKS_API_KEY) return null;

  try {
    const response = await axios.get('https://www.googleapis.com/books/v1/volumes', {
      params: {
        q: `isbn:${isbn}`,
        key: GOOGLE_BOOKS_API_KEY,
      },
      timeout: 5000,
    });

    if (response.data.items && response.data.items.length > 0) {
      const bookInfo = response.data.items[0].volumeInfo;
      return {
        isbn,
        title: bookInfo.title || '',
        author: bookInfo.authors?.[0] || '',
        publisher: bookInfo.publisher || '',
        published_year: bookInfo.publishedDate ? parseInt(bookInfo.publishedDate) : null,
        pages: bookInfo.pageCount || null,
        cover_image_url: bookInfo.imageLinks?.thumbnail || null,
        description: bookInfo.description || '',
        language: bookInfo.language || 'en',
        metadata_source: 'google_books',
        metadata_json: bookInfo,
      };
    }
    return null;
  } catch (error) {
    console.error('Google Books API error:', error.message);
    return null;
  }
}

/**
 * Look up book by ISBN, trying multiple sources
 */
async function lookupBook(isbn) {
  // Normalize ISBN (remove hyphens)
  const cleanIsbn = isbn.replace(/-/g, '');

  // Try OpenLibrary first (free, no key needed)
  let bookData = await searchOpenLibrary(cleanIsbn);

  // If no result, try Google Books
  if (!bookData && GOOGLE_BOOKS_API_KEY) {
    bookData = await searchGoogleBooks(cleanIsbn);
  }

  return bookData;
}

module.exports = {
  lookupBook,
  searchOpenLibrary,
  searchGoogleBooks,
};
