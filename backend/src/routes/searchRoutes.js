const express = require('express');
const db = require('../db/database');
const { authMiddleware } = require('../middleware/auth');
const { lookupBook } = require('../services/bookService');

const router = express.Router();

/**
 * POST /api/search/lookup
 * Lookup book by ISBN and return metadata (for preview before adding)
 */
router.post('/lookup', authMiddleware, async (req, res, next) => {
  try {
    const { isbn } = req.body;

    if (!isbn) {
      return res.status(400).json({ error: 'ISBN is required' });
    }

    // Check if already in collection
    const existsResult = await db.query(
      `SELECT ub.id FROM user_books ub
       JOIN books b ON ub.book_id = b.id
       WHERE ub.user_id = $1 AND b.isbn = $2`,
      [req.user.userId, isbn]
    );

    const exists = existsResult.rows.length > 0;

    // Check if in database
    const dbResult = await db.query('SELECT * FROM books WHERE isbn = $1', [isbn]);

    let bookData;
    if (dbResult.rows.length > 0) {
      bookData = dbResult.rows[0];
      bookData.cached = true;
    } else {
      // Fetch from external API
      bookData = await lookupBook(isbn);
      if (!bookData) {
        bookData = {
          isbn,
          title: 'Unknown Title',
          author: 'Unknown Author',
          cached: false,
        };
      }
    }

    res.json({
      book: bookData,
      alreadyInCollection: exists,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/search/bulk-lookup
 * Lookup multiple ISBNs for bulk import
 */
router.post('/bulk-lookup', authMiddleware, async (req, res, next) => {
  try {
    const { isbns } = req.body;

    if (!Array.isArray(isbns) || isbns.length === 0) {
      return res.status(400).json({ error: 'Array of ISBNs is required' });
    }

    const results = [];

    for (const isbn of isbns) {
      try {
        // Check if in user's collection
        const existsResult = await db.query(
          `SELECT ub.id FROM user_books ub
           JOIN books b ON ub.book_id = b.id
           WHERE ub.user_id = $1 AND b.isbn = $2`,
          [req.user.userId, isbn]
        );

        // Check database
        const dbResult = await db.query('SELECT * FROM books WHERE isbn = $1', [isbn]);

        let bookData;
        if (dbResult.rows.length > 0) {
          bookData = dbResult.rows[0];
        } else {
          bookData = await lookupBook(isbn);
        }

        if (bookData) {
          results.push({
            isbn,
            book: bookData,
            alreadyInCollection: existsResult.rows.length > 0,
          });
        }
      } catch (err) {
        console.error(`Error looking up ISBN ${isbn}:`, err.message);
        results.push({
          isbn,
          error: err.message,
        });
      }
    }

    res.json({ results });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
