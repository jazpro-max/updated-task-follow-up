const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getAuthUrl, getTokensFromCode } = require('../utils/googleCalendar');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// @desc    Register user
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    const user = await User.create({ name, email, password });

    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    res.json({
      success: true,
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        preferences: user.preferences,
        hasGoogle: !!user.googleTokens?.refresh_token,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      preferences: req.user.preferences,
      hasGoogle: !!req.user.googleTokens?.refresh_token,
    },
  });
};

// @desc    Get Google OAuth URL
// @route   GET /api/auth/google
exports.getGoogleAuthUrl = (req, res) => {
  const url = getAuthUrl();
  res.json({ success: true, url });
};

// @desc    Google OAuth callback
// @route   GET /api/auth/google/callback
exports.googleCallback = async (req, res) => {
  try {
    const { code } = req.query;
    if (!code) {
      return res.redirect(`${process.env.CLIENT_URL}/settings?error=no_code`);
    }

    const tokens = await getTokensFromCode(code);

    // We need the user to be logged in. In a real flow you might pass state.
    // For simplicity, frontend will send the tokens after redirect, or we store temporarily.
    // Better approach: frontend opens popup, or we use state param with user id.
    // Here we just return tokens to frontend via redirect query (not ideal for production).
    // Production: use state = jwt of user id.

    res.redirect(
      `${process.env.CLIENT_URL}/settings?google=success&access_token=${tokens.access_token}&refresh_token=${tokens.refresh_token || ''}&expiry=${tokens.expiry_date || ''}`
    );
  } catch (error) {
    console.error(error);
    res.redirect(`${process.env.CLIENT_URL}/settings?error=google_auth_failed`);
  }
};

// @desc    Save Google tokens (called from frontend after callback)
// @route   POST /api/auth/google/tokens
exports.saveGoogleTokens = async (req, res) => {
  try {
    const { access_token, refresh_token, expiry_date, scope, token_type } = req.body;

    req.user.googleTokens = {
      access_token,
      refresh_token: refresh_token || req.user.googleTokens?.refresh_token,
      expiry_date,
      scope,
      token_type,
    };

    await req.user.save();

    res.json({ success: true, message: 'Google Calendar connected successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
