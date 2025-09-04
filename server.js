require('dotenv').config(); // Carga las variables de entorno desde .env
const express = require('express');
const path = require('path');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

// El correo del moderador se carga desde la variable de entorno EMAIL_RECIPIENT
const MODERATOR_EMAIL = process.env.EMAIL_RECIPIENT;

// Middleware
app.use(express.json()); // Para parsear JSON en el body de las peticiones
app.use(express.static(path.join(__dirname, 'public'))); // Sirve los archivos estáticos (html, css, etc.)

// --- Verificación de configuración y Nodemailer ---
// Detiene la aplicación si las variables de entorno críticas no están configuradas
if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !MODERATOR_EMAIL) {
    console.error("\n\n--- ERROR DE CONFIGURACIÓN ---\n");
    console.error("Faltan variables de entorno críticas (EMAIL_USER, EMAIL_PASS, EMAIL_RECIPIENT).");
    console.error("Por favor, copia el archivo '.env.example' a un nuevo archivo llamado '.env' y completa tus datos.");
    console.error("La aplicación no puede iniciar sin esta configuración.\n");
    process.exit(1); // Detiene la ejecución.
}

// IMPORTANTE: Para Gmail, es recomendable usar una "Contraseña de Aplicación".
const transporter = nodemailer.createTransport({
    service: 'gmail', // o el servicio que uses
    auth: {
        user: process.env.EMAIL_USER, // Tu correo (debe estar en .env)
        pass: process.env.EMAIL_PASS, // Tu contraseña de aplicación (debe estar en .env)
    },
});

// --- Rutas de la API ---
// Importar y usar el enrutador de la API
const apiRoutes = require('./routes/api')(transporter, MODERATOR_EMAIL);
app.use('/api', apiRoutes);


// --- Ruta principal para servir el frontend ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


app.listen(PORT, () => {
    console.log(`Servidor cósmico escuchando en http://localhost:${PORT}`);
    console.log('Para iniciar localmente, asegúrate de tener tu .env y ejecuta: npm start');
});