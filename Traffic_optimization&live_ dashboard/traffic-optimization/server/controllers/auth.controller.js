const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

/**
 * AuthController — handles admin authentication.
 * In production, store hashed passwords in a database.
 */

const ADMIN_USER = {
  username: 'Admin123',
  passwordHash: bcrypt.hashSync('Admin@123', 10),
};

// POST /api/auth/login
exports.login = (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'username and password are required',
        errorCode: 'AUTH_ERROR',
      });
    }

    if (username !== ADMIN_USER.username) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
        errorCode: 'AUTH_ERROR',
      });
    }

    const isMatch = bcrypt.compareSync(password, ADMIN_USER.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
        errorCode: 'AUTH_ERROR',
      });
    }

    const token = jwt.sign(
      { username: ADMIN_USER.username, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      success: true,
      data: { token, username: ADMIN_USER.username },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
      errorCode: 'AUTH_ERROR',
    });
  }
};
