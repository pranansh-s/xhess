import { randomUUID } from 'node:crypto';

import { Game, GameConfig, Move, PlayerState, Room } from '@xhess/shared/types';
import { opponentSide } from '@xhess/shared/utils';

import dbControllerInstance, { SaveOptions } from '../controllers/db.controller.js';

import { ServiceError } from '../utils/error.js';
import { GAME_TIME_MS, updateTimeLeft } from '../utils/game.js';

import ChessService from './chess.service.js';
import roomServiceInstance from './room.service.js';

const GAME_PREFIX = 'games';

export class GameService {
  constructor(
    private dbController: typeof dbControllerInstance,
    private roomService: typeof roomServiceInstance
  ) {}

  getGameId = async (roomId: string, existingRoom?: Room): Promise<string> => {
    const room = existingRoom ?? (await this.roomService.getRoom(roomId));
    if (!room || !room.gameId) {
      throw new ServiceError('No game in room');
    }
    return room.gameId;
  };

  getGame = async (id: string): Promise<Game> => {
    const game = await this.dbController.loadData<Game>(GAME_PREFIX, id);
    if (!game) {
      throw new ServiceError('Game not found');
    }
    return game;
  };

  saveGame = (game: Game, id: string, options?: SaveOptions) => {
    return this.dbController.saveData<Game>(GAME_PREFIX, game, id, options);
  };

  addMove = async (roomId: string, move: Move, existingRoom?: Room): Promise<Game> => {
    const gameId = await this.getGameId(roomId, existingRoom);
    const game = await this.getGame(gameId);

    const lastMove = game.moves[game.moves.length - 1];
    const isDuplicate =
      lastMove &&
      lastMove.from.x === move.from.x &&
      lastMove.from.y === move.from.y &&
      lastMove.to.x === move.to.x &&
      lastMove.to.y === move.to.y;

    if (isDuplicate) {
      return game;
    }

    const isPlaying = game.state === 'isPlaying';
    if (!isPlaying) {
      throw new ServiceError('Game is not in playing state');
    }

    const now = Date.now();
    const timeElapsed = now - game.lastPlayedAt;
    const currentPlayerState = game.playerTurn === 'white' ? game.whiteSidePlayer : game.blackSidePlayer;
    if (currentPlayerState) {
      const remainingBeforeMove = currentPlayerState.remainingTime - timeElapsed;
      if (remainingBeforeMove <= 0) {
        currentPlayerState.remainingTime = 0;
        game.state = game.playerTurn === 'white' ? 'blackWin' : 'whiteWin';
        game.endReason = 'timeout';
        game.lastPlayedAt = now;
        await this.saveGame(game, gameId, { background: true });
        return game;
      }
    }

    const chess = new ChessService(game);

    chess.makeMove(move);
    chess.validateEndGame(game);

    updateTimeLeft(game, true);

    game.moves.push(move);
    game.playerTurn = opponentSide(game.playerTurn);

    await this.saveGame(game, gameId, { background: true });
    return game;
  };

  updateRemainingTime = async (roomId: string, existingRoom?: Room) => {
    const gameId = await this.getGameId(roomId, existingRoom);
    const game = await this.getGame(gameId);

    updateTimeLeft(game, false);
    await this.saveGame(game, gameId, { background: true });
  };

  joinGame = async (roomId: string, userId: string, existingRoom?: Room): Promise<Game> => {
    const room = existingRoom ?? (await this.roomService.getRoom(roomId));
    if (!room.participants.includes(userId)) {
      throw new ServiceError('User is not a participant in this room');
    }

    const gameId = await this.getGameId(roomId, room);
    const game = await this.getGame(gameId);

    if (game.whiteSidePlayer?.userId === userId || game.blackSidePlayer?.userId === userId) {
      return game;
    }

    const newPlayer: PlayerState = {
      userId,
      remainingTime: GAME_TIME_MS[game.gameType].baseTime,
    };

    if (!game.whiteSidePlayer) {
      game.whiteSidePlayer = newPlayer;
    } else if (!game.blackSidePlayer) {
      game.blackSidePlayer = newPlayer;
    }

    if (game.whiteSidePlayer && game.blackSidePlayer) {
      game.state = 'isPlaying';
    }

    game.lastPlayedAt = Date.now();

    await this.saveGame(game, gameId, { background: true });
    return game;
  };

