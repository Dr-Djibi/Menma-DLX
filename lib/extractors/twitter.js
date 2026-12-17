import axios from 'axios';
import { snapsave } from 'snapsave-media-downloader';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function extractTweetPath(url) {
    const match = url.match(/(?:twitter\.com|x\.com|fxtwitter\.com|vxtwitter\.com|fixupx\.com)\/([^/]+\/status\/\d+)/i);
    if (match) return match[1];
    const idOnly = url.match(/status\/(\d+)/i);
    return idOnly ? `i/status/${idOnly[1]}` : null;
}

async function tryVxTwitter(tweetPath) {
    const { data } = await axios.get(`https://api.vxtwitter.com/${tweetPath}`, {
        headers: { 'User-Agent': UA },
        timeout: 12000
    });
    const media = data?.media_extended || [];
    if (!media.length) throw new Error('vxtwitter: no media');

    const first = media.find(m => m.type === 'video' || m.type === 'gif') || media[0];
    const isVideo = first.type === 'video' || first.type === 'gif';
    return {
        title: data?.text ? data.text.slice(0, 80) : 'Twitter/X Média',
        url: first.url,
        thumbnail: first.thumbnail_url || null,
        platform: 'Twitter',
        media_type: isVideo ? 'video' : 'image',
        format: isVideo ? 'mp4' : 'jpg',
        quality: '720p',
        all_media: media.length > 1 ? media.map(m => ({ url: m.url, type: (m.type === 'video' || m.type === 'gif') ? 'video' : 'image' })) : null
    };
}

async function tryFxTwitter(tweetPath) {
    const { data } = await axios.get(`https://api.fxtwitter.com/${tweetPath}`, {
        headers: { 'User-Agent': UA },
        timeout: 12000
    });
    const all = data?.tweet?.media?.all || [];
    if (!all.length) throw new Error('fxtwitter: no media');

    const first = all.find(m => m.type === 'video' || m.type === 'gif') || all[0];
    let bestUrl = first.url;
    if (Array.isArray(first.variants) && first.variants.length > 0) {
        const mp4s = first.variants.filter(v => v.content_type === 'video/mp4' && v.url);
        const capped = mp4s.filter(v => (v.bitrate || 0) <= 2200000);
        const pool = capped.length > 0 ? capped : mp4s;
        pool.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
        if (pool[0]?.url) bestUrl = pool[0].url;
    }

    const isVideo = first.type === 'video' || first.type === 'gif';
    return {
        title: data?.tweet?.text ? data.tweet.text.slice(0, 80) : 'Twitter/X Média',
        url: bestUrl,
        thumbnail: first.thumbnail_url || null,
        platform: 'Twitter',
        media_type: isVideo ? 'video' : 'image',
        format: isVideo ? 'mp4' : 'jpg',
        quality: '720p',
        all_media: null
    };
}

export async function getTwitterData(url) {
    const tweetPath = extractTweetPath(url);
    const methods = [];

    if (tweetPath) {
        methods.push({ name: 'vxtwitter', fn: () => tryVxTwitter(tweetPath) });
        methods.push({ name: 'fxtwitter', fn: () => tryFxTwitter(tweetPath) });
    }

    methods.push({
        name: 'snapsave',
        fn: async () => {
            const snap = await snapsave(url);
            if (!snap?.success || !snap.data?.media?.length) throw new Error('snapsave: no media');
            const m = snap.data.media[0];
            return {
                title: 'Twitter/X Média',
                url: m.url,
                thumbnail: snap.data.thumbnail || null,
                platform: 'Twitter',
                media_type: m.type || 'video',
                format: m.type === 'image' ? 'jpg' : 'mp4',
                quality: '720p',
                all_media: null
            };
        }
    });

    let lastError;
    for (const method of methods) {
        try {
            return await method.fn();
        } catch (e) {
            console.warn(`[Twitter ${method.name} WARN]`, e.message);
            lastError = e;
        }
    }

    throw new Error(`Impossible d'extraire le média Twitter/X : ${lastError?.message}`);
}
