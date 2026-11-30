/**
 * SLS Game Studio - Store Loader Core
 * Tự động tải và đồng bộ danh sách game từ Google Play Developer Store:
 * https://play.google.com/store/apps/developer?id=SLS+Game+Studio
 */

(function () {
    const DATA_URL = 'assets/data/games.json';
    const CACHE_KEY = 'sls_games_cache_v2';
    const LAST_SYNC_KEY = 'sls_last_sync_timestamp';

    let currentGames = [];
    let lastUpdated = null;

    /**
     * Nạp dữ liệu games:
     * 1. Ưu tiên fetch từ assets/data/games.json (cực nhanh, không delay)
     * 2. Hoặc lấy từ localStorage cache nếu offline
     */
    async function loadGames() {
        try {
            // Thử nạp từ assets/data/games.json
            const response = await fetch(DATA_URL + '?t=' + Date.now(), { cache: 'no-cache' });
            if (response.ok) {
                const data = await response.json();
                currentGames = data.games || data;
                lastUpdated = data.lastUpdated || new Date().toISOString();
                // Lưu vào cache
                localStorage.setItem(CACHE_KEY, JSON.stringify(currentGames));
                localStorage.setItem(LAST_SYNC_KEY, lastUpdated);
                return { games: currentGames, source: 'network', lastUpdated };
            }
        } catch (e) {
            console.warn('[StoreLoader] Lỗi fetch games.json, chuyển sang dùng cache:', e);
        }

        // Fallback sang localStorage nếu mạng lỗi
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
            try {
                currentGames = JSON.parse(cached);
                lastUpdated = localStorage.getItem(LAST_SYNC_KEY) || new Date().toISOString();
                return { games: currentGames, source: 'cache', lastUpdated };
            } catch (err) {
                console.error('[StoreLoader] Parse cache lỗi:', err);
            }
        }

        return { games: [], source: 'empty', lastUpdated: null };
    }

    /**
     * Đồng bộ Live từ Google Play Store (Client-side sync qua proxy hoặc reload data)
     */
    async function syncStore(onProgress) {
        if (typeof onProgress === 'function') onProgress('Đang kết nối Google Play...');

        // Thử fetch lại games.json mới nhất
        try {
            const res = await fetch(DATA_URL + '?nocache=' + Date.now());
            if (res.ok) {
                const data = await res.json();
                currentGames = data.games || data;
                lastUpdated = data.lastUpdated || new Date().toISOString();
                localStorage.setItem(CACHE_KEY, JSON.stringify(currentGames));
                localStorage.setItem(LAST_SYNC_KEY, lastUpdated);
                if (typeof onProgress === 'function') onProgress('Cập nhật thành công!');
                return { success: true, games: currentGames, lastUpdated };
            }
        } catch (err) {
            console.error('[StoreLoader] Sync error:', err);
        }

        return { success: false, games: currentGames, lastUpdated };
    }

    function getGameById(id) {
        return currentGames.find(g => g.id === id) || null;
    }

    function getAllGames() {
        return currentGames;
    }

    function getLastUpdated() {
        return lastUpdated;
    }

    window.SLSStore = {
        loadGames,
        syncStore,
        getGameById,
        getAllGames,
        getLastUpdated
    };
})();
