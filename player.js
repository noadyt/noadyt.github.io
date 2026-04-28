function getUrlParams() {
    var params = new URLSearchParams(window.location.search);
    return { id: params.get('id'), t: params.get('t') };
}

function buildEmbedUrl(id, t) {
    var url = 'https://www.youtube.com/embed/' + id +
        '?autoplay=1&modestbranding=1&rel=0&iv_load_policy=3';
    if (t) url += '&start=' + encodeURIComponent(t);
    return url;
}

function showToast(msg) {
    var toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('visible');
    setTimeout(function() { toast.classList.remove('visible'); }, 2500);
}

function togglePresentationMode() {
    var active = document.body.classList.toggle('presentation-mode');
    var btn = document.getElementById('presentation-btn');
    if (!btn) return;
    if (active) {
        btn.classList.add('active');
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg> Exit Focus';
    } else {
        btn.classList.remove('active');
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg> Focus Mode';
    }
}

function showMetaState(stateId) {
    var ids = ['meta-loading', 'meta-no-key', 'meta-error', 'meta-content'];
    ids.forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('visible');
    });
    var target = document.getElementById(stateId);
    if (target) target.classList.add('visible');
}

function renderMetadata(details) {
    document.title = details.title + ' \u2014 NoAdYT';

    var titleEl = document.getElementById('video-title');
    if (titleEl) titleEl.textContent = details.title;

    var channelEl = document.getElementById('channel-name');
    if (channelEl) channelEl.textContent = details.channelTitle;

    var viewEl = document.getElementById('view-count');
    if (viewEl) viewEl.textContent = formatViewCount(details.viewCount);

    var likeEl = document.getElementById('like-count');
    if (likeEl) {
        if (details.likeCount !== null) {
            likeEl.textContent = formatLikeCount(details.likeCount) + ' likes';
        } else {
            likeEl.textContent = 'Likes hidden';
        }
    }

    var dateEl = document.getElementById('publish-date');
    if (dateEl) dateEl.textContent = timeAgo(details.publishedAt);

    var descText = document.getElementById('description-text');
    if (descText) descText.textContent = details.description || 'No description available.';

    showMetaState('meta-content');
}

async function initPlayer() {
    var params = getUrlParams();
    var id = params.id;
    var t = params.t;

    if (!id) {
        window.location.href = 'index.html';
        return;
    }

    var iframe = document.getElementById('player-iframe');
    if (iframe) iframe.src = buildEmbedUrl(id, t);

    var apiKey = getStoredApiKey();
    if (!apiKey) {
        showMetaState('meta-no-key');
        return;
    }

    showMetaState('meta-loading');

    var details = await getVideoDetails(id);

    if (details.error === 'NO_KEY') {
        showMetaState('meta-no-key');
        return;
    }

    if (details.error) {
        var errMsg = document.getElementById('meta-error-msg');
        if (errMsg) errMsg.textContent = details.error;
        showMetaState('meta-error');
        return;
    }

    saveToHistory(id, details.title, details.thumbnail);
    renderMetadata(details);
}

function bindPlayerEvents() {
    var shareBtn = document.getElementById('share-btn');
    if (shareBtn) {
        shareBtn.addEventListener('click', function() {
            if (navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href).then(function() {
                    showToast('Link copied to clipboard!');
                });
            } else {
                var ta = document.createElement('textarea');
                ta.value = window.location.href;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                showToast('Link copied!');
            }
        });
    }

    var descToggle = document.getElementById('desc-toggle');
    var descText = document.getElementById('description-text');
    if (descToggle && descText) {
        descToggle.addEventListener('click', function() {
            var expanded = descText.classList.toggle('expanded');
            descToggle.textContent = expanded ? 'Show less \u25b2' : 'Show more \u25bc';
        });
    }

    var presentBtn = document.getElementById('presentation-btn');
    if (presentBtn) {
        presentBtn.addEventListener('click', togglePresentationMode);
    }

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && document.body.classList.contains('presentation-mode')) {
            togglePresentationMode();
        }
        if (e.key === 'f' || e.key === 'F') {
            if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
                togglePresentationMode();
            }
        }
    });

    var backBtn = document.getElementById('back-home');
    if (backBtn) {
        backBtn.addEventListener('click', function() {
            if (document.referrer && document.referrer.includes(window.location.hostname)) {
                history.back();
            } else {
                window.location.href = 'index.html';
            }
        });
    }

    var saveKeyBtn = document.getElementById('watch-save-key-btn');
    if (saveKeyBtn) {
        saveKeyBtn.addEventListener('click', function() {
            var input = document.getElementById('watch-api-input');
            if (!input) return;
            var key = input.value.trim();
            if (key) {
                setStoredApiKey(key);
                initPlayer();
            }
        });
    }

    var watchApiInput = document.getElementById('watch-api-input');
    if (watchApiInput) {
        watchApiInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                var btn = document.getElementById('watch-save-key-btn');
                if (btn) btn.click();
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', function() {
    initPlayer();
    bindPlayerEvents();
});