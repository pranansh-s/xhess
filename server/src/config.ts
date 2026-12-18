import { Server as HttpServer } from 'http';

import { Server } from 'socket.io';

const getAllowedOrigins = (): string[] => {
  const raw = process.env.CORS_ORIGIN;
  if (!raw) return ['http://localhost:3000'];
  return raw
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
};

const allowedOrigins = getAllowedOrigins();

export const isOriginAllowed = (origin?: string): boolean => {
  if (!origin) return true;
  return allowedOrigins.includes('*') || allowedOrigins.includes(origin);
};

export const configSocket = (server: HttpServer) => {
  return new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });
};

export const configFirebase = () => {
  if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) {
    throw new Error('firebase credentials not available');
  }

  return {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  };
};
