const WebSocket = require('ws');

const PORT = process.env.PORT || 3000;

// Inicializamos el servidor WebSocket con configuraciones de tolerancia altas
const wss = new WebSocket.Server({ 
    port: PORT,
    // Desactivamos restricciones estrictas de origen
    verifyClient: (info, done) => {
        done(true); 
    },
    // OPTIMIZACIÓN: Límites máximos para evitar que Render bote la conexión por acumulación de datos
    maxPayload: 100 * 1024 * 1024 // Permite mensajes de hasta 100MB
});

console.log(`Servidor WebSocket desplegado en el plan Starter. Escuchando en puerto ${PORT}`);

// Función interna para mantener vivas las conexiones lentas (Heartbeat)
function heartbeat() {
    this.isAlive = true;
}

wss.on('connection', (ws) => {
    ws.isAlive = true;
    // Escucha el "pong" de vuelta del ESP32 o el Visor para saber que siguen ahí
    ws.on('pong', heartbeat);

    console.log('--- Nueva conexión establecida en la maqueta ---');

    ws.on('message', (data) => {
        // Reenviamos de inmediato el frame binario
        wss.clients.forEach((client) => {
            // CORRECCIÓN CRÍTICA: Flexibilizamos el bufferedAmount.
            // Exigir exactamente 0 cortaba el flujo por la latencia internacional.
            // Permitir un búfer menor a 256KB (262144 bytes) da el margen necesario para internet.
            if (client !== ws && client.readyState === WebSocket.OPEN && client.bufferedAmount < 262144) {
                client.send(data, { binary: true });
            }
        });
    });

    ws.on('close', () => {
        console.log('Un dispositivo se ha desconectado.');
    });

    ws.on('error', (error) => {
        console.error('Error en WebSocket del cliente:', error.message);
    });
});

// Monitoreo activo de conexiones colgadas (evita cortes abruptos por parte de Render)
const interval = setInterval(() => {
    wss.clients.forEach((ws) => {
        if (ws.isAlive === false) {
            console.log("Cerrando conexión inactiva de forma limpia...");
            return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping(); // Enviamos un ping suave para comprobar el estado de la línea
    });
}, 30000); // Cada 30 segundos

wss.on('close', () => {
    clearInterval(interval);
});

wss.on('error', (error) => {
    console.error('Error crítico en el servidor principal:', error.message);
});
