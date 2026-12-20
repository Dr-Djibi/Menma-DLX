// ═══════════════════════════════════════════════════════════════════════════════
// OmniDL — Application Client
// ═══════════════════════════════════════════════════════════════════════════════

const API_URL = '/api/download';

// Éléments du DOM
const form = document.getElementById('downloadForm');
const urlInput = document.getElementById('urlInput');
const clearBtn = document.getElementById('clearBtn');
const submitBtn = document.getElementById('submitBtn');
const pasteBtn = document.getElementById('pasteBtn');
const platformHint = document.getElementById('platformHint');

// Contrôles de format et qualité
const btnFormatVideo = document.getElementById('btnFormatVideo');
const btnFormatAudio = document.getElementById('btnFormatAudio');
const formatToggle = document.getElementById('formatToggle');
const qualityWrap = document.getElementById('qualityWrap');
const qualityVideo = document.getElementById('qualityVideo');
const qualityAudio = document.getElementById('qualityAudio');

// Carte de résultats
const resultCard = document.getElementById('resultCard');
const platformBadge = document.getElementById('platformBadge');
const mediaTypeTag = document.getElementById('mediaTypeTag');
const videoTitle = document.getElementById('videoTitle');
const thumbWrap = document.getElementById('thumbWrap');
const downloadLink = document.getElementById('downloadLink');
const downloadBtnText = document.getElementById('downloadBtnText');
const previewLink = document.getElementById('previewLink');
const copyLinkBtn = document.getElementById('copyLinkBtn');
const allMediaContainer = document.getElementById('allMediaContainer');
const allMediaList = document.getElementById('allMediaList');
const errorMsg = document.getElementById('errorMsg');

let currentDownloadUrl = '';
let selectedQuality = 'hd';
let selectedFormat = 'video';

// ── Icônes SVG compactes (cohérentes avec la nouvelle UI) ────────────
const ICONS = {
    check: '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    paste: '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
    copy: '<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    share: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>',
    sun: '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2m-15.66 6.66-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon: '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    alert: '<svg class="size-4 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>',
};

// ── Toast notification shadcn-style ──────────────────────────────────
function showToast(message, variant = 'default') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `shadcn-toast${variant === 'success' ? ' toast-success' : variant === 'error' ? ' toast-error' : ''}`;
    const icon = variant === 'error' ? ICONS.alert : ICONS.check;
    toast.innerHTML = `${icon}<span></span>`;
    toast.querySelector('span').textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(6px)';
        toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
        setTimeout(() => toast.remove(), 200);
    }, 2400);
}

// ── Détection live de la plateforme ──────────────────────────────────
const PLATFORM_ICONS = {
    'youtube.com': { name: 'YouTube', icon: 'YT' },
    'youtu.be': { name: 'YouTube', icon: 'YT' },
    'tiktok.com': { name: 'TikTok', icon: 'TT' },
    'instagram.com': { name: 'Instagram', icon: 'IG' },
    'facebook.com': { name: 'Facebook', icon: 'FB' },
    'fb.watch': { name: 'Facebook', icon: 'FB' },
    'twitter.com': { name: 'X / Twitter', icon: 'X' },
    'x.com': { name: 'X / Twitter', icon: 'X' },
    'pinterest.com': { name: 'Pinterest', icon: 'PIN' },
    'pin.it': { name: 'Pinterest', icon: 'PIN' },
    'spotify.com': { name: 'Spotify', icon: 'SP' },
    'soundcloud.com': { name: 'SoundCloud', icon: 'SC' },
};

function detectPlatformFromUrl(val) {
    const lower = val.toLowerCase();
    for (const [domain, data] of Object.entries(PLATFORM_ICONS)) {
        if (lower.includes(domain)) return data;
    }
    return null;
}

urlInput?.addEventListener('input', () => {
    const val = urlInput.value.trim();
    if (clearBtn) {
        clearBtn.classList.toggle('hidden', val.length === 0);
    }

    const detected = detectPlatformFromUrl(val);
    if (platformHint) {
        if (detected) {
            platformHint.textContent = `${detected.name} détecté`;
            platformHint.classList.add('visible');
        } else {
            platformHint.textContent = '';
            platformHint.classList.remove('visible');
        }
    }

    // Afficher les options de qualité pour YouTube
    if (qualityWrap) {
        if (detected && detected.name === 'YouTube') {
            qualityWrap.classList.add('visible');
        } else {
            qualityWrap.classList.remove('visible');
        }
    }

    // Réinitialiser les cartes
    resultCard?.classList.add('hidden');
    errorMsg?.classList.add('hidden');
});

