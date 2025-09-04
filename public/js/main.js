// Elementos del DOM
const randomButton = document.getElementById('random-button');
const selectedTitleElement = document.getElementById('selected-title');
const suggestionForm = document.getElementById('suggestion-form');
const successMessageElement = document.getElementById('success-message');
const voteSection = document.getElementById('vote-section');
const rankingList = document.getElementById('ranking-list');
// Nuevos elementos para el reproductor embebido
const playerContainer = document.getElementById('content-player-container');
const playerWrapper = document.getElementById('player-wrapper');
const closePlayerButton = document.getElementById('close-player-button');
const nextContentButton = document.getElementById('next-content-button');

// Variable para guardar todo el contenido
let allContent = [];

// URL de nuestra nueva API (relativa, ya que el servidor sirve este mismo archivo)
const API_URL = '/api';

// Variable para guardar la selección actual
let currentSelection = null;

// Función para cargar el contenido desde el backend
async function loadContent() {
    try {
        // 1. Cargar la lista desde la API del backend
        const response = await fetch(`${API_URL}/content`);
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        allContent = await response.json();

        // Renderizar el ranking inicial
        renderRanking(allContent);

        // Habilitar el botón una vez que el contenido está listo
        randomButton.disabled = false;
        randomButton.textContent = 'Tírame algo, ando cósmico 🌈';

    } catch (error) {
        console.error("No se pudo cargar la lista de contenido:", error);
        selectedTitleElement.textContent = "Error al conectar con el servidor.";
        randomButton.disabled = true;
    }
}

// Función de seguridad para prevenir ataques XSS
function escapeHTML(str) {
    return str.replace(/[&<>"']/g, function(match) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[match];
    });
}

// Función para renderizar el ranking
function renderRanking(content) {
    // Ordenar el contenido: más votos 'fire' primero, luego menos votos 'poop'
    const sortedContent = [...content].sort((a, b) => {
        const scoreA = (a.votes?.fire || 0) - (a.votes?.poop || 0);
        const scoreB = (b.votes?.fire || 0) - (b.votes?.poop || 0);
        return scoreB - scoreA; // Orden descendente
    });

    rankingList.innerHTML = ''; // Limpiar ranking anterior

    sortedContent.forEach(item => {
        const li = document.createElement('li');
        const safeTitle = escapeHTML(item.title);
        const safeUrl = escapeHTML(item.url);
        li.dataset.url = safeUrl;
        li.innerHTML = `
            <span class="item-title">${safeTitle}</span>
            <div class="item-votes">
                <span>🔥 ${item.votes?.fire || 0}</span>
                <span>😐 ${item.votes?.meh || 0}</span>
                <span>💩 ${item.votes?.poop || 0}</span>
            </div>
        `;
        rankingList.appendChild(li);
    });
}

// Función principal para mostrar contenido aleatorio
async function showRandomContent() {
    if (!allContent || allContent.length === 0) {
        selectedTitleElement.textContent = "No hay contenido para mostrar.";
        return;
    }
    // Ocultar el reproductor por si estaba abierto y limpiarlo
    playerContainer.classList.remove('visible');
    playerWrapper.innerHTML = '';

    const randomIndex = Math.floor(Math.random() * allContent.length);
    const randomContent = allContent[randomIndex];

    if (randomContent) {
        currentSelection = randomContent; // Guardar la selección actual
        selectedTitleElement.textContent = escapeHTML(currentSelection.title);

        // Comprobar si ya se ha votado por este item
        const votedItems = JSON.parse(localStorage.getItem('votedItems') || '[]');
        if (votedItems.includes(currentSelection.url)) {
            voteSection.classList.remove('visible');
        } else {
            voteSection.classList.add('visible');
        }

        // --- Nueva lógica de Embed ---
        try {
            const embedUrl = `${API_URL}/embed?url=${encodeURIComponent(currentSelection.url)}`;
            const response = await fetch(embedUrl);

            if (!response.ok) {
                // Si el servidor dice que no puede incrustarlo, abrir en una nueva pestaña
                throw new Error('Unsupported platform or invalid URL');
            }

            const data = await response.json();
            if (data.html) {
                // Es incrustable, mostrarlo en el reproductor
                playerWrapper.innerHTML = data.html;
                playerContainer.classList.add('visible');

                // Volver a ejecutar los scripts de las plataformas si es necesario
                if (typeof twttr !== 'undefined' && twttr.widgets) {
                    twttr.widgets.load(playerWrapper);
                }
            } else {
                throw new Error('No embed HTML returned from server');
            }
        } catch (error) {
            // Fallback para contenido no incrustable o errores
            console.warn(`No se pudo incrustar ${currentSelection.url}. Abriendo en nueva pestaña. Razón: ${error.message}`);
            selectedTitleElement.innerHTML = escapeHTML(currentSelection.title) + ' <small style="opacity: 0.7;">(abriendo en nueva pestaña...)</small>';
            window.open(currentSelection.url, '_blank');
        }
    }
}

