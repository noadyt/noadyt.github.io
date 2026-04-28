function parseDurationToSeconds(iso) {
    if (!iso) return 0;
    const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;
    return (parseInt(match[1] || 0) * 3600) +
           (parseInt(match[2] || 0) * 60) +
           parseInt(match[3] || 0);
}

function formatDuration(iso) {
    const total = parseDurationToSeconds(iso);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
        return h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }
    return m + ':' + String(s).padStart(2, '0');
}

function formatViewCount(num) {
    if (!num) return '0 views';
    const n = parseInt(num);
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B views';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M views';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K views';
    return n.toLocaleString() + ' views';
}

function formatLikeCount(num) {
    if (!num) return '0';
    const n = parseInt(num);
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return n.toLocaleString();
}

function timeAgo(iso) {
    if (!iso) return '';
    const diff = Date.now() - new Date(iso).getTime();
    const days = Math.floor(diff / 86400000);
    if (days < 1) return 'Today';
    if (days < 7) return days + (days === 1 ? ' day ago' : ' days ago');
    if (days < 30) {
        const w = Math.floor(days / 7);
        return w + (w === 1 ? ' week ago' : ' weeks ago');
    }
    if (days < 365) {
        const mo = Math.floor(days / 30);
        return mo + (mo === 1 ? ' month ago' : ' months ago');
    }
    const yr = Math.floor(days / 365);
    return yr + (yr === 1 ? ' year ago' : ' years ago');
}

async function searchVideos(query) {
    const apiKey = getStoredApiKey();
    if (!apiKey) return { error: 'NO_KEY' };

    try {
        const searchRes = await fetch(
            'https://www.googleapis.com/youtube/v3/search' +
            '?part=snippet&type=video&videoEmbeddable=true&maxResults=24' +
            '&q=' + encodeURIComponent(query) +
            '&key=' + apiKey
        );
        const searchData = await searchRes.json();

        if (searchData.error) return { error: searchData.error.message };
        if (!searchData.items || searchData.items.length === 0) return { videos: [] };

        const ids = searchData.items.map(function(i) { return i.id.videoId; }).join(',');

        const detailsRes = await fetch(
            'https://www.googleapis.com/youtube/v3/videos' +
            '?part=contentDetails,statistics,snippet&id=' + ids +
            '&key=' + apiKey
        );
        const detailsData = await detailsRes.json();

        if (detailsData.error) return { error: detailsData.error.message };

        const videos = detailsData.items
            .filter(function(v) {
                return parseDurationToSeconds(v.contentDetails.duration) >= 120;
            })
            .map(function(v) {
                const thumb = v.snippet.thumbnails;
                return {
                    id: v.id,
                    title: v.snippet.title,
                    channelTitle: v.snippet.channelTitle,
                    thumbnail: (thumb.high || thumb.medium || thumb.default || {}).url || '',
                    publishedAt: v.snippet.publishedAt,
                    viewCount: v.statistics && v.statistics.viewCount ? v.statistics.viewCount : '0',
                    duration: v.contentDetails.duration,
                    durationFormatted: formatDuration(v.contentDetails.duration)
                };
            });

        return { videos: videos };
    } catch (err) {
        return { error: err.message };
    }
}

async function getVideoDetails(id) {
    const apiKey = getStoredApiKey();
    if (!apiKey) return { error: 'NO_KEY' };

    try {
        const res = await fetch(
            'https://www.googleapis.com/youtube/v3/videos' +
            '?part=snippet,statistics,contentDetails&id=' + id +
            '&key=' + apiKey
        );
        const data = await res.json();

        if (data.error) return { error: data.error.message };
        if (!data.items || data.items.length === 0) return { error: 'NOT_FOUND' };

        const v = data.items[0];
        const thumb = v.snippet.thumbnails;
        return {
            id: v.id,
            title: v.snippet.title,
            channelTitle: v.snippet.channelTitle,
            description: v.snippet.description || '',
            publishedAt: v.snippet.publishedAt,
            viewCount: v.statistics && v.statistics.viewCount ? v.statistics.viewCount : '0',
            likeCount: v.statistics && v.statistics.likeCount ? v.statistics.likeCount : null,
            thumbnail: (thumb.maxres || thumb.high || thumb.medium || {}).url || ''
        };
    } catch (err) {
        return { error: err.message };
    }
}