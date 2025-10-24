
const app = require('./app'); // Importamos la aplicación Express

const port = 5000;

app.listen(port, () => {
    console.log(`🚀 Servidor escuchando en http://localhost:${port}`);
});