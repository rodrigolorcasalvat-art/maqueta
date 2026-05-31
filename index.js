const WebSocket = require('ws');

// Render asigna dinámicamente un puerto mediante la variable de entorno PORT.
// Si corres el código en local, usará por defecto el puerto 3000.
const PORT = process.env.PORT || 3000;

// Inicializamos el servidor WebSocket
const wss = new WebSocket.Server({ 
    port: PORT,
    // verifyClient rompe las restricciones estrictas de origen. 
    // Esto evita que Render rechace al ESP32-CAM por no ser un navegador web nativo.
    verifyClient: (info, done) => {
        done(true); 
    }
});

console.log(`Servidor WebSocket desplegado y escuchando en el puerto ${PORT}`);

wss.on('connection', (ws) => {
    console.log('--- Nueva conexión establecida en el servidor ---');

    // Escuchamos los mensajes entrantes (datos binarios de la cámara o texto)
    ws.on('message', (data) => {
        
        // Reenviamos el mensaje a todos los clientes que tengan la conexión abierta,
        // EXCEPTO al propio emisor (el ESP32-CAM) para no saturar su buffer de bajada.
        wss.clients.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                // Envía el frame binario directamente al navegador/visor web
                client.send(data);
            }
        });
    });

    // Manejo de desconexiones
    ws.on('close', () => {
        console.log('Un cliente se ha desconectado del servidor.');
    });

    // Control de errores del socket para evitar que el proceso de Node.js se caiga
    ws.on('error', (error) => {
        console.error('Error detectado en un cliente WebSocket:', error.message);
    });
});

// Manejo global de errores del servidor para asegurar estabilidad 24/7
wss.on('error', (error) => {
    console.error('Error crítico en el servidor WebSocket:', error.message);
});
