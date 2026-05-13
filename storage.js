const HISTORY_KEY = 'noAdYT_history';
const API_KEY_STORAGE = 'noAdYT_apiKey';
const MAX_HISTORY = 50;

function saveToHistory(id, title, thumbnail) {
    const history = getHistory();
    const existing = history.findIndex(v => v.id === id);
    if (existing !== -1) history.splice(existing, 1);
    history.unshift({ id, title, thumbnail, watchedAt: Date.now() });
    if (history.length > MAX_HISTORY) history.splice(MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function getHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
        return [];
    }
}

function clearHistory() {
    localStorage.removeItem(HISTORY_KEY);
}

function getRecommendations(limit) {
    return getHistory().slice(0, limit || 16);
}

function getStoredApiKey() {
    if (typeof NOADYT_API_KEY !== 'undefined' && NOADYT_API_KEY) return NOADYT_API_KEY;
    return localStorage.getItem(API_KEY_STORAGE) || '';
}

function setStoredApiKey(key) {
    localStorage.setItem(API_KEY_STORAGE, key.trim());
}