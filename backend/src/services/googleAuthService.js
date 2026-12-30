import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

let oauthClient = null;

const getClient = () => {
  if (!env.googleClientId) {
    throw new ApiError(
      503,
      'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID in backend/.env.',
      null,
      'GOOGLE_OAUTH_NOT_CONFIGURED'
    );
  }
  if (!oauthClient) {
    oauthClient = new OAuth2Client(env.googleClientId);
  }
  return oauthClient;
};

export const verifyGoogleIdToken = async (idToken) => {
  if (!idToken || typeof idToken !== 'string') {
    throw new ApiError(400, 'Google ID token is required.');
  }

  const client = getClient();
  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
  } catch (err) {
    console.error('Google token verification failed:', err.message);
    throw new ApiError(401, 'Invalid or expired Google sign-in token.');
  }

  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    throw new ApiError(401, 'Google account did not return an email address.');
  }
  if (!payload.email_verified) {
    throw new ApiError(401, 'Your Google email address must be verified.');
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    avatarUrl: payload.picture || '',
  };
};
