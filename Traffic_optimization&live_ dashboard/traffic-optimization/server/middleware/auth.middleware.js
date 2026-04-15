const jwt = require('jsonwebtoken');

/**
 * Auth Middleware — verifies JWT token from Authorization header.
 * Protects routes that require admin authentication.
 */
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided.',
      errorCode: 'AUTH_ERROR',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
      errorCode: 'AUTH_ERROR',
    });
  }
};

module.exports = authMiddleware;
