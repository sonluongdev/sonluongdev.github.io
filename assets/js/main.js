/**
 * SLS Game Studio - Main Script
 * Handles UI interactions, game rendering, modal views, and live store sync.
 */

// ==========================================================================
// FEATURED GAME CONFIGURATION (Customize IDs here)
// ==========================================================================
const CONFIG = {
    // 1. Game displayed in the Hero Spotlight Card (top right banner):
    // Choose from studio app IDs:
    // - 'com.slsgame.screwpuzzle.game'    (Screw Master Relaxing)
    // - 'com.slsgame.arrowoutpoint.game'  (Arrow Point - Game Puzzle)
    // - 'com.slsgame.wordsearch.game'     (Word Search - Game Puzzle)
    // - 'com.slsgame.relaxingpuzzle'      (Relaxing Puzzle)
    spotlightGameId: 'com.slsgame.arrowoutpoint.game',

    // Badge label on the Spotlight card (e.g., 'HOT IN STORE', 'TOP TRENDING', 'NEW RELEASE')
    spotlightBadgeText: 'HOT IN STORE',

    // 2. Games and order displayed in the "OUR HIT GAMES" section:
    featuredGameIds: [
        'com.slsgame.screwpuzzle.game',
        'com.slsgame.arrowoutpoint.game',
        'com.slsgame.wordsearch.game',
        'com.slsgame.relaxingpuzzle'
    ]
};

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Mobile Menu Drawer Toggle
    const mobileToggle = document.getElementById('mobileToggle');
    const navMenu = document.getElementById('navMenu');
    if (mobileToggle && navMenu) {
        mobileToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            navMenu.classList.toggle('active');
        });

        // Close menu when clicking any nav link
        navMenu.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => navMenu.classList.remove('active'));
        });

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!navMenu.contains(e.target) && !mobileToggle.contains(e.target)) {
                navMenu.classList.remove('active');
            }
        });
    }

    // 2. Load game data via Store Loader
    await initStore();

    // 3. Live Store Sync Button
    const btnSync = document.getElementById('btnSync');
    if (btnSync) {
        btnSync.addEventListener('click', async () => {
            btnSync.classList.add('spinning');
            btnSync.title = 'Syncing from Google Play...';
            try {
                const result = await window.SLSStore.syncStore();
                renderAll(result.games);
            } catch (err) {
                console.error('Store sync error:', err);
            } finally {
                setTimeout(() => {
                    btnSync.classList.remove('spinning');
                    btnSync.title = 'Sync with Google Play Store';
                }, 800);
            }
        });
    }

    // 4. Initialize Game Detail Modal
    setupModal();
});

let allGamesData = [];

async function initStore() {
    try {
        const { games } = await window.SLSStore.loadGames();
        allGamesData = games;
        renderAll(games);
    } catch (err) {
        console.error('Failed to load games list:', err);
    }
}

function renderAll(games) {
    if (!games || games.length === 0) return;

    renderHeroSpotlight(games);
    renderFeaturedGames(games);
    renderGamesGrid(games);
    setupFilterTabs(games);
}

// 1. Render Hero Spotlight (Top featured title)
function renderHeroSpotlight(games) {
    const spotlightContainer = document.getElementById('heroSpotlight');
    if (!spotlightContainer) return;

    // Priority:
    // 1. Game with "spotlight": true in games.json
    // 2. Game matching CONFIG.spotlightGameId
    // 3. First game in the list
    const topGame = games.find(g => g.spotlight === true) 
                 || games.find(g => g.id === CONFIG.spotlightGameId) 
                 || games.find(g => g.id.includes('arrowoutpoint')) 
                 || games[0];
    if (!topGame) return;

    const badgeText = topGame.spotlightBadge || CONFIG.spotlightBadgeText || 'HOT IN STORE';

    spotlightContainer.innerHTML = `
        <div class="spotlight-card">
            <span class="spotlight-badge">${badgeText}</span>
            <div class="spotlight-header">
                <img src="${topGame.icon}" alt="${topGame.title}" class="spotlight-icon">
                <div class="spotlight-header-text">
                    <h3 class="spotlight-title">${topGame.title}</h3>
                    <div class="spotlight-category">${topGame.category}</div>
                    <div class="spotlight-meta">
                        <span class="rating-stars">★ ${topGame.rating}</span>
                        <span>•</span>
                        <span>${topGame.downloads} Downloads</span>
                    </div>
                </div>
            </div>
            <div class="spotlight-preview">
                <img src="${topGame.featureGraphic || topGame.screenshots[0]}" alt="${topGame.title} preview">
            </div>
            <div class="spotlight-footer">
                <button class="btn-outline btn-detail-trigger" data-game-id="${topGame.id}">View Details</button>
                <a href="${topGame.storeUrl}" target="_blank" rel="noopener noreferrer" class="btn-store">
                    <span>Google Play</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M3 20.5v-17c0-.83.94-1.3 1.6-.8l14 8.5c.67.4.67 1.37 0 1.77l-14 8.5c-.66.5-1.6.03-1.6-.8z"/>
                    </svg>
                </a>
            </div>
        </div>
    `;

    spotlightContainer.querySelector('.btn-detail-trigger').addEventListener('click', () => {
        openModal(topGame);
    });
}

