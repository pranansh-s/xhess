import admin from 'firebase-admin';
import { Socket } from 'socket.io';

import { GameConfigSchema, MessageSchema, MoveSchema, RoomKeySchema } from '@xhess/shared/schemas';
import { GameConfig, Move, Room, SocketEvent } from '@xhess/shared/types';

import { isZodError } from '../middleware.js';
import GameService from '../services/game.service.js';
import ProfileService from '../services/profile.service.js';
import RoomService from '../services/room.service.js';

import { DatabaseError, ServiceError } from './error.js';

export const handleErrors = (handler: (...args: any[]) => Promise<void>, socket: Socket, title: string) => {
  return async (...args: any[]) => {
    try {
      await handler(...args);
    } catch (err) {
      if (isZodError(err)) {
        console.error('[SOCKET_ERROR]', title, err.issues.map(issue => issue.message).join(', '));
        const firstIssue = err.issues[0];
        socket.emit(
          SocketEvent.ERROR,
          firstIssue ? `${String(firstIssue.path)}: ${firstIssue.message}` : 'Invalid input'
        );
      } else if (err instanceof ServiceError) {
        console.error('[SOCKET_ERROR]', title, err.message);
        socket.emit(SocketEvent.ERROR, err.message);
      } else if (err instanceof DatabaseError) {
        console.error('[SOCKET_ERROR_DATABASE]', title, err.message);
        socket.emit(SocketEvent.ERROR, 'Internal Server Error');
      } else {
        console.error('[SOCKET_ERROR_UNEXPECTED]', title, err instanceof Error ? err.stack : err);
        socket.emit(SocketEvent.ERROR, 'Internal Server Error');
      }
    }
  };
};

export const socketHandlers = (socket: Socket) => {
  let currentRoomId: string | null = null;
  let currentUserId: string | null = null;

  const assertActiveConnection = async (): Promise<{ roomId: string; userId: string; room: Room }> => {
    if (!currentRoomId || !currentUserId) {
      throw new ServiceError('Unauthorized: Active room session required');
    }
    const room = await RoomService.getRoom(currentRoomId);
    if (!room.participants.includes(currentUserId)) {
      throw new ServiceError('Unauthorized: User is not an active participant in this room');
    }
    return { roomId: currentRoomId, userId: currentUserId, room };
  };

  return {
    joinRoom: async (roomId: string, userId: string, token?: string) => {
      const parsedRoomId = RoomKeySchema.parse(roomId);

      if (!token) {
        throw new ServiceError('Unauthorized: Identity verification required');
      }

      try {
        const decoded = await admin.auth().verifyIdToken(token);
        if (decoded.uid !== userId) {
          throw new ServiceError('Unauthorized: Client-Server identity mismatch');
        }
      } catch {
        throw new ServiceError('Unauthorized: Invalid or expired access credentials');
      }

      if (currentRoomId && currentRoomId !== parsedRoomId) {
        await RoomService.leaveRoom(currentRoomId, userId);
        socket.leave(currentRoomId);
      }

      const room = await RoomService.joinRoom(parsedRoomId, userId).catch(() => null);

      socket.join(parsedRoomId);
      currentRoomId = parsedRoomId;
      currentUserId = userId;

      if (!room) return;

      const game = await GameService.joinGame(parsedRoomId, userId, room).catch(err =>
        err instanceof ServiceError ? null : Promise.reject(err)
      );

      if (game) {
        const { myProfile, opponentProfile } = await ProfileService.getPlayerProfiles(parsedRoomId, userId, room);

        socket.emit(SocketEvent.GAME_JOINED, game, opponentProfile);
        socket.to(parsedRoomId).emit(SocketEvent.GAME_JOINED, game, myProfile);
      }
    },

    sendChatMessage: async (content: string) => {
      const parsedContent = MessageSchema.parse(content);
      const { roomId, userId, room } = await assertActiveConnection();

      const message = await RoomService.sendMessage(roomId, userId, parsedContent, room);

      socket.emit(SocketEvent.RECEIVE_CHAT_MESSAGE, message);
      socket.to(roomId).emit(SocketEvent.RECEIVE_CHAT_MESSAGE, message);
    },

    newGame: async (config: GameConfig) => {
      const parsedConfig = GameConfigSchema.parse(config);
      const { roomId, userId, room } = await assertActiveConnection();

      const [newGame, { myProfile, opponentProfile }] = await Promise.all([
        GameService.createGame(parsedConfig, roomId, userId, room),
        ProfileService.getPlayerProfiles(roomId, userId, room),
      ]);

      socket.emit(SocketEvent.GAME_JOINED, newGame, opponentProfile);
      socket.to(roomId).emit(SocketEvent.GAME_JOINED, newGame, myProfile);
    },

    newMove: async (move: Move) => {
      const parsedMove = MoveSchema.parse(move);
      const { roomId, room } = await assertActiveConnection();

      const game = await GameService.addMove(roomId, parsedMove, room);

      socket.emit(SocketEvent.MOVE_UPDATE, game);
      socket.to(roomId).emit(SocketEvent.MOVE_UPDATE, game);
    },

    surrender: async () => {
      const { roomId, userId, room } = await assertActiveConnection();

      const game = await GameService.surrenderGame(roomId, userId, room);

      socket.emit(SocketEvent.MOVE_UPDATE, game);
      socket.to(roomId).emit(SocketEvent.MOVE_UPDATE, game);
    },

    offerDraw: async () => {
      const { roomId, userId, room } = await assertActiveConnection();

      const game = await GameService.offerDrawGame(roomId, userId, room);

      socket.emit(SocketEvent.MOVE_UPDATE, game);
      socket.to(roomId).emit(SocketEvent.MOVE_UPDATE, game);
    },

    acceptDraw: async () => {
      const { roomId, userId, room } = await assertActiveConnection();

      const game = await GameService.acceptDrawGame(roomId, userId, room);

      socket.emit(SocketEvent.MOVE_UPDATE, game);
      socket.to(roomId).emit(SocketEvent.MOVE_UPDATE, game);
    },

    rejectDraw: async () => {
      const { roomId, userId, room } = await assertActiveConnection();

      const game = await GameService.rejectDrawGame(roomId, userId, room);

      socket.emit(SocketEvent.MOVE_UPDATE, game);
      socket.to(roomId).emit(SocketEvent.MOVE_UPDATE, game);
      socket.to(roomId).emit(SocketEvent.DRAW_OFFER_REJECTED);
    },

    disconnect: async () => {
      if (!currentRoomId || !currentUserId) return;

      const roomId = currentRoomId;
      const userId = currentUserId;
      currentRoomId = null;
      currentUserId = null;

      socket.leave(roomId);

      const remainingRoom = await RoomService.leaveRoom(roomId, userId);
      if (remainingRoom.participants.length > 0 && remainingRoom.gameId) {
        await GameService.updateRemainingTime(roomId, remainingRoom);
      }
    },
  };
};
