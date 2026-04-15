import { io } from 'socket.io-client';

/**
 * Socket.io client instance.
 * Connects to the backend server for real-time traffic updates.
 */
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

const socket = io(SOCKET_URL, {
  transports: ['websocket', 'polling'],
  autoConnect: true,
});

export default socket;
