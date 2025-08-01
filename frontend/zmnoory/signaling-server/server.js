const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: 3000 });
const rooms = new Map();

wss.on('connection', (ws) => {
  let clientId = null;
  let currentRoom = null;

  ws.on('message', (message) => {
    const data = JSON.parse(message);

    switch (data.type) {
      case 'join':
        clientId = data.id;
        currentRoom = data.roomId;
        
        if (!rooms.has(currentRoom)) {
          rooms.set(currentRoom, new Set());
        }
        
        rooms.get(currentRoom).add(ws);
        
        // Notify other clients in the room
        rooms.get(currentRoom).forEach((client) => {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              type: 'user-joined',
              id: clientId,
              roomId: currentRoom,
            }));
          }
        });
        break;

      case 'offer':
      case 'answer':
      case 'ice-candidate':
        rooms.get(currentRoom)?.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              ...data,
              id: clientId,
            }));
          }
        });
        break;
    }
  });

  ws.on('close', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      rooms.get(currentRoom).delete(ws);
      if (rooms.get(currentRoom).size === 0) {
        rooms.delete(currentRoom);
      }
    }
  });
});

console.log('WebSocket server running on ws://localhost:3000');