// ── Bouton effacer le champ ──────────────────────────────────────────
clearBtn?.addEventListener('click', () => {
    urlInput.value = '';
    urlInput.dispatchEvent(new Event('input'));
    urlInput.focus();
});

// ── Bouton coller depuis le presse-papier ────────────────────────────
pasteBtn?.addEventListener('click', async () => {
    try {
        const text = await navigator.clipboard.readText();
        if (text) {
            urlInput.value = text.trim();
            urlInput.dispatchEvent(new Event('input'));
            urlInput.focus();

            pasteBtn.innerHTML = ICONS.check;
            pasteBtn.setAttribute('title', 'Collé !');
            pasteBtn.setAttribute('aria-label', 'Lien collé depuis le presse-papier');
            showToast('Lien collé', 'success');
            setTimeout(() => {
                pasteBtn.innerHTML = ICONS.paste;
                pasteBtn.setAttribute('title', 'Coller depuis le presse-papier');
                pasteBtn.setAttribute('aria-label', 'Coller le lien depuis le presse-papier');
            }, 1500);
        }
    } catch {
        urlInput.focus();
    }
});

// ── Sélecteur de format segmenté (Vidéo / Audio) ─────────────────────
function setFormat(format) {
    selectedFormat = format;
    const isAudio = format === 'audio';

    if (btnFormatVideo) {
        btnFormatVideo.classList.toggle('active', !isAudio);
        btnFormatVideo.setAttribute('aria-checked', !isAudio ? 'true' : 'false');
    }
    if (btnFormatAudio) {
        btnFormatAudio.classList.toggle('active', isAudio);
        btnFormatAudio.setAttribute('aria-checked', isAudio ? 'true' : 'false');
    }
    if (formatToggle) {
        formatToggle.checked = isAudio;
    }

    if (qualityVideo) qualityVideo.classList.toggle('hidden', isAudio);
    if (qualityAudio) qualityAudio.classList.toggle('hidden', !isAudio);

    selectedQuality = isAudio ? '320k' : 'hd';
    document.querySelectorAll('.quality-btn').forEach(b => {
        b.classList.remove('active');
        if (b.dataset.q === selectedQuality) b.classList.add('active');
    });
}

btnFormatVideo?.addEventListener('click', () => setFormat('video'));
btnFormatAudio?.addEventListener('click', () => setFormat('audio'));

// Gestion des boutons de qualité
document.querySelectorAll('.quality-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const group = btn.closest('.quality-group');
        group?.querySelectorAll('.quality-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedQuality = btn.dataset.q || 'hd';
    });
});

// ── Barre de progression ─────────────────────────────────────────────
let progressTimer = null;

function startProgress() {
    const wrap = document.getElementById('progressWrap');
    const bar = document.getElementById('progressBar');
    const label = document.getElementById('progressLabel');

    if (!wrap || !bar || !label) return;

    const pctEl = document.getElementById('progressPct');
    wrap.classList.remove('hidden');
    bar.style.width = '10%';
    if (pctEl) pctEl.textContent = '10%';
    label.textContent = 'Connexion au serveur…';

    const steps = [
        { pct: 30, msg: 'Extraction du flux…', delay: 400 },
        { pct: 60, msg: 'Analyse du média…', delay: 1500 },
        { pct: 85, msg: 'Préparation du fichier…', delay: 3000 },
    ];

    steps.forEach(({ pct, msg, delay }) => {
        setTimeout(() => {
            if (!wrap.classList.contains('hidden')) {
                bar.style.width = pct + '%';
                if (pctEl) pctEl.textContent = pct + '%';
                label.textContent = msg;
            }
        }, delay);
    });
}

function finishProgress(success = true) {
    const wrap = document.getElementById('progressWrap');
    const bar = document.getElementById('progressBar');
    const label = document.getElementById('progressLabel');
    const pctEl = document.getElementById('progressPct');

    if (!wrap || !bar || !label) return;

    bar.style.width = '100%';
    if (pctEl) pctEl.textContent = success ? '100%' : '—';
    label.textContent = success ? 'Média prêt !' : 'Échec de l’extraction';
    setTimeout(() => {
        wrap.classList.add('hidden');
        bar.style.width = '0%';
    }, 1200);
}

