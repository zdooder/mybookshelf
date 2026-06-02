const express = require('express');
const db = require('../db/database');
const { authMiddleware } = require('../middleware/auth');
const { lookupBook } = require('../services/bookService');

const router = express.Router();

/**
 * GET /api/books
 * Get user's books collection
 */
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const { collectionId, search, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT b.id, b.isbn, b.title, b.author, b.publisher, b.published_year, 
             b.cover_image_url, b.pages, b.language, ub.added_at, ub.notes, ub.condition, ub.id as user_book_id
      FROM user_books ub
      JOIN books b ON ub.book_id = b.id
      WHERE ub.user_id = $1
    `;
    const params = [req.user.userId];

    if (collectionId) {
      query += ' AND ub.collection_id = $' + (params.length + 1);
      params.push(collectionId);
    }

    if (search) {
      const searchTerm = `%${search}%`;
      query += ' AND (b.title ILIKE $' + (params.length + 1) + ' OR b.author ILIKE $' + (params.length + 1) + ')';
      params.push(searchTerm);
    }

    query += ' ORDER BY ub.added_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await db.query(query, params);
    res.json({ books: result.rows, total: result.rowCount });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/books/:id
 * Get book details
 */
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT b.*, ub.id as user_book_id, ub.notes, ub.condition, ub.added_at
       FROM user_books ub
       JOIN books b ON ub.book_id = b.id
       WHERE ub.user_id = $1 AND ub.id = $2`,
      [req.user.userId, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/books
 * Add a book to user's collection
 */
router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const { isbn, title, author, notes, condition = 'good' } = req.body;

    if (!isbn) {
      return res.status(400).json({ error: 'ISBN is required' });
    }

    // Fetch or create book in database
    let bookResult = await db.query('SELECT id FROM books WHERE isbn = $1', [isbn]);

    let bookId;
    if (bookResult.rows.length > 0) {
      bookId = bookResult.rows[0].id;
    } else {
      // Lookup book metadata from external API
      const bookData = await lookupBook(isbn);

      const insertResult = await db.query(
        `INSERT INTO books (isbn, title, author, publisher, published_year, cover_image_url, description, pages, metadata_source, metadata_json)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [
          isbn,
          bookData?.title || title || 'Unknown',
          bookData?.author || author || 'Unknown',
          bookData?.publisher || null,
          bookData?.published_year || null,
          bookData?.cover_image_url || null,
          bookData?.description || null,
          bookData?.pages || null,
          bookData?.metadata_source || 'manual',
          JSON.stringify(bookData || {}),
        ]
      );

      bookId = insertResult.rows[0].id;
    }

    // Add to user's collection
    const userBookResult = await db.query(
      `INSERT INTO user_books (user_id, book_id, notes, condition)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [req.user.userId, bookId, notes || null, condition]
    );

    // Get full book data to return
    const fullResult = await db.query(
      `SELECT b.*, ub.id as user_book_id, ub.notes, ub.condition, ub.added_at
       FROM user_books ub
       JOIN books b ON ub.book_id = b.id
       WHERE ub.id = $1`,
      [userBookResult.rows[0].id]
    );

    res.status(201).json(fullResult.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Book already in collection' });
    }
    next(error);
  }
});

/**
 * PUT /api/books/:id
 * Update book metadata or user's notes
 */
router.put('/:id', authMiddleware, async (req, res, next) => {
  try {
    const { notes, condition, title, author } = req.body;

    // Verify ownership
    const checkResult = await db.query(
      'SELECT book_id FROM user_books WHERE user_id = $1 AND id = $2',
      [req.user.userId, req.params.id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const bookId = checkResult.rows[0].book_id;

    // Update user_books table
    if (notes !== undefined || condition !== undefined) {
      const updates = [];
      const params = [];

      if (notes !== undefined) {
        updates.push('notes = $' + (params.length + 1));
        params.push(notes);
      }
      if (condition !== undefined) {
        updates.push('condition = $' + (params.length + 1));
        params.push(condition);
      }

      params.push(req.params.id, req.user.userId);

      await db.query(
        `UPDATE user_books SET ${updates.join(', ')} WHERE id = $${params.length - 1} AND user_id = $${params.length}`,
        params
      );
    }

    // Update books table metadata if provided
    if (title !== undefined || author !== undefined) {
      const updates = [];
      const params = [];

      if (title !== undefined) {
        updates.push('title = $' + (params.length + 1));
        params.push(title);
      }
      if (author !== undefined) {
        updates.push('author = $' + (params.length + 1));
        params.push(author);
      }

      params.push(bookId);

      if (updates.length > 0) {
        await db.query(
          `UPDATE books SET ${updates.join(', ')} WHERE id = $${params.length}`,
          params
        );
      }
    }

    // Get updated data
    const result = await db.query(
      `SELECT b.*, ub.id as user_book_id, ub.notes, ub.condition, ub.added_at
       FROM user_books ub
       JOIN books b ON ub.book_id = b.id
       WHERE ub.id = $1`,
      [req.params.id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/books/:id
 * Remove book from user's collection
 */
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const result = await db.query(
      'DELETE FROM user_books WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json({ message: 'Book removed from collection' });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/books/search?isbn=:isbn
 * Check if a book exists in collection
 */
router.get('/exists/:isbn', authMiddleware, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT ub.id FROM user_books ub
       JOIN books b ON ub.book_id = b.id
       WHERE ub.user_id = $1 AND b.isbn = $2`,
      [req.user.userId, req.params.isbn]
    );

    res.json({ exists: result.rows.length > 0 });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
