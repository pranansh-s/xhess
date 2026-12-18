import { AxiosError } from 'axios';

import { getErrorMessage } from '@/lib/utils/error';

import RoomClient from '@/components/room';
import RoomFallback from '@/components/room/RoomFallback';

import { get_room } from '@/lib/api';

function getFriendlyRoomError(err: unknown): string {
  if (err instanceof AxiosError) {
    if (!err.response) {
      return 'The server is waking up or unreachable right now. Please try again in a few seconds.';
    }
    if (err.response.status >= 500) {
      return 'The server hit a temporary issue while loading this room. Please retry.';
    }
    const serverMessage = err.response.data?.error;
    if (typeof serverMessage === 'string' && serverMessage.length > 0) {
      return serverMessage;
    }
  }
  return 'Could not load this room right now. Please check the room code or return to the lobby.';
}

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const res = await get_room(id);
    return <RoomClient roomId={id} {...res.data} />;
  } catch (err) {
    console.error('Failed to join room: ', getErrorMessage(err));
    return <RoomFallback message={getFriendlyRoomError(err)} />;
  }
}