// ── Soumission du formulaire ─────────────────────────────────────────
form?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const rawUrl = urlInput.value.trim();
    if (!rawUrl) return;

    resultCard?.classList.add('hidden');
    errorMsg?.classList.add('hidden');
    if (thumbWrap) {
        thumbWrap.innerHTML = '';
        thumbWrap.classList.add('hidden');
    }
    if (allMediaList) allMediaList.innerHTML = '';
    allMediaContainer?.classList.add('hidden');

    const btnText = submitBtn.querySelector('.btn-text');
    const loader = submitBtn.querySelector('.loader');

    btnText?.classList.add('hidden');
    loader?.classList.remove('hidden');
    submitBtn.disabled = true;

    startProgress();

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: rawUrl,
                format: selectedFormat,
                quality: selectedQuality
            })
        });

        let data;
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
            data = await res.json();
        } else {
            const rawText = await res.text();
            data = { success: false, error: rawText || `Erreur serveur (${res.status})` };
        }

        if (!res.ok) {
            finishProgress(false);
            showError(data.error || `Erreur requête (${res.status})`);
            return;
        }

        if (data.success && data.download_url) {
            finishProgress(true);
            incrementCount();
            hideBanner();
            saveHistory(data, rawUrl);

            // Badge plateforme
            const platformInfo = detectPlatformFromUrl(rawUrl) || { name: data.platform || 'Média', icon: 'DL' };
            if (platformBadge) {
                platformBadge.textContent = data.platform || platformInfo.name;
            }

            // Tag de format
            if (mediaTypeTag) {
                mediaTypeTag.textContent = data.format ? data.format.toUpperCase() : (data.media_type === 'audio' ? 'MP3' : 'MP4');
            }

            // Titre du média
            const cleanTitle = (data.title || 'Média').trim();
            if (videoTitle) {
                videoTitle.textContent = cleanTitle;
            }

            // Thumbnail dynamique avec Skeleton loading
            if (data.thumbnail && data.thumbnail !== data.download_url && thumbWrap) {
                thumbWrap.innerHTML = '<div class="skeleton w-full h-[155px]" aria-hidden="true"></div>';
                thumbWrap.classList.remove('hidden');
                const img = document.createElement('img');
                img.className = 'thumb hidden';
                img.alt = `Aperçu de ${cleanTitle}`;
                img.loading = 'lazy';
                img.onload = () => {
                    thumbWrap.querySelector('.skeleton')?.remove();
                    img.classList.remove('hidden');
                };
                img.onerror = () => {
                    thumbWrap.innerHTML = '';
                    thumbWrap.classList.add('hidden');
                };
                img.src = data.thumbnail;
                thumbWrap.appendChild(img);
            }

            // Préparation des URLs de téléchargement et d'aperçu
            currentDownloadUrl = data.download_url;
            const ext = data.media_type === 'audio' ? '.mp3' : (data.media_type === 'image' ? '.jpg' : '.mp4');
            const safeFilename = cleanTitle.replace(/[/\\?%*:|"<>]/g, '-').slice(0, 100) + ext;
            const proxyDownloadUrl = `/api/proxy?url=${encodeURIComponent(data.download_url)}&filename=${encodeURIComponent(safeFilename)}`;

            // Bouton Télécharger (utilise le proxy avec en-têtes d'attachement direct)
            if (downloadLink) {
                downloadLink.href = proxyDownloadUrl;
                downloadLink.download = safeFilename;
                if (downloadBtnText) {
                    downloadBtnText.textContent = data.media_type === 'audio' ? 'Télécharger l\'audio (MP3)' : 'Télécharger le fichier (MP4)';
                }
            }

            // Lien direct d'aperçu
            if (previewLink) {
                previewLink.href = data.download_url;
            }

            // Multi-médias / Carrousel
            if (data.all_media && data.all_media.length > 1 && allMediaList && allMediaContainer) {
                allMediaList.innerHTML = '';
                data.all_media.forEach((m, i) => {
                    const itemExt = m.type === 'image' ? '.jpg' : '.mp4';
                    const itemFilename = `${safeFilename.replace(/\.[^/.]+$/, '')}_${i + 1}${itemExt}`;
                    const itemProxyUrl = `/api/proxy?url=${encodeURIComponent(m.url)}&filename=${encodeURIComponent(itemFilename)}`;

                    const itemBtn = document.createElement('a');
                    itemBtn.href = itemProxyUrl;
                    itemBtn.download = itemFilename;
                    itemBtn.className = 'media-item-btn';
                    itemBtn.textContent = m.type === 'image' ? `Image ${i + 1}` : `Vidéo ${i + 1}`;
                    allMediaList.appendChild(itemBtn);
                });
                allMediaContainer.classList.remove('hidden');
            }

            resultCard?.classList.remove('hidden');
            if (navigator.vibrate) navigator.vibrate(40);
            launchConfetti();
        } else {
            finishProgress(false);
            showError(data.error || 'Erreur lors de l\'extraction du média.');
        }
    } catch (err) {
        finishProgress(false);
        showError('Impossible de contacter le serveur. Vérifie ta connexion ou réessaie.');
    } finally {
        btnText?.classList.remove('hidden');
        loader?.classList.add('hidden');
        submitBtn.disabled = false;
    }
});

