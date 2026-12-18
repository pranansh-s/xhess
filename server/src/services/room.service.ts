import { MessageSchema } from '@xhess/shared/schemas';
import { ChatMessage, Room } from '@xhess/shared/types';

import dbControllerInstance, { SaveOptions } from '../controllers/db.controller.js';

import { ServiceError } from '../utils/error.js';
import { generateRoomKey } from '../utils/room.js';

const ROOM_PREFIX = 'rooms';

export class RoomService {
  constructor(private dbController: typeof dbControllerInstance) {}

  getRoom = async (roomId: string): Promise<Room> => {
    const room = await this.dbController.loadData<Room>(ROOM_PREFIX, roomId);
    if (!room) {
      throw new ServiceError('Room not found');
    }
    return room;
  };

  saveRoom = (roomId: string, room: Room, options?: SaveOptions) => {
    return this.dbController.saveData<Room>(ROOM_PREFIX, room, roomId, options);
  };

  destroyRoom = async (roomId: string) => {
    await this.dbController.deleteData(ROOM_PREFIX, roomId);
  };

  createRoom = async (userId: string): Promise<string> => {
    let roomId = generateRoomKey();
    let existingRoom = await this.dbController.loadData<Room>(ROOM_PREFIX, roomId).catch(() => null);
    while (existingRoom) {
      roomId = generateRoomKey();
      existingRoom = await this.dbController.loadData<Room>(ROOM_PREFIX, roomId).catch(() => null);
    }

    const createdRoom: Room = {
      createdBy: userId,
      participants: [userId],
      chat: [],
    };

    await this.saveRoom(roomId, createdRoom);

    return roomId;
  };

  joinRoom = async (roomId: string, userId: string): Promise<Room> => {
    const room = await this.getRoom(roomId);

    if (room.participants.includes(userId)) {
      return room;
    }
    if (room.participants.length >= 2) {
      throw new ServiceError('Room already full');
    }
    const updatedRoom: Room = {
      ...room,
      participants: [...room.participants, userId],
    };

    await this.saveRoom(roomId, updatedRoom);
    return updatedRoom;
  };

  leaveRoom = async (roomId: string, userId: string): Promise<Room> => {
    const room = await this.getRoom(roomId);

    if (!room.participants.includes(userId)) {
      return room;
    }

    const updatedRoom: Room = {
      ...room,
      participants: room.participants.filter(id => id !== userId),
    };

    if (updatedRoom.participants.length === 0) {
      await this.destroyRoom(roomId);
      return updatedRoom;
    }

    await this.saveRoom(roomId, updatedRoom, { background: true });
    return updatedRoom;
  };

  sendMessage = async (roomId: string, userId: string, content: string, existingRoom?: Room): Promise<ChatMessage> => {
    const room = existingRoom ?? (await this.getRoom(roomId));

    MessageSchema.parse(content);
    const createdMessage: ChatMessage = {
      content,
      senderId: userId,
      timestamp: Date.now(),
    };

    if (room.chat.length >= 100) {
      throw new ServiceError('Messages full, create a new room');
    }

    const updatedRoom: Room = {
      ...room,
      chat: [...(room.chat || []), createdMessage],
    };

    await this.saveRoom(roomId, updatedRoom, { background: true });
    return createdMessage;
  };
}

const roomService = new RoomService(dbControllerInstance);
export default roomService;
