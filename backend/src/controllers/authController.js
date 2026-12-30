import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken } from '../utils/jwt.js';
import { validateEmail, validatePassword } from '../utils/validators.js';
import { verifyGoogleIdToken } from '../services/googleAuthService.js';
import { env } from '../config/env.js';

export const getPublicConfig = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    data: {
      googleOAuthEnabled: Boolean(env.googleClientId),
      geminiConfigured: Boolean(env.geminiApiKey),
      maxResumeSizeMb: env.maxResumeSizeMb,
    },
  });
});

export const register = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (name.length < 2 || name.length > 80) {
    throw new ApiError(400, 'Name must be between 2 and 80 characters.');
  }
  const email = validateEmail(req.body?.email);
  const password = validatePassword(req.body?.password);

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists. Please sign in instead.');
  }

  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(password, salt);

  const user = await User.create({
    name,
    email,
    passwordHash,
    authProvider: 'local',
  });

  const token = signToken(user._id);
  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      token,
      user: user.toSafeJSON(),
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const email = validateEmail(req.body?.email);
  const password = String(req.body?.password || '');
  if (!password) {
    throw new ApiError(400, 'Password is required.');
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.passwordHash && user.authProvider === 'google') {
    throw new ApiError(
      400,
      'This account uses Google Sign-In. Please continue with Google.'
    );
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user._id);
  res.json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      token,
      user: user.toSafeJSON(),
    },
  });
});

export const googleAuth = asyncHandler(async (req, res) => {
  const idToken = req.body?.credential || req.body?.idToken;
  const googleProfile = await verifyGoogleIdToken(idToken);

  let user = await User.findOne({
    $or: [{ googleId: googleProfile.googleId }, { email: googleProfile.email }],
  });

  if (user) {
    let changed = false;
    if (!user.googleId) {
      user.googleId = googleProfile.googleId;
      user.authProvider = user.authProvider === 'local' ? 'both' : 'google';
      changed = true;
    }
    if (!user.avatarUrl && googleProfile.avatarUrl) {
      user.avatarUrl = googleProfile.avatarUrl;
      changed = true;
    }
    if (changed) {
      await user.save();
    }
  } else {
    user = await User.create({
      name: googleProfile.name,
      email: googleProfile.email,
      googleId: googleProfile.googleId,
      avatarUrl: googleProfile.avatarUrl,
      authProvider: 'google',
    });
  }

  const token = signToken(user._id);
  res.json({
    success: true,
    message: 'Signed in with Google successfully.',
    data: {
      token,
      user: user.toSafeJSON(),
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user.toSafeJSON(),
    },
  });
});
