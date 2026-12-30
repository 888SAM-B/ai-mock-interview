import app from './app.js';
import { connectDB } from './config/db.js';
import { env, validateEnv } from './config/env.js';

const startServer = async () => {
  try {
    validateEnv();
    await connectDB();

    const server = app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port} (${env.nodeEnv})`);
      console.log(`Gemini API configured: ${env.geminiApiKey ? 'YES' : 'NO (set GEMINI_API_KEY in backend/.env)'}`);
      console.log(`Google OAuth configured: ${env.googleClientId ? 'YES' : 'NO (set GOOGLE_CLIENT_ID in backend/.env)'}`);
    });

    const shutdown = (signal) => {
      console.log(`\n${signal} received. Closing server...`);
      server.close(() => {
        console.log('HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
