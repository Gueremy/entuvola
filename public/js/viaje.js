// --- Lógica para el Viaje Cósmico ---
const FORBIDDEN_KEYWORDS = [
    // English
    'gore', 'porn', 'death', 'extreme', 'sex', 'nude',
    // Common sites/terms
    'xnxx', 'xvideos', 'pornhub'
];
let cosmicTripPlaylist = []; // Se cargará desde la API
let musicPlaylist = []; // Se cargará desde un JSON

let visualPlayer;
let musicPlayer;
let isMusicStarted = false; // Flag para saber si la música ya comenzó

// --- Elementos del DOM ---
const addVideoButton = document.getElementById('add-video-button');
const skipVideoButton = document.getElementById('skip-video-button');
const skipMusicButton = document.getElementById('skip-music-button');
const musicTitleElement = document.getElementById('music-title');
const toggleControlsButton = document.getElementById('toggle-controls-button');
const controlOptions = document.getElementById('control-options');
// Elementos del Modal
const suggestionModal = document.getElementById('suggestion-modal');
const closeModalButton = document.getElementById('close-modal-button');
const suggestionModalForm = document.getElementById('suggestion-modal-form');
const videoUrlInput = document.getElementById('video-url-input');


async function onYouTubeIframeAPIReady() {
    // 1. Cargar las playlists desde el servidor
    try {
        const cosmicResponse = await fetch('/cosmicPlaylist.json');
        if (!cosmicResponse.ok) throw new Error('No se pudo cargar la playlist cósmica.');
        cosmicTripPlaylist = await cosmicResponse.json();

        const musicResponse = await fetch('/musicPlaylist.json');
        if (!musicResponse.ok) throw new Error('No se pudo cargar la playlist de música.');
        musicPlaylist = await musicResponse.json();

    } catch (error) {
        console.error(error);
        alert('Error al cargar las playlists. El viaje no puede comenzar.');
        return;
    }

    if (cosmicTripPlaylist.length === 0 || musicPlaylist.length === 0) {
        alert('Una de las playlists está vacía. El viaje no puede comenzar.');
        return;
    }

    // 2. Crear los reproductores
    visualPlayer = new YT.Player('player', {
        height: '360',
        width: '640',
        videoId: cosmicTripPlaylist[Math.floor(Math.random() * cosmicTripPlaylist.length)],
        playerVars: { 'autoplay': 1, 'controls': 0, 'showinfo': 0, 'rel': 0, 'iv_load_policy': 3, 'mute': 1, 'loop': 0, 'origin': window.location.origin },
        events: { 'onReady': onVisualPlayerReady, 'onStateChange': onPlayerStateChange, 'onError': onPlayerError }
    });

    musicPlayer = new YT.Player('music-player', {
        videoId: musicPlaylist[Math.floor(Math.random() * musicPlaylist.length)],
        playerVars: { 'autoplay': 1, 'controls': 0 },
        events: { 'onReady': onMusicPlayerReady, 'onStateChange': onMusicPlayerStateChange }
    });
}

function onVisualPlayerReady(event) {
    event.target.mute();
    event.target.playVideo();
}

function onPlayerStateChange(event) {
    if (event.data === YT.PlayerState.ENDED) { loadRandomVideo(event.target); }
}

function onPlayerError(event) {
    console.error('Error en el reproductor de YouTube (código ' + event.data + '). Cargando el siguiente...');
    loadRandomVideo(event.target);
}

function loadRandomVideo(playerInstance) {
    const nextVideoId = cosmicTripPlaylist[Math.floor(Math.random() * cosmicTripPlaylist.length)];
    playerInstance.loadVideoById(nextVideoId);
}

function onMusicPlayerReady(event) {
    event.target.setVolume(40);
}

function onMusicPlayerStateChange(event) {
    if (event.data === YT.PlayerState.PLAYING) {
        updateMusicTitle();
    }
    if (event.data === YT.PlayerState.ENDED) {
        isMusicStarted = false;
        loadNextMusic();
    }
}

function loadNextMusic() {
    if (!musicPlayer || typeof musicPlayer.loadVideoById !== 'function' || musicPlaylist.length === 0) return;
    const randomIndex = Math.floor(Math.random() * musicPlaylist.length);
    const nextMusicId = musicPlaylist[randomIndex];
    musicPlayer.loadVideoById(nextMusicId);
}

function updateMusicTitle() {
    if (musicPlayer && typeof musicPlayer.getVideoData === 'function') {
        const videoData = musicPlayer.getVideoData();
        if (videoData && videoData.title && musicTitleElement) {
            musicTitleElement.textContent = `🎶 Sonando: ${videoData.title}`;
        }
    }
}

function startMusicIfNeeded() {
    if (musicPlayer && !isMusicStarted) {
        musicPlayer.playVideo();
        isMusicStarted = true;
    }
}

// --- Lógica para botones de control ---

if (toggleControlsButton && controlOptions) {
    toggleControlsButton.addEventListener('click', () => {
        controlOptions.classList.toggle('visible');
    });
}

skipVideoButton.addEventListener('click', () => {
    startMusicIfNeeded();
    if (visualPlayer && typeof visualPlayer.loadVideoById === 'function') {
        loadRandomVideo(visualPlayer);
    }
});

skipMusicButton.addEventListener('click', () => {
    startMusicIfNeeded();
    loadNextMusic();
});

// --- Lógica para el Modal de Sugerencias ---

addVideoButton.addEventListener('click', () => {
    startMusicIfNeeded();
    suggestionModal.style.display = 'flex';
});

closeModalButton.addEventListener('click', () => {
    suggestionModal.style.display = 'none';
});

// Cerrar modal si se hace clic fuera del contenido
suggestionModal.addEventListener('click', (event) => {
    if (event.target === suggestionModal) {
        suggestionModal.style.display = 'none';
    }
});

suggestionModalForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const videoUrl = videoUrlInput.value.trim();
    if (!videoUrl) return;

    const videoId = getYouTubeID(videoUrl);

    if (!videoId) {
        alert('URL no válida. Asegúrate de que sea un enlace de YouTube.');
        return;
    }

    try {
        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`;
        const response = await fetch(oembedUrl);
        if (!response.ok) throw new Error('Video no encontrado o privado.');
        const metadata = await response.json();
        const title = metadata.title || 'Sin título';

        const contentToCheck = `${title.toLowerCase()} ${videoUrl.toLowerCase()}`;
        const isForbidden = FORBIDDEN_KEYWORDS.some(keyword => contentToCheck.includes(keyword));

        if (isForbidden) {
            alert('Este contenido puede ser demasiado denso para la volá, intenta con algo más tranqui 😌🌱');
            return;
        }

        const suggestionResponse = await fetch('/api/video-suggestions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ videoId: videoId, title: title })
        });

        if (!suggestionResponse.ok) {
            const errorMessage = await suggestionResponse.text();
            alert(errorMessage);
            return;
        }

        alert('¡Gracias por tu sugerencia! Será revisada para el próximo viaje cósmico. ✨');
        suggestionModal.style.display = 'none';
        videoUrlInput.value = ''; // Limpiar el input

    } catch (error) {
        console.error('Error al enviar la sugerencia de video:', error);
        alert('No se pudo enviar la sugerencia. Puede que el video sea privado o la URL no sea correcta.');
    }
});


// Función para extraer el ID de una URL de YouTube
function getYouTubeID(url) {
    const regex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
}

const tag = document.createElement('script');
tag.src = "https://www.youtube.com/iframe_api";
const firstScriptTag = document.getElementsByTagName('script')[0];
firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
