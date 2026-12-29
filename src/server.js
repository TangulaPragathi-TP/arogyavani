'use strict';

const env = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const { createApp } = require('./app');

async function startServer() {
  const dbStatus = await connectDatabase(env.mongodbUri);
  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(`AROGYAVANI backend running at http://localhost:${env.port}`);
    console.log(`Environment : ${env.nodeEnv}`);
    console.log(`MongoDB     : ${dbStatus.status}`);
    console.log(`Gemini AI   : ${env.geminiApiKey ? 'configured' : 'not_configured'}`);
  });

  async function shutdown(signal) {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error(`Failed to start AROGYAVANI server: ${error.name || 'Error'}`);
    process.exit(1);
  });
}

module.exports = { startServer };