// 2. Render Featured / Hit Games Cards
function renderFeaturedGames(games) {
    const container = document.getElementById('featuredGrid');
    if (!container) return;

    let displayGames = [];
    if (CONFIG.featuredGameIds && CONFIG.featuredGameIds.length > 0) {
        displayGames = CONFIG.featuredGameIds
            .map(id => games.find(g => g.id === id))
            .filter(Boolean);
    }
    if (displayGames.length === 0) {
        displayGames = games;
    }

    container.innerHTML = displayGames.map(game => `
        <div class="hit-card">
            <div class="hit-card-banner">
                <img src="${game.featureGraphic || game.screenshots[0]}" alt="${game.title}" loading="lazy">
            </div>
            <div class="hit-card-body">
                <div class="hit-card-header">
                    <img src="${game.icon}" alt="${game.title}" class="hit-card-icon">
                    <div class="hit-card-info">
                        <h3 class="hit-card-title">${game.title}</h3>
                        <span class="hit-card-category">${game.category}</span>
                    </div>
                </div>
                <p class="hit-card-desc">${game.shortDesc}</p>
                <div class="hit-card-footer">
                    <div class="rating-stars">★ ${game.rating} <span style="color:var(--text-muted);font-weight:normal;margin-left:6px;">(${game.downloads})</span></div>
                    <div class="hit-card-actions">
                        <button class="btn-outline btn-detail-trigger" data-game-id="${game.id}">Details</button>
                        <a href="${game.storeUrl}" target="_blank" rel="noopener noreferrer" class="btn-store">Install</a>
                    </div>
                </div>
            </div>
        </div>
    `).join('');

    container.querySelectorAll('.btn-detail-trigger').forEach(btn => {
        btn.addEventListener('click', () => {
            const game = games.find(g => g.id === btn.dataset.gameId);
            if (game) openModal(game);
        });
    });
}

// 3. Render All Games Grid
function renderGamesGrid(games) {
    const container = document.getElementById('allGamesGrid');
    if (!container) return;

    container.innerHTML = games.map(game => `
        <div class="game-card" data-game-id="${game.id}">
            <div class="game-card-top">
                <img src="${game.icon}" alt="${game.title}" class="game-card-icon" loading="lazy">
                <span class="game-card-badge">${game.badge || 'GAME'}</span>
            </div>
            <h4 class="game-card-title" title="${game.title}">${game.title}</h4>
            <div class="game-card-category">${game.category}</div>
            <div class="game-card-meta">
                <span class="rating-stars">★ ${game.rating}</span>
                <span>•</span>
                <span>${game.downloads}</span>
            </div>
            <button class="game-card-btn">View Details</button>
        </div>
    `).join('');

    container.querySelectorAll('.game-card').forEach(card => {
        card.addEventListener('click', () => {
            const game = games.find(g => g.id === card.dataset.gameId);
            if (game) openModal(game);
        });
    });
}

// 4. Setup Filter Tabs
function setupFilterTabs(games) {
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filter = btn.dataset.filter;
            if (filter === 'all') {
                renderGamesGrid(games);
            } else {
                const filtered = games.filter(g => {
                    const cat = (g.category || '').toLowerCase();
                    const title = (g.title || '').toLowerCase();
                    return cat.includes(filter) || title.includes(filter);
                });
                renderGamesGrid(filtered);
            }
        });
    });
}

// 5. Setup Game Detail Modal
function setupModal() {
    const overlay = document.getElementById('gameModal');
    const closeBtn = document.getElementById('modalClose');

    if (!overlay) return;

    const closeModal = () => {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && overlay.classList.contains('active')) {
            closeModal();
        }
    });
}

function openModal(game) {
    const overlay = document.getElementById('gameModal');
    if (!overlay || !game) return;

    document.getElementById('modalIcon').src = game.icon;
    document.getElementById('modalTitle').textContent = game.title;
    document.getElementById('modalCategory').textContent = game.category;
    document.getElementById('modalRating').textContent = `★ ${game.rating}`;
    document.getElementById('modalDownloads').textContent = `${game.downloads} Downloads`;
    document.getElementById('modalStoreBtn').href = game.storeUrl;

    // Screenshots
    const screensContainer = document.getElementById('modalScreenshots');
    if (screensContainer) {
        if (game.screenshots && game.screenshots.length > 0) {
            screensContainer.innerHTML = game.screenshots.map(src => `
                <img src="${src}" alt="Screenshot ${game.title}" class="screenshot-thumb" loading="lazy">
            `).join('');
            document.getElementById('modalScreenshotsSection').style.display = 'block';
        } else {
            document.getElementById('modalScreenshotsSection').style.display = 'none';
        }
    }

    // Description
    const descEl = document.getElementById('modalDesc');
    if (descEl) {
        descEl.textContent = game.fullDesc || game.shortDesc;
    }

    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}
