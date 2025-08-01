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
          rooms.set(currentRoom, new Map());
        }
        
        rooms.get(currentRoom).set(clientId, ws);
        
        // Notify other clients in the room
        rooms.get(currentRoom).forEach((client, id) => {
          if (id !== clientId && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              type: 'user-joined',
              id: clientId,
              roomId: currentRoom,
            }));
          }
        });
        break;

      case 'leave':
        if (currentRoom && rooms.has(currentRoom)) {
          rooms.get(currentRoom).delete(clientId);
          // Notify other clients in the room
          rooms.get(currentRoom).forEach((client, id) => {
            if (id !== clientId && client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({
                type: 'user-left',
                id: clientId,
                roomId: currentRoom,
              }));
            }
          });
          if (rooms.get(currentRoom).size === 0) {
            rooms.delete(currentRoom);
          }
        }
        break;

      case 'offer':
      case 'answer':
      case 'ice-candidate':
        const targetClient = rooms.get(currentRoom)?.get(data.targetId);
        if (targetClient && targetClient.readyState === WebSocket.OPEN) {
          targetClient.send(JSON.stringify({
            ...data,
            id: clientId,
          }));
        }
        break;
    }
  });

  ws.on('close', () => {
    if (currentRoom && rooms.has(currentRoom) && clientId) {
      rooms.get(currentRoom).delete(clientId);
      // Notify other clients in the room
      rooms.get(currentRoom).forEach((client, id) => {
        if (id !== clientId && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'user-left',
            id: clientId,
            roomId: currentRoom,
          }));
        }
      });
      if (rooms.get(currentRoom).size === 0) {
        rooms.delete(currentRoom);
      }
    }
  });
});

console.log('WebSocket server running on ws://localhost:3000');