import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function localChatApiPlugin(mode) {
  return {
    name: 'long-son-local-chat-api',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '');
      if (env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }
      if (env.GEMINI_MODEL) {
        process.env.GEMINI_MODEL = env.GEMINI_MODEL;
      }

      server.middlewares.use('/api/chat', async (req, res, next) => {
        if (req.method === 'GET') {
          try {
            const { getChatStatus } = await import('./api/chat.js');
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify(getChatStatus()));
          } catch (error) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ aiEnabled: false }));
          }
          return;
        }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ message: 'Method Not Allowed' }));
          return;
        }

        try {
          let raw = '';
          for await (const chunk of req) raw += chunk;
          const payload = raw ? JSON.parse(raw) : {};
          const { handleChatPayload } = await import('./api/chat.js');
          const result = await handleChatPayload({
            message: payload?.message,
            history: Array.isArray(payload?.history) ? payload.history : [],
            ip: req.socket?.remoteAddress || 'local',
            lang: payload?.lang,
          });
          res.statusCode = result.status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(result.body));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ message: error?.message || 'Internal Server Error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localChatApiPlugin(mode)],
}));
