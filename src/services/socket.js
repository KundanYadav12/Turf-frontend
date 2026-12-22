import { io } from 'socket.io-client';

let socketInstance = null;

const createSocket = () => {
  if (typeof window === 'undefined') {
    return {
      connected: false,
      on: () => {},
      off: () => {},
      emit: () => {},
      connect: () => {},
      disconnect: () => {}
    };
  }

  if (!socketInstance) {
    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '0.0.0.0';

    const backendPort = process.env.NEXT_PUBLIC_BACKEND_PORT || '5008';
    const SOCKET_URL = isLocal
      ? `http://${window.location.hostname}:${backendPort}`
      : window.location.origin;

    socketInstance = io(SOCKET_URL, {
      path: '/socket.io',
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      transports: ['polling', 'websocket'],
      upgrade: true
    });

    // Gracefully handle browser Back-Forward Cache (bfcache)
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        if (socketInstance && socketInstance.connected) {
          socketInstance.disconnect();
        }
      });
      window.addEventListener('pageshow', (event) => {
        if (event.persisted && socketInstance && !socketInstance.connected) {
          socketInstance.connect();
        }
      });
    }
  }

  return socketInstance;
};

export const getSocket = () => createSocket();

// Target function allows proxy to be both invoked as getSocket() and accessed as socket.on(...)
const socketTarget = function(...args) {
  return createSocket(...args);
};

// Export proxy that forwards property access and invocations to active socket instance
export const socket = new Proxy(socketTarget, {
  apply(target, thisArg, argumentsList) {
    return createSocket(...argumentsList);
  },
  get(target, prop) {
    if (prop === 'getSocket') return getSocket;
    const active = createSocket();
    const val = active[prop];
    if (typeof val === 'function') {
      return val.bind(active);
    }
    return val;
  }
});

export default socket;