  createGame = async (config: GameConfig, roomId: string, userId: string, existingRoom?: Room): Promise<Game> => {
    const { playerSide, gameType } = config;

    const playerState: PlayerState = {
      userId,
      remainingTime: GAME_TIME_MS[gameType].baseTime,
    };

    const room = existingRoom ?? (await this.roomService.getRoom(roomId));
    const opponentUserId = room.participants.find(id => id !== userId);

    const opponentPlayerState: PlayerState | null = opponentUserId
      ? {
          userId: opponentUserId,
          remainingTime: GAME_TIME_MS[gameType].baseTime,
        }
      : null;

    const newGame: Game = {
      moves: [],
      playerTurn: 'white',
      state: opponentPlayerState ? 'isPlaying' : 'isWaiting',

      whiteSidePlayer: playerSide == 'white' ? playerState : opponentPlayerState,
      blackSidePlayer: playerSide == 'black' ? playerState : opponentPlayerState,
      gameType,
      createdAt: Date.now(),

      lastPlayedAt: Date.now(),
    };

    const uuid = randomUUID();
    const updatedRoom: Room = { ...room, gameId: uuid };

    await Promise.all([this.saveGame(newGame, uuid), this.roomService.saveRoom(roomId, updatedRoom)]);

    return newGame;
  };

  surrenderGame = async (roomId: string, userId: string, existingRoom?: Room): Promise<Game> => {
    const gameId = await this.getGameId(roomId, existingRoom);
    const game = await this.getGame(gameId);

    if (game.state !== 'isPlaying') {
      throw new ServiceError('Game is not active');
    }

    if (game.whiteSidePlayer?.userId === userId) {
      game.state = 'blackWin';
      game.endReason = 'resignation';
    } else if (game.blackSidePlayer?.userId === userId) {
      game.state = 'whiteWin';
      game.endReason = 'resignation';
    } else {
      throw new ServiceError('User is not a player in this game');
    }

    game.lastPlayedAt = Date.now();
    await this.saveGame(game, gameId, { background: true });
    return game;
  };

  offerDrawGame = async (roomId: string, userId: string, existingRoom?: Room): Promise<Game> => {
    const gameId = await this.getGameId(roomId, existingRoom);
    const game = await this.getGame(gameId);

    if (game.state !== 'isPlaying') {
      throw new ServiceError('Game is not active');
    }

    if (game.whiteSidePlayer?.userId !== userId && game.blackSidePlayer?.userId !== userId) {
      throw new ServiceError('User is not a player in this game');
    }

    game.drawOfferBy = userId;
    await this.saveGame(game, gameId, { background: true });
    return game;
  };

  acceptDrawGame = async (roomId: string, userId: string, existingRoom?: Room): Promise<Game> => {
    const gameId = await this.getGameId(roomId, existingRoom);
    const game = await this.getGame(gameId);

    if (game.state !== 'isPlaying') {
      throw new ServiceError('Game is not active');
    }

    if (!game.drawOfferBy) {
      throw new ServiceError('No active draw offer exists');
    }

    if (game.drawOfferBy === userId) {
      throw new ServiceError('Cannot accept your own draw offer');
    }

    if (game.whiteSidePlayer?.userId !== userId && game.blackSidePlayer?.userId !== userId) {
      throw new ServiceError('User is not a player in this game');
    }

    game.state = 'draw';
    game.endReason = 'drawAgreement';
    delete game.drawOfferBy;

    game.lastPlayedAt = Date.now();
    await this.saveGame(game, gameId, { background: true });
    return game;
  };

  rejectDrawGame = async (roomId: string, userId: string, existingRoom?: Room): Promise<Game> => {
    const gameId = await this.getGameId(roomId, existingRoom);
    const game = await this.getGame(gameId);

    if (game.state !== 'isPlaying') {
      throw new ServiceError('Game is not active');
    }

    if (!game.drawOfferBy) {
      throw new ServiceError('No active draw offer exists');
    }

    if (game.whiteSidePlayer?.userId !== userId && game.blackSidePlayer?.userId !== userId) {
      throw new ServiceError('User is not a player in this game');
    }

    delete game.drawOfferBy;
    await this.saveGame(game, gameId, { background: true });
    return game;
  };
}

const gameService = new GameService(dbControllerInstance, roomServiceInstance);
export default gameService;