// Feedback au clic de téléchargement avec fallback blob si navigation bloquée
downloadLink?.addEventListener('click', async (e) => {
    if (downloadBtnText) {
        const original = downloadBtnText.textContent;
        downloadBtnText.textContent = 'Téléchargement…';
        showToast('Téléchargement lancé', 'success');
        if (navigator.vibrate) navigator.vibrate(30);

        setTimeout(() => {
            downloadBtnText.textContent = original;
        }, 3000);
    }
});

// Bouton copier le lien direct
copyLinkBtn?.addEventListener('click', async () => {
    if (!currentDownloadUrl) return;
    try {
        await navigator.clipboard.writeText(currentDownloadUrl);
        copyLinkBtn.innerHTML = `${ICONS.check}<span>Copié !</span>`;
        showToast('Lien direct copié', 'success');
        setTimeout(() => {
            copyLinkBtn.innerHTML = `${ICONS.copy}<span>Copier lien</span>`;
        }, 2000);
    } catch {
        showError('Impossible d\'accéder au presse-papier.');
    }
});

// Affichage des erreurs
function showError(msg) {
    if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
    if (errorMsg) {
        errorMsg.innerHTML = `${ICONS.alert}<span></span>`;
        errorMsg.querySelector('span').textContent = msg;
        errorMsg.classList.remove('hidden');
    }
    showToast(msg, 'error');
}

// ── Historique des téléchargements (LocalStorage) ────────────────────
function saveHistory(data, originalUrl) {
    if (!data.thumbnail) return;
    let history = JSON.parse(localStorage.getItem('menmaHistory') || '[]');
    history = history.filter(h => h.originalUrl !== originalUrl);
    history.unshift({
        title: data.title || 'Média',
        thumbnail: data.thumbnail,
        platform: data.platform || 'Média',
        originalUrl: originalUrl
    });
    history = history.slice(0, 8);
    localStorage.setItem('menmaHistory', JSON.stringify(history));
    renderHistory();
}

function renderHistory() {
    const historyWrap = document.getElementById('historyWrap');
    const historyGallery = document.getElementById('historyGallery');
    const emptyHint = document.getElementById('emptyHint');
    if (!historyWrap || !historyGallery) return;

    const history = JSON.parse(localStorage.getItem('menmaHistory') || '[]');
    if (history.length === 0) {
        historyWrap.classList.add('hidden');
        emptyHint?.classList.remove('hidden');
        return;
    }

    historyWrap.classList.remove('hidden');
    emptyHint?.classList.add('hidden');
    historyGallery.innerHTML = '';

    history.forEach(item => {
        const card = document.createElement('div');
        card.className = 'history-item';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `Recharger ${item.title} (${item.platform})`);

        const handleSelect = () => {
            urlInput.value = item.originalUrl;
            urlInput.dispatchEvent(new Event('input'));
            form?.dispatchEvent(new Event('submit'));
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        card.onclick = handleSelect;
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelect();
            }
        });

        const platformInfo = detectPlatformFromUrl(item.originalUrl) || { icon: 'DL' };

        card.innerHTML = `
            <div class="history-platform">${platformInfo.icon}</div>
            <img class="history-thumb" src="${item.thumbnail}" alt="Aperçu de ${item.title}">
            <div class="history-title">${item.title}</div>
        `;

        historyGallery.appendChild(card);
    });
}

document.getElementById('clearHistoryBtn')?.addEventListener('click', () => {
    localStorage.removeItem('menmaHistory');
    renderHistory();
});

// ── Thème Clair / Sombre ─────────────────────────────────────────────
const themeToggle = document.getElementById('themeToggle');
const metaThemeColor = document.getElementById('metaThemeColor');
const savedTheme = localStorage.getItem('menmaTheme');
if (savedTheme === 'light') {
    document.body.classList.add('light-mode');
    if (themeToggle) themeToggle.innerHTML = ICONS.moon;
    if (metaThemeColor) metaThemeColor.setAttribute('content', '#f4f4f5');
}

themeToggle?.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light-mode');
    if (themeToggle) themeToggle.innerHTML = isLight ? ICONS.moon : ICONS.sun;
    if (metaThemeColor) metaThemeColor.setAttribute('content', isLight ? '#f4f4f5' : '#09090b');
    localStorage.setItem('menmaTheme', isLight ? 'light' : 'dark');
    if (navigator.vibrate) navigator.vibrate(25);
});

// ── Compteur de téléchargements ──────────────────────────────────────
function getCount() {
    return parseInt(localStorage.getItem('menmaCount') || '0', 10);
}
function incrementCount() {
    const c = getCount() + 1;
    localStorage.setItem('menmaCount', c);
    updateCountDisplay(c);
}
function updateCountDisplay(c) {
    const el = document.getElementById('dlCount');
    if (el) el.textContent = c.toLocaleString('fr-FR');
}

// ── Bannière presse-papier intelligente ──────────────────────────────
let bannerUrl = '';
const clipboardBanner = document.getElementById('clipboardBanner');
const clipboardBannerText = document.getElementById('clipboardBannerText');
const clipboardBannerBtn = document.getElementById('clipboardBannerBtn');
const clipboardBannerClose = document.getElementById('clipboardBannerClose');

async function checkClipboardForUrl() {
    if (urlInput && urlInput.value.trim()) return;
    try {
        const text = await navigator.clipboard.readText();
        if (!text) return;
        const match = text.match(/(https?:\/\/[^\s]+)/);
        if (!match) return;
        const url = match[0];

        const detected = detectPlatformFromUrl(url);
        if (!detected) return;

        bannerUrl = url;
        if (clipboardBannerText) {
            clipboardBannerText.textContent = `${detected.name} détecté`;
        }
        clipboardBanner?.classList.remove('hidden');
        setTimeout(() => clipboardBanner?.classList.add('visible'), 20);

        setTimeout(() => hideBanner(), 8000);
    } catch {}
}

function hideBanner() {
    clipboardBanner?.classList.remove('visible');
    setTimeout(() => clipboardBanner?.classList.add('hidden'), 300);
}

clipboardBannerBtn?.addEventListener('click', () => {
    if (bannerUrl && urlInput && form) {
        urlInput.value = bannerUrl;
        urlInput.dispatchEvent(new Event('input'));
        form.dispatchEvent(new Event('submit'));
        hideBanner();
    }
});
clipboardBannerClose?.addEventListener('click', hideBanner);

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkClipboardForUrl();
});

// ── Bouton Partager ──────────────────────────────────────────────────
document.getElementById('shareAppBtn')?.addEventListener('click', async () => {
    const shareData = {
        title: 'Menma DLX — Téléchargeur Média',
        text: 'Télécharge tes vidéos TikTok, YouTube, Instagram en haute qualité en 1 clic.',
        url: window.location.origin
    };
    try {
        if (navigator.share) {
            await navigator.share(shareData);
        } else {
            await navigator.clipboard.writeText(shareData.url);
            const btn = document.getElementById('shareAppBtn');
            if (btn) {
                btn.innerHTML = ICONS.check;
                showToast('Lien de l’application copié', 'success');
                setTimeout(() => { btn.innerHTML = ICONS.share; }, 2000);
            }
        }
    } catch {}
    if (navigator.vibrate) navigator.vibrate(25);
});

// ── Effet Confettis ──────────────────────────────────────────────────
function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#10b981', '#14b8a6', '#34d399', '#2dd4bf', '#fafafa'];
    const particles = Array.from({ length: 70 }, () => ({
        x: Math.random() * canvas.width,
        y: -10,
        r: Math.random() * 6 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        speed: Math.random() * 3 + 2,
        drift: (Math.random() - 0.5) * 2,
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 5
    }));

    let frame;
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let alive = false;
        particles.forEach(p => {
            p.y += p.speed;
            p.x += p.drift;
            p.rotation += p.rotSpeed;
            if (p.y < canvas.height + 20) alive = true;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6);
            ctx.restore();
        });
        if (alive) frame = requestAnimationFrame(draw);
        else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (frame) cancelAnimationFrame(frame);
    draw();
}

// ── Initialisation au chargement ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    updateCountDisplay(getCount());
    renderHistory();
    setTimeout(checkClipboardForUrl, 600);

    // Support Share Target URL
    const params = new URLSearchParams(window.location.search);
    const sharedUrl = params.get('url') || params.get('text');
    if (sharedUrl && /https?:\/\//.test(sharedUrl)) {
        const urlMatch = sharedUrl.match(/(https?:\/\/[^\s]+)/);
        if (urlMatch && urlInput && form) {
            urlInput.value = urlMatch[0];
            urlInput.dispatchEvent(new Event('input'));
            setTimeout(() => form.dispatchEvent(new Event('submit')), 300);
        }
    }
});
