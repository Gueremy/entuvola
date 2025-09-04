# ¿Qué veo volao?

Un lugar para encontrar qué ver cuando andas cósmico. Esta aplicación web te permite obtener sugerencias de contenido aleatorio (videos, música, etc.), votar por tus favoritos y ver un ranking de lo más popular. También incluye una sección de "Viaje Cósmico" para una experiencia audiovisual inmersiva.

## Características

- **Sugerencias Aleatorias**: Obtén una recomendación de contenido al azar con un solo clic.
- **Reproductor Integrado**: Visualiza contenido de YouTube, TikTok y Twitter/X directamente en la página.
- **Sistema de Votación**: Califica el contenido con 🔥 (fuego), 😐 (meh) o 💩 (basura).
- **Ranking Cósmico**: Ve una lista ordenada del mejor contenido según los votos de la comunidad.
- **Formulario de Sugerencias**: ¿Tienes una buena idea? Envíala para que sea revisada y posiblemente añadida.
- **Viaje Cósmico**: Una experiencia inmersiva que combina visuales de YouTube con una playlist de música de fondo.

## Estructura del Proyecto

El proyecto está estructurado de la siguiente manera para una mejor organización y mantenibilidad:

```
.
├── public/                # Contiene todos los archivos estáticos accesibles por el cliente
│   ├── css/               # Hojas de estilo CSS
│   │   ├── style.css
│   │   └── viaje.css
│   ├── js/                # Scripts de JavaScript del lado del cliente
│   │   ├── main.js
│   │   └── viaje.js
│   ├── contentList.json   # "Base de datos" principal con el contenido y votos
│   ├── cosmicPlaylist.json # Playlist para el Viaje Cósmico (visuales)
│   ├── musicPlaylist.json # Playlist para el Viaje Cósmico (música)
│   └── ... (otros archivos como index.html, viaje.html, imágenes, etc.)
├── routes/                # Define las rutas de la API
│   └── api.js
├── .env.example           # Ejemplo de archivo de variables de entorno
├── .gitignore
├── nodemon.json           # Configuración para nodemon
├── package.json
├── server.js              # Archivo principal del servidor Express
└── README.md
```

## Configuración y Puesta en Marcha Local

Para ejecutar este proyecto en tu máquina local, sigue estos pasos:

1.  **Clona el repositorio**:
    ```bash
    git clone https://github.com/tu-usuario/tu-repositorio.git
    cd tu-repositorio
    ```

2.  **Instala las dependencias**:
    Asegúrate de tener [Node.js](https://nodejs.org/) instalado. Luego, ejecuta:
    ```bash
    npm install
    ```

3.  **Configura las variables de entorno**:
    Este proyecto utiliza `nodemailer` para enviar sugerencias por correo electrónico a un moderador. Necesitas credenciales de un servicio de correo (como Gmail) para que funcione.

    -   Copia el archivo de ejemplo:
        ```bash
        cp .env.example .env
        ```
    -   Abre el nuevo archivo `.env` y edita las siguientes variables:
        ```
        # Correo desde donde se enviarán las notificaciones
        EMAIL_USER=tu_correo@gmail.com

        # Contraseña de aplicación para el correo (¡IMPORTANTE!)
        # Para Gmail, no uses tu contraseña normal. Genera una "Contraseña de Aplicación".
        # Ve a tu Cuenta de Google -> Seguridad -> Contraseñas de aplicaciones.
        EMAIL_PASS=tu_contraseña_de_aplicacion

        # Correo del moderador que recibirá las sugerencias
        EMAIL_RECIPIENT=correo_del_moderador@ejemplo.com
        ```

4.  **Inicia el servidor**:
    -   Para desarrollo (con reinicio automático gracias a `nodemon`):
        ```bash
        npm run dev
        ```
    -   Para producción:
        ```bash
        npm start
        ```

5.  **Abre la aplicación**:
    Visita [`http://localhost:3000`](http://localhost:3000) en tu navegador.

## Recomendaciones para Futuras Mejoras

Este proyecto tiene una base sólida, pero aquí hay algunas ideas para llevarlo al siguiente nivel:

1.  **Migrar a una Base de Datos Real**:
    -   **Problema**: Actualmente, el proyecto usa `contentList.json` como base de datos. Esto no es ideal para producción, ya que puede corromperse, no escala bien y puede tener problemas de concurrencia (varios usuarios votando al mismo tiempo).
    -   **Solución**: Migrar a una base de datos como **SQLite** (para una solución simple y basada en archivos), **PostgreSQL** (para una solución robusta y relacional) o **MongoDB** (para una solución NoSQL flexible). Esto haría la aplicación más rápida, segura y escalable.

2.  **Autenticación de Usuarios**:
    -   Implementar un sistema de inicio de sesión (por ejemplo, con Passport.js) para que los usuarios puedan tener perfiles.
    -   Esto permitiría un sistema de votación más robusto (un voto por usuario real) y la posibilidad de que los usuarios guarden sus contenidos favoritos.

3.  **Panel de Administración**:
    -   Crear una interfaz web protegida para que el moderador pueda aprobar o rechazar sugerencias directamente, en lugar de tener que editar el archivo `contentList.json` manualmente.

4.  **Mejorar el Frontend**:
    -   Aunque el frontend actual es funcional, podría refactorizarse utilizando un framework moderno como **React**, **Vue** o **Svelte**. Esto facilitaría la gestión del estado de la aplicación y la creación de componentes reutilizables.

5.  **Pruebas (Testing)**:
    -   Añadir un framework de pruebas como **Jest** o **Mocha** para escribir tests unitarios y de integración para la API del backend. Esto garantizaría que los cambios futuros no rompan la funcionalidad existente.
