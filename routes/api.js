const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const nodemailer = require('nodemailer');

const router = express.Router();

// --- Helper Functions (moved from server.js) ---

const CONTENT_FILE_PATH = path.join(__dirname, '..', 'public', 'contentList.json');

const readContent = async () => {
    try {
        const data = await fs.readFile(CONTENT_FILE_PATH, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error leyendo contentList.json:', error);
        return [];
    }
};

function getYouTubeID(url) {
    const regex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
}


// --- API Endpoints ---

// This function will be called from server.js and will be passed the transporter and moderator email
module.exports = (transporter, MODERATOR_EMAIL) => {

    router.get('/content', async (req, res) => {
        const content = await readContent();
        res.json(content);
    });

    router.post('/content/vote', async (req, res) => {
        const { url, voteType } = req.body;
        if (!url || !['fire', 'meh', 'poop'].includes(voteType)) {
            return res.status(400).send('URL y un tipo de voto válido son requeridos.');
        }

        const allContent = await readContent();
        const itemIndex = allContent.findIndex(item => item.url === url);

        if (itemIndex === -1) {
            return res.status(404).send('Contenido no encontrado.');
        }

        if (!allContent[itemIndex].votes) {
            allContent[itemIndex].votes = { fire: 0, meh: 0, poop: 0 };
        }

        if (allContent[itemIndex].votes[voteType] !== undefined) {
            allContent[itemIndex].votes[voteType]++;
        }

        try {
            await fs.writeFile(CONTENT_FILE_PATH, JSON.stringify(allContent, null, 4));
            res.json(allContent);
        } catch (error) {
            console.error('Error al escribir en contentList.json:', error);
            res.status(500).send('Error del servidor al guardar el voto.');
        }
    });

    router.post('/suggestions', async (req, res) => {
        const { title, url, type } = req.body;

        if (!title || !url || !type) {
            return res.status(400).send('Título, URL y tipo son obligatorios.');
        }

        try {
            new URL(url);
        } catch (_) {
            return res.status(400).send('La URL proporcionada no es válida.');
        }

        const allContent = await readContent();
        if (allContent.some(item => item.url.trim() === url.trim())) {
            return res.status(409).send('Esa sugerencia ya existe en la lista. ¡Gracias de todas formas!');
        }

        const mailOptions = {
            from: `"Sugerencias Web" <${process.env.EMAIL_USER}>`,
            to: MODERATOR_EMAIL,
            subject: 'Nueva Sugerencia de Contenido Cósmico',
            html: `
                <h2>¡Hola, Depurador de Contenido!</h2>
                <p>Has recibido una nueva sugerencia para la web:</p>
                <ul>
                    <li><strong>Título:</strong> ${title}</li>
                    <li><strong>URL:</strong> <a href="${url}">${url}</a></li>
                    <li><strong>Tipo:</strong> ${type}</li>
                </ul>
                <p>Revisa el contenido y si te parece bueno, agrégalo manualmente a <code>contentList.json</code>.</p>
            `,
        };

        try {
            await transporter.sendMail(mailOptions);
            res.status(200).json({ message: '¡Gracias! Tu sugerencia fue enviada para revisión. 👽' });
        } catch (error) {
            console.error('Error al enviar el correo:', error);
            res.status(500).send('Error del servidor al procesar la sugerencia.');
        }
    });

    router.post('/video-suggestions', async (req, res) => {
        const { videoId, title } = req.body;
        const url = `https://www.youtube.com/watch?v=${videoId}`;

        if (!videoId || !title) {
            return res.status(400).send('videoId y title son obligatorios.');
        }

        const allContent = await readContent();
        if (allContent.some(item => item.url.includes(videoId))) {
            return res.status(409).send('Este video ya está en la lista o ha sido sugerido. ¡Gracias!');
        }

        const mailOptions = {
            from: `"Viaje Cósmico" <${process.env.EMAIL_USER}>`,
            to: MODERATOR_EMAIL,
            subject: 'Nueva Sugerencia para el Viaje Cósmico',
            html: `
                <h2>¡Hola, Depurador de Contenido!</h2>
                <p>Has recibido una sugerencia para el <strong>Viaje Cósmico</strong>:</p>
                <ul>
                    <li><strong>Título:</strong> ${title}</li>
                    <li><strong>URL:</strong> <a href="${url}">${url}</a></li>
                    <li><strong>Tipo:</strong> video</li>
                </ul>
                <p>Revisa el contenido y si te parece bueno, agrégalo manualmente a <code>contentList.json</code>.</p>
            `,
        };

        try {
            await transporter.sendMail(mailOptions);
            res.status(200).json({ message: '¡Gracias por tu sugerencia! Será revisada para el próximo viaje cósmico. ✨' });
        } catch (error) {
            console.error('Error al enviar el correo de video:', error);
            res.status(500).send('Error del servidor al procesar la sugerencia.');
        }
    });

    router.get('/embed', async (req, res) => {
        const { url } = req.query;
        if (!url) {
            return res.status(400).json({ error: 'URL parameter is required.' });
        }

        try {
            const parsedUrl = new URL(url);
            const hostname = parsedUrl.hostname.replace('www.', '');

            if (hostname === 'youtube.com' || hostname === 'youtu.be') {
                const videoId = getYouTubeID(url);
                if (videoId) {
                    const embedHtml = `<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&showinfo=0" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
                    return res.json({ html: embedHtml });
                }
            }

            if (hostname === 'tiktok.com') {
                const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
                const oembedResponse = await fetch(oembedUrl);
                if (!oembedResponse.ok) throw new Error('TikTok oEmbed failed');
                const data = await oembedResponse.json();
                return res.json({ html: data.html });
            }

            if (hostname === 'twitter.com' || hostname === 'x.com') {
                const oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&maxwidth=550&omit_script=true&dnt=true`;
                const oembedResponse = await fetch(oembedUrl);
                if (!oembedResponse.ok) throw new Error('Twitter oEmbed failed');
                const data = await oembedResponse.json();
                return res.json({ html: data.html });
            }

            return res.status(404).json({ error: 'Unsupported platform for embedding.' });

        } catch (error) {
            console.error(`Error getting embed code for ${url}:`, error.message);
            res.status(404).json({ error: 'Failed to get embed code.' });
        }
    });

    return router;
};
