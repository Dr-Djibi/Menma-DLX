import axios from 'axios';
import * as cheerio from 'cheerio';
import { snapsave } from 'snapsave-media-downloader';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

async function tryScrapePinterest(url) {
    const { data: html } = await axios.get(url, {
        headers: {
            'User-Agent': UA,
            'Accept-Language': 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7',
        },
        maxRedirects: 5,
        timeout: 15000
    });

    const $ = cheerio.load(html);
    const title = $('meta[property="og:title"]').attr('content') || 'Pinterest Média';
    let videoUrl = $('meta[property="og:video"]').attr('content') || $('meta[property="og:video:secure_url"]').attr('content') || null;
    let imageUrl = $('meta[property="og:image"]').attr('content') || null;

    const pwsRaw = $('#__PWS_DATA__').html();
    if (pwsRaw) {
        try {
            const pws = JSON.parse(pwsRaw);
            const pins = pws?.props?.initialReduxState?.pins || {};
            const pinInfo = Object.values(pins)[0];
            if (pinInfo) {
                const videoList = pinInfo.videos?.video_list;
                if (videoList) {
                    const preferred = videoList.V_720P || videoList.V_480P || Object.values(videoList).find(v => v?.url?.endsWith('.mp4'));
                    if (preferred?.url) videoUrl = preferred.url;
                }
                if (pinInfo.images?.orig?.url) {
                    imageUrl = pinInfo.images.orig.url;
                }
            }
        } catch { }
    }

    // Fallback regex directe sur v.pinimg.com mp4 dans le HTML
    if (!videoUrl) {
        const mp4Match = html.match(/https:\/\/v\d*\.pinimg\.com\/videos\/[^"'\s]+\.mp4/i);
        if (mp4Match) videoUrl = mp4Match[0];
    }

    if (videoUrl) {
        return {
            title,
            url: videoUrl,
            thumbnail: imageUrl,
            platform: 'Pinterest',
            media_type: 'video',
            format: 'mp4',
            quality: '720p',
            all_media: null
        };
    }

    if (imageUrl) {
        return {
            title,
            url: imageUrl,
            thumbnail: imageUrl,
            platform: 'Pinterest',
            media_type: 'image',
            format: 'jpg',
            quality: '720p',
            all_media: null
        };
    }

    throw new Error('pinterest: no media found in page');
}

export async function getPinterestData(url) {
    try {
        return await tryScrapePinterest(url);
    } catch (e) {
        console.warn('[Pinterest scrape WARN]', e.message);
    }

    try {
        const snap = await snapsave(url);
        if (snap?.success && snap.data?.media?.length > 0) {
            const video = snap.data.media.find(m => m.type === 'video' || m.url?.includes('.mp4'));
            const chosen = video || snap.data.media[0];
            const isVideo = chosen.type === 'video' || chosen.url?.includes('.mp4');
            return {
                title: snap.data.title || 'Pinterest Média',
                url: chosen.url,
                thumbnail: snap.data.thumbnail || null,
                platform: 'Pinterest',
                media_type: isVideo ? 'video' : 'image',
                format: isVideo ? 'mp4' : 'jpg',
                quality: '720p',
                all_media: null
            };
        }
    } catch (e) {
        console.warn('[Pinterest snapsave WARN]', e.message);
    }

    throw new Error("Impossible d'extraire le média Pinterest.");
}
