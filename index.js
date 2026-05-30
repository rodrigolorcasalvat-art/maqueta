const express = require('express');
const app = express();
const http = require('http').createServer(app);
const WebSocket = require('ws');
const wss = new WebSocket.Server({ server: http });

app.get('/', (req, res) => {
  res.send('Servidor de video Maqueta activo. ESP32 Conectado.');
});

wss.on('connection', (ws) => {
  console.log('ESP32 Conectado');
  ws.on('message', (data) => {
    // Reenviamos cada frame a todos los navegadores conectados
    wss.clients.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
