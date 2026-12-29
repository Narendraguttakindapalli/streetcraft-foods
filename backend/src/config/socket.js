import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Stall from '../models/Stall.js';

let io = null;

const isAllowedOrigin = (origin) => {
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim());

  if (!origin || allowedOrigins.includes(origin)) return true;

  if (
    process.env.NODE_ENV !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(
      origin
    )
  ) {
    return true;
  }
  return false;
};

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Socket CORS not allowed'));
      },
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        socket.user = null;
        return next();
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select(
        '_id name role stallId isActive'
      );
      if (user && user.isActive) {
        socket.user = user;
      } else {
        socket.user = null;
      }
      next();
    } catch {
      socket.user = null;
      next();
    }
  });

  io.on('connection', (socket) => {
    if (socket.user?.role === 'worker' && socket.user.stallId) {
      socket.join(`stall_${socket.user.stallId.toString()}`);
    } else if (socket.user?.role === 'owner') {
      socket.on('join_stall', async (stallId) => {
        try {
          if (stallId) {
            const owns = await Stall.exists({
              _id: stallId,
              createdBy: socket.user._id,
            });
            if (owns) socket.join(`stall_${stallId}`);
          }
        } catch {
          // Ignore invalid stallId
        }
      });
    }

    socket.on('track_order', (orderNumber) => {
      if (orderNumber && typeof orderNumber === 'string') {
        const cleanOrderNum = orderNumber.toUpperCase().trim();
        socket.join(`order_${cleanOrderNum}`);
      }
    });

    socket.on('track_stall_display', async (slug) => {
      try {
        if (slug && typeof slug === 'string') {
          const stall = await Stall.findOne({
            slug: slug.toLowerCase().trim(),
            isActive: true,
          }).select('_id');
          if (stall) {
            socket.join(`display_${stall._id.toString()}`);
          }
        }
      } catch {
        // Ignore lookup error
      }
    });
  });

  return io;
};

export const getIO = () => io;