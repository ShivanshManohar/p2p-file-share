const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static('public'));

const rooms = {}; // { roomId: [ws1, ws2] }

wss.on('connection', (ws) => {
  ws.on('message', (message) => {
    let msg;
    try {
      msg = JSON.parse(message);
    } catch {
      return;
    }

    if (msg.type === 'join') {
      const room = msg.room;
      if (!rooms[room]) rooms[room] = [];
      if (rooms[room].length >= 2) {
        ws.send(JSON.stringify({ type: 'full' }));
        return;
      }
      rooms[room].push(ws);
      ws.room = room;

      ws.send(JSON.stringify({ type: 'joined', room }));

      if (rooms[room].length === 2) {
        // Notify both peers
        rooms[room].forEach(s =>
          s.send(JSON.stringify({ type: 'ready' }))
        );
      }
    } else if (msg.type === 'signal') {
      // Relay signal messages
      const room = ws.room;
      if (!room || !rooms[room]) return;
      rooms[room].forEach(peer => {
        if (peer !== ws) {
          peer.send(JSON.stringify({ type: 'signal', data: msg.data }));
        }
      });
    }
  });

  ws.on('close', () => {
    const room = ws.room;
    if (!room || !rooms[room]) return;
    rooms[room] = rooms[room].filter(s => s !== ws);
    if (rooms[room].length === 0) delete rooms[room];
  });
});

server.listen(3000, () =>
  console.log('Server running on http://localhost:3000')
);
