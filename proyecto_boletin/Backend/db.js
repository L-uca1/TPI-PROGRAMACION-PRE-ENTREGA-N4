
const mysql = require('mysql2');

// 1. Configuración de la conexión
const db = mysql.createConnection({
    host: '127.0.0.1',
    user: 'root',
    password: '',
    database: 'boletin_digital'
});

// 2. Conexión a la base de datos
db.connect(err => {
    if (err) {
        console.error('❌ Error al conectar a la base de datos MySQL:', err);
        return;
    }
    console.log('✅ Conectado exitosamente a la base de datos "boletin_digital".');
});

// 3. Exportar la conexión para que otros archivos puedan usarla
module.exports = db;