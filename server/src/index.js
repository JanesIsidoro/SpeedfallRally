import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import cors from 'cors';
import { registerSocketHandlers } from './socketHandlers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;
const CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');

const app = express();
app.use(cors());

app.get('/ping', (_req, res) => {
  res.status(200).send('pong');
});

app.use(express.static(CLIENT_DIST));
app.get(/^(?!\/socket\.io).*/, (_req, res) => {
  res.sendFile(path.join(CLIENT_DIST, 'index.html'), (err) => {
    if (err) res.status(404).send('Client build not found. Run `npm run build`.');
  });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
});

registerSocketHandlers(io);

server.listen(PORT, () => {
  console.log(`Speedfall Rally server listening on port ${PORT}`);
});
