const express = require('express');
const app = express();
const http = require('http').createServer(app);
const WebSocket = require('ws');

// Creamos el servidor de WebSocket sobre el mismo puerto HTTP de Render
const wss = new WebSocket.Server({ server: http });

// Ruta básica para verificar que el servidor está vivo
app.get('/', (req, res) => {
    res.send('Servidor de video Maqueta activo. ESP32 Conectado.');
});

// Manejo de conexiones WebSocket
wss.on('connection', (ws) => {
    console.log('Cliente conectado');

    ws.on('message', (data) => {
        // Retransmitimos (broadcast) el frame a todos los navegadores conectados
        wss.clients.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(data);
            }
        });
    });

    ws.on('close', () => console.log('Cliente desconectado'));
});

// Render asigna el puerto automáticamente vía variables de entorno
const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
});
