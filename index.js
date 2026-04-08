const express = require('express');
const mysql = require('mysql2');

const app = express();
const PORT = 3000;

// Configuración de la base de datos
const dbConfig = {
    host: 'localhost',
    user: 'root', // Cambiar si es necesario (ej: en XAMPP suele ser root y sin contraseña)
    password: '', // Cambiar si es necesario
    database: 'gatos'
};

// Función para obtener y guardar datos de la API de gatos
async function obtenerYGuardarGatos() {
    let conexion;
    try {
        conexion = await mysql.createConnection(dbConfig);
        console.log('✅ Conectado a la base de datos MySQL.');

        let peticionesRealizadas = 0;
        const totalPeticiones = 10;
        const intervaloMs = 20000; // 20 segundos

        const realizarPeticion = async () => {
            if (peticionesRealizadas >= totalPeticiones) {
                return; // Prevent further execution if already done
            }

            peticionesRealizadas++;
            console.log(`\n⏳ Ejecutando petición ${peticionesRealizadas} de ${totalPeticiones}...`);

            try {
                // Llamada a la API de thecatapi (usando el endpoint v1 para JSON)
                const respuesta = await fetch('https://api.thecatapi.com/v1/images/search');

                if (!respuesta.ok) {
                    throw new Error(`Error HTTP: ${respuesta.status}`);
                }

                // Lee el JSON recibido
                const datosJson = await respuesta.json();

                if (datosJson && datosJson.length > 0) {
                    // Extrae los datos relevantes
                    const gato = datosJson[0];
                    console.log(`🐈 Datos recibidos: ID API=${gato.id}, URL=${gato.url}`);

                    // Guarda en una tabla de MySQL (localhost)
                    const query = 'INSERT INTO gatos (api_id, url, width, height) VALUES (?, ?, ?, ?)';
                    const valores = [gato.id, gato.url, gato.width || null, gato.height || null];
                    const [resultado] = await conexion.execute(query, valores);
                    console.log(`💾 Gato guardado en MySQL con el ID interno: ${resultado.insertId}`);
                } else {
                    console.log('⚠️ No se recibieron datos de la API en esta petición.');
                }
            } catch (errorApi) {
                console.error('❌ Error al obtener o guardar los datos del gato:', errorApi.message);
            }

            // Programar la siguiente petición si aún faltan
            if (peticionesRealizadas < totalPeticiones) {
                console.log(`⏱️  Esperando 20 segundos para la siguiente petición...`);
                setTimeout(realizarPeticion, intervaloMs);
            } else {
                console.log('\n🎉 Se han completado las 10 peticiones. Proceso finalizado.');
                if (conexion) {
                    await conexion.end();
                    console.log('🔌 Conexión a la base de datos cerrada.');
                }
            }
        };

        // Iniciar la primera petición inmediatamente
        realizarPeticion();

    } catch (errorDb) {
        console.error('❌ Error al conectar con MySQL:', errorDb.message);
        console.log('👉 Asegúrate de haber ejecutado el archivo database.sql en tu MySQL y que el usuario/contraseña sean correctos.');
    }
}

// Ruta principal para comprobar que el servidor funciona
app.get('/', (req, res) => {
    res.send('<h1>Servidor de Gatos Express</h1><p>El proceso de obtención de datos desde la API se está ejecutando en la consola de comandos.</p>');
});

// Iniciar servidor Express
app.listen(PORT, () => {
    console.log(`🚀 Servidor Express escuchando en el puerto ${PORT} (http://localhost:${PORT})`);
    console.log('▶️  Iniciando proceso de recolección de gatos...');
    obtenerYGuardarGatos();
});