// Asignar eventos a los botones
randomButton.addEventListener('click', showRandomContent);

closePlayerButton.addEventListener('click', () => {
    playerContainer.classList.remove('visible');
    playerWrapper.innerHTML = ''; // Detiene el video al quitar el iframe
});

nextContentButton.addEventListener('click', showRandomContent);

// Lógica para los botones de votación (usando delegación de eventos)
voteSection.addEventListener('click', async (event) => {
    if (event.target.classList.contains('vote-button')) {
        const voteType = event.target.dataset.vote;
        if (!currentSelection || !voteType) return;

        // 1. Comprobar si el usuario ya votó por este item
        const votedItems = JSON.parse(localStorage.getItem('votedItems') || '[]');
        if (votedItems.includes(currentSelection.url)) {
            alert('Ya has votado por esto, ¡gracias! 🙏');
            voteSection.classList.remove('visible');
            return;
        }

        try {
            const response = await fetch(`${API_URL}/content/vote`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: currentSelection.url, voteType: voteType })
            });

            if (!response.ok) {
                throw new Error(`Error del servidor: ${await response.text()}`);
            }

            // 2. Guardar el voto en localStorage para evitar votos múltiples
            votedItems.push(currentSelection.url);
            localStorage.setItem('votedItems', JSON.stringify(votedItems));

            allContent = await response.json(); // Sincronizar con la lista actualizada del servidor
            renderRanking(allContent); // Volver a renderizar el ranking

            // 3. Aplicar la animación al voto actualizado
            const rankingItem = rankingList.querySelector(`li[data-url="${escapeHTML(currentSelection.url)}"]`);
            if (rankingItem) {
                const rankingItemVotes = rankingItem.querySelector('.item-votes');
                if (rankingItemVotes) {
                    const voteIndex = { fire: 0, meh: 1, poop: 2 }[voteType];
                    const voteSpan = rankingItemVotes.children[voteIndex];
                    if (voteSpan) {
                        voteSpan.classList.add('vote-updated');
                        setTimeout(() => voteSpan.classList.remove('vote-updated'), 500); // Duración de la animación
                    }
                }
            }

            voteSection.classList.remove('visible'); // Ocultar botones después de votar
            alert('¡Gracias por tu voto cósmico! 👽');

        } catch (error) {
            console.error('Error al votar:', error);
            alert('Hubo un problema al registrar tu voto.');
        }
    }
});

// Lógica para hacer clickeable el ranking
rankingList.addEventListener('click', (event) => {
    // Busca el elemento <li> más cercano que tenga un data-url
    const li = event.target.closest('li[data-url]');
    if (li) {
        window.open(li.dataset.url, '_blank');
    }
});

// Lógica para el formulario de sugerencias
suggestionForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(suggestionForm);
    const newSuggestion = Object.fromEntries(formData.entries());

    try {
        // "Backend": Enviar la sugerencia a la API para que la guarde
        const response = await fetch(`${API_URL}/suggestions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSuggestion)
        });

        // Si la respuesta no es "ok" (ej: 400, 409, 500), muestra el mensaje del servidor.
        if (!response.ok) {
            const errorMessage = await response.text(); // Lee el mensaje de error del cuerpo de la respuesta
            alert(errorMessage); // Muestra el mensaje específico (ej: "Contenido denso" o "Sugerencia duplicada")
            return; // Detiene la ejecución
        }

        const successData = await response.json(); // Obtiene el objeto { message: "..." }

        // Mostrar mensaje de éxito del servidor y limpiarlo después de un tiempo
        successMessageElement.textContent = successData.message;
        successMessageElement.classList.add('visible');
        setTimeout(() => {
            successMessageElement.classList.remove('visible');
        }, 4000); // 4 segundos para que se pueda leer bien
        suggestionForm.reset();
    } catch (error) {
        console.error('Error al enviar la sugerencia:', error);
        alert('Hubo un problema de conexión al enviar tu sugerencia. Revisa la consola para más detalles.');
    }
});

// Carga inicial al entrar a la página
document.addEventListener('DOMContentLoaded', () => {
    randomButton.disabled = true;
    randomButton.textContent = 'Cargando...';
    loadContent();
});
