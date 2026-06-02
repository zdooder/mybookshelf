const { verifyToken } = require('../services/authService');

/**
 * Middleware to verify JWT token
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.slice(7); // Remove 'Bearer ' prefix

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: error.message });
  }
}

/**
 * Error handling middleware
 */
function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  if (err.message === 'Invalid or expired token') {
    return res.status(401).json({ error: err.message });
  }

  if (err.message.includes('User not found') || err.message.includes('Invalid password')) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (err.message.includes('already exists')) {
    return res.status(409).json({ error: err.message });
  }

  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = {
  authMiddleware,
  errorHandler,
};
