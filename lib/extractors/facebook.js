import axios from 'axios';
import * as cheerio from 'cheerio';
import { snapsave } from 'snapsave-media-downloader';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function resolveFbRedirect(url) {
    if (!/fb\.watch|fb\.me|facebook\.com\/share\//i.test(url)) return url;
    try {
        const res = await axios.get(url, {
            maxRedirects: 5,
            timeout: 10000,
            headers: { 'User-Agent': UA },
            validateStatus: (s) => s >= 200 && s < 400
        });
        return res.request?.res?.responseUrl || url;
    } catch {
        return url;
    }
}

function pickVideoUrl(links = []) {
    const valid = links.filter(l => typeof l === 'string' && /^https?:\/\//i.test(l));
    return (
        valid.find(l => /fbcdn\.net|\.mp4|snapcdn|dl\./i.test(l)) ||
        valid.find(l => /video/i.test(l) && !/facebook\.com\/(login|privacy|help|sharer)/i.test(l)) ||
        null
    );
}

/**
 * Méthode 1 : fdown.net (fiable, donne directement #sdlink/#hdlink)
 */
async function tryFdown(url) {
    const { data } = await axios.post(
        'https://fdown.net/download.php',
        new URLSearchParams({ URLz: url }),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': UA, 'Referer': 'https://fdown.net/' }, timeout: 10000 }
    );
    const $ = cheerio.load(data);
    const hd = $('#hdlink').attr('href') || null;
    const sd = $('#sdlink').attr('href') || null;
    if (!hd && !sd) throw new Error('fdown: no links');
    return { hd: hd || sd, sd: sd || hd };
}

/**
 * Méthode 2 : fdownloader.net (sélecteurs ciblés pour éviter les liens pub)
 */
async function tryFdownloader(url) {
    const { data } = await axios.post(
        'https://fdownloader.net/api/ajaxSearch',
        new URLSearchParams({ q: url, vt: 'facebook' }),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': UA, 'Referer': 'https://fdownloader.net/' }, timeout: 10000 }
    );
    const $ = cheerio.load(typeof data === 'string' ? data : (data?.data || ''));
    const links = [];
    $('a.download-link-fb, a[href*="snapcdn"], a[href*="fbcdn"], a[download]').each((_, el) => {
        const href = $(el).attr('href');
        if (href) links.push(href);
    });
    const best = pickVideoUrl(links);
    if (!best) throw new Error('fdownloader: no valid video links');
    return { hd: links[0] || best, sd: best };
}

/**
 * Méthode 3 : getmyfb.com
 */
async function tryGetMyFb(url) {
    const { data } = await axios.post(
        'https://getmyfb.com/process',
        new URLSearchParams({ id: url, locale: 'en' }),
        { headers: { 'hx-request': 'true', 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': UA, 'Referer': 'https://getmyfb.com/' }, timeout: 10000 }
    );
    const $ = cheerio.load(data);
    const links = [];
    $('.results-item a, .download-link a, a.download-btn').each((_, el) => {
        const href = $(el).attr('href');
        if (href) links.push(href);
    });
    const best = pickVideoUrl(links);
    if (!best) throw new Error('getmyfb: no valid video links');
    return { hd: links[0] || best, sd: best };
}

/**
 * Méthode 4 : HTML direct Facebook (playable_url / browser_native_sd_url)
 */
async function tryFacebookHtml(url) {
    const target = url.replace(/https?:\/\/(www|m|web)\.facebook\.com/i, 'https://www.facebook.com');
    const { data: html } = await axios.get(target, {
        headers: { 'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml', 'Sec-Fetch-Mode': 'navigate' },
        timeout: 10000
    });
    const dec = (s) => s ? s.replace(/\\\//g, '/').replace(/\\u0025/g, '%').replace(/\\u0026/g, '&').replace(/&amp;/g, '&') : null;
    const hd = (html.match(/"browser_native_hd_url":"([^"]+)"/) || html.match(/"hd_src":"([^"]+)"/) || html.match(/"playable_url_quality_hd":"([^"]+)"/))?.[1];
    const sd = (html.match(/"browser_native_sd_url":"([^"]+)"/) || html.match(/"sd_src":"([^"]+)"/) || html.match(/"playable_url":"([^"]+)"/))?.[1];
    if (!hd && !sd) throw new Error('fb-html: no playable_url');
    return { hd: dec(hd) || dec(sd), sd: dec(sd) || dec(hd) };
}

/**
 * Méthode 5 : snapsave
 */
async function trySnapsave(url) {
    const snap = await snapsave(url);
    if (!snap?.success || !snap.data?.media?.length) throw new Error('snapsave: no media');
    const medias = snap.data.media;
    const preferred = medias.find(m => /720|sd/i.test(String(m.quality || '')))?.url || medias[medias.length - 1]?.url || medias[0]?.url;
    const hd = medias.find(m => /hd|1080/i.test(String(m.quality || '')))?.url || medias[0]?.url;
    return { hd, sd: preferred, thumb: snap.data.thumbnail || null, title: snap.data.title || 'Facebook Vidéo' };
}

export async function getFacebookData(url, format = 'video') {
    const isAudio = format === 'audio';
    const resolvedUrl = await resolveFbRedirect(url);
    let lastError;

    const methods = [
        { name: 'fdown',       fn: () => tryFdown(resolvedUrl) },
        { name: 'fdownloader', fn: () => tryFdownloader(resolvedUrl) },
        { name: 'getmyfb',     fn: () => tryGetMyFb(resolvedUrl) },
        { name: 'fb-html',     fn: () => tryFacebookHtml(resolvedUrl) },
        { name: 'snapsave',    fn: () => trySnapsave(resolvedUrl) },
    ];

    for (const method of methods) {
        try {
            const result = await method.fn();
            const videoUrl = result.sd || result.hd;
            if (!videoUrl) continue;

            const title = result.title || 'Facebook Vidéo';
            const thumbnail = result.thumb || null;

            if (isAudio) {
                return { title, url: videoUrl, thumbnail, platform: 'Facebook', media_type: 'audio', format: 'mp3', quality: null, all_media: null };
            }
            return { title, url: videoUrl, thumbnail, platform: 'Facebook', media_type: 'video', format: 'mp4', quality: '720p', all_media: null };
        } catch (e) {
            console.warn(`[Facebook ${method.name} WARN]`, e.message);
            lastError = e;
        }
    }

    throw new Error(`Impossible d'extraire la vidéo Facebook. Dernière erreur : ${lastError?.message}`);
}
