import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from './app.js';
import connectDB from './config/db.js';
import { initSocket } from './config/socket.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(PORT, () => {
    console.log(
      `StreetCraft Foods Backend + Socket.IO running in ${
        process.env.NODE_ENV || 'development'
      } mode on http://localhost:${PORT}`
    );
  });
};

startServer();