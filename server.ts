import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const APP_ROOT = process.cwd();

const app = express();
app.use(express.json({ limit: '5mb' }));

// État temps réel partagé avec l'écosystème BAGO (Bago Client & Bago Pro)
let REALTIME_ACTIVE_ORDER: unknown = null;
let REALTIME_ORDER_SEQ = 0;
let REALTIME_LAST_EVENT: unknown = null;
const wsClients = new Set<WebSocket>();

function broadcastOrderSync(payload: Record<string, unknown>, exclude?: WebSocket) {
  const data = JSON.stringify(payload);
  wsClients.forEach((client) => {
    if (client !== exclude && client.readyState === WebSocket.OPEN) {
      try {
        client.send(data);
      } catch {
        // Socket fermée
      }
    }
  });
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    ecosystem: 'bago-unified-management',
    spaces: ['/administrateur', '/administration', '/direction', '/finances'],
  });
});

app.get('/api/realtime/order', (_req, res) => {
  res.json({
    success: true,
    seq: REALTIME_ORDER_SEQ,
    order: REALTIME_ACTIVE_ORDER,
    event: REALTIME_LAST_EVENT,
  });
});

app.post('/api/realtime/order', (req, res) => {
  const { senderId, order, event } = req.body || {};
  REALTIME_ORDER_SEQ += 1;
  REALTIME_ACTIVE_ORDER = order ?? null;
  REALTIME_LAST_EVENT = event ?? null;

  broadcastOrderSync({
    type: 'order:sync',
    seq: REALTIME_ORDER_SEQ,
    senderId,
    order: REALTIME_ACTIVE_ORDER,
    event: REALTIME_LAST_EVENT,
  });

  res.json({ success: true, seq: REALTIME_ORDER_SEQ });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  const wss = new WebSocketServer({ noServer: true });
  httpServer.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '';
    if (reqUrl === '/ws' || reqUrl.startsWith('/ws?')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws) => {
    wsClients.add(ws);
    ws.send(
      JSON.stringify({
        type: 'init',
        seq: REALTIME_ORDER_SEQ,
        order: REALTIME_ACTIVE_ORDER,
        event: REALTIME_LAST_EVENT,
      })
    );
    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw || '{}'));
        if (msg.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
          return;
        }
        if (msg.type === 'order:mutate') {
          REALTIME_ORDER_SEQ += 1;
          REALTIME_ACTIVE_ORDER = msg.order ?? null;
          REALTIME_LAST_EVENT = msg.event ?? null;
          broadcastOrderSync(
            {
              type: 'order:sync',
              seq: REALTIME_ORDER_SEQ,
              senderId: msg.senderId,
              order: REALTIME_ACTIVE_ORDER,
              event: REALTIME_LAST_EVENT,
            },
            ws
          );
        }
      } catch {
        // Ignorer trames malformées
      }
    });
    ws.on('close', () => wsClients.delete(ws));
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(APP_ROOT, 'dist');
    app.use(express.static(distPath));
    app.get(['/administrateur', '/administration', '/direction', '/finances', '*'], (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[BAGO Portail Unifié] Serveur actif sur http://0.0.0.0:${PORT}`);
  });
}

startServer();
