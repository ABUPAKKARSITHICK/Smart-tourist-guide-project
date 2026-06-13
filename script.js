// script.js
const API_BASE = "http://localhost:3000";

// Persist User State across pages
let currentUserId = localStorage.getItem('currentUserId');
let currentUserName = localStorage.getItem('currentUserName');
let currentUserEmail = localStorage.getItem('currentUserEmail');
let currentSafetyScore = localStorage.getItem('currentSafetyScore') || 100;
let currentStatus = localStorage.getItem('currentStatus') || 'Safe';

// Redirect to login if not logged in (except on login page itself)
if (!currentUserId && !window.location.pathname.includes('login.html')) {
    window.location.href = 'login.html';
}

// ─── Utility: Show Alert ──────────────────────────────────────────────────────
// Looks up alertContainer locally each call — safe on any page
function showAlert(message, type = 'success') {
    const alertContainer = document.getElementById('alert-container');
    if (!alertContainer) return;

    const alertEl = document.createElement('div');
    alertEl.className = `alert ${type}`;

    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error')   icon = 'circle-exclamation';
    if (type === 'warning') icon = 'triangle-exclamation';

    alertEl.innerHTML = `<i class="fa-solid fa-${icon}"></i> ${message}`;
    alertContainer.appendChild(alertEl);

    setTimeout(() => {
        alertEl.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => alertEl.remove(), 300);
    }, 3000);
}

// ─── Utility: Update Dashboard Safety UI ─────────────────────────────────────
function updateDashboardUI(score, status) {
    const progressCircle = document.getElementById('safety-progress');
    const scoreText      = document.getElementById('safety-score');
    const statusText     = document.getElementById('tourist-status-text');

    if (!progressCircle || !scoreText || !statusText) return;

    scoreText.textContent  = `${score}%`;
    statusText.textContent = `Status: ${status}`;

    let color = 'var(--success)';
    if (status === 'RISK' || score < 50) color = '#ffa502';
    if (status === 'SOS')               color = 'var(--danger)';

    progressCircle.style.background = `conic-gradient(${color} ${score}%, #333 0)`;
    statusText.style.color = color;
}

// ─── Utility: Fetch Items (hotels / food / destinations) ──────────────────────
async function fetchItems(endpoint, containerId, renderer) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = '<div class="loader">Loading...</div>';

    try {
        const res = await fetch(`${API_BASE}${endpoint}`);
        if (!res.ok) throw new Error(`Server returned status ${res.status}`);

        const data = await res.json();
        container.innerHTML = '';

        if (data.length === 0) {
            container.innerHTML = '<p style="text-align:center;">No items found.</p>';
            return;
        }

        data.forEach(item => {
            const card = document.createElement('div');
            card.className = 'glass-card item-card';
            card.innerHTML = renderer(item);
            
            // Add click navigation
            card.style.cursor = 'pointer';
            card.addEventListener('click', () => {
                localStorage.setItem('selectedItem', JSON.stringify(item));
                if (endpoint.includes('hotel')) window.location.href = 'hotel-detail.html';
                else if (endpoint.includes('food')) window.location.href = 'food-detail.html';
                else if (endpoint.includes('dest')) window.location.href = 'dest-detail.html';
            });

            container.appendChild(card);
        });
    } catch (err) {
        console.error(`Error fetching ${endpoint}:`, err);
        container.innerHTML = `
            <div class="loader error" style="color: var(--danger);">
                <i class="fa-solid fa-triangle-exclamation"></i>
                Failed to load data. Make sure backend is running on ${API_BASE}
            </div>`;
    }
}

// ─── Utility: Fetch Dashboard / Admin Table ───────────────────────────────────
async function fetchDashboard() {
    const tbody       = document.getElementById('admin-table-body');
    const statTourists = document.getElementById('stat-tourists');

    if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="text-center">Loading...</td></tr>';

    try {
        const res = await fetch(`${API_BASE}/api/tourists`);
        if (!res.ok) throw new Error(`Server returned status ${res.status}`);

        const data = await res.json();

        if (data.length === 0) {
            if (tbody)        tbody.innerHTML      = '<tr><td colspan="5" style="text-align:center;">No tourists registered yet.</td></tr>';
            if (statTourists) statTourists.textContent = '0';
            return;
        }

        if (statTourists) statTourists.textContent = data.length;

        if (tbody) {
            tbody.innerHTML = '';
            data.forEach(user => {
                const statusClass = `status-${user.status.toLowerCase()}`;
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>#${user.user_id}</td>
                    <td><strong>${user.name}</strong></td>
                    <td>${user.location}</td>
                    <td>${user.safety_score}%</td>
                    <td><span class="status-badge ${statusClass}">${user.status}</span></td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch (err) {
        console.error('Error fetching dashboard/tourists:', err);
        if (tbody) tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color: var(--danger);">Failed to load dashboard. Make sure backend is running on ' + API_BASE + '.</td></tr>';
    }
}

// ─── Card Renderers ───────────────────────────────────────────────────────────
const renderHotelCard = (item) => {
    const amenitiesHTML = (item.amenities || []).map(a => `<span class="tag">${a}</span>`).join('');
    
    // Convert price to INR (₹)
    const priceNum = parseInt((item.price || '0').replace(/[^0-9]/g, ''));
    const priceINR = (priceNum * 83).toLocaleString('en-IN');
    const priceDisplay = '₹' + priceINR + '/night';

    return `
    <div class="card-image-wrapper">
        <img src="${item.image}" alt="${item.name}" class="card-image"
             onerror="this.src='https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600&q=80'" />
        <span class="card-badge price-badge">${priceDisplay}</span>
    </div>
    <div class="card-body">
        <h3>${item.name}</h3>
        <p class="card-location"><i class="fa-solid fa-location-dot"></i> ${item.location || ''}</p>
        <p class="card-description">${item.description || ''}</p>
        <div class="card-tags">${amenitiesHTML}</div>
        <div class="item-details">
            <span class="rating"><i class="fa-solid fa-star"></i> ${item.rating} / 5.0</span>
            <button class="btn btn-secondary btn-sm"><i class="fa-solid fa-bookmark"></i> Save</button>
        </div>
    </div>`;
};

const renderFoodCard = (item) => {
    const priceLabel = (item.price || '$').replace(/\$/g, '₹');
    return `
    <div class="card-image-wrapper">
        <img src="${item.image}" alt="${item.name}" class="card-image"
             onerror="this.src='https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80'" />
        <span class="card-badge cuisine-badge">${item.cuisine}</span>
    </div>
    <div class="card-body">
        <h3>${item.name}</h3>
        <p class="card-location"><i class="fa-solid fa-location-dot"></i> ${item.location || ''}</p>
        <p class="card-description">${item.description || ''}</p>
        <p class="card-specialty"><i class="fa-solid fa-fire gold-text"></i> <em>${item.specialty || ''}</em></p>
        <div class="item-details">
            <span class="rating"><i class="fa-solid fa-star"></i> ${item.rating} / 5.0</span>
            <span class="price-range">${priceLabel}</span>
        </div>
    </div>`;
};

const renderDestCard = (item) => {
    const statusColor = item.status === 'Safe'    ? 'var(--success)'
                      : item.status === 'Caution' ? '#ffa502'
                      :                             'var(--danger)';
    const statusIcon  = item.status === 'Safe'    ? 'circle-check'
                      : item.status === 'Caution' ? 'triangle-exclamation'
                      :                             'circle-xmark';
    return `
    <div class="card-image-wrapper">
        <img src="${item.image}" alt="${item.name}" class="card-image"
             onerror="this.src='https://images.unsplash.com/photo-1548013146-72479768bada?w=600&q=80'" />
        <span class="card-badge category-badge">${item.category || ''}</span>
    </div>
    <div class="card-body">
        <h3>${item.name}</h3>
        <p class="card-location"><i class="fa-solid fa-clock"></i> ${item.visitHours || ''}</p>
        <p class="card-description">${item.description || ''}</p>
        <div class="item-details">
            <span style="color:${statusColor}"><i class="fa-solid fa-${statusIcon}"></i> ${item.status}</span>
            <span class="crowd-tag"><i class="fa-solid fa-users"></i> ${item.crowd} Crowd</span>
        </div>
    </div>`;
};

// ─── DOM-Ready: wire up everything once the DOM is fully loaded ───────────────
document.addEventListener('DOMContentLoaded', () => {

    // ── Sidebar toggle ───────────────────────────────────────────────────────
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar    = document.querySelector('.sidebar');
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
    }

    // ── Update nav display name & Initials ──────────────────────────────────
    const currentUserDisplay = document.getElementById('current-user-display');
    const userProfileIcon = document.querySelector('.user-profile i');
    const userProfile = document.querySelector('.user-profile');

    if (currentUserName && currentUserDisplay) {
        currentUserDisplay.textContent = currentUserName;
        
        // Show initials or photo
        if (userProfileIcon) {
            const photo = localStorage.getItem('profilePhoto');
            if (photo) {
                userProfileIcon.outerHTML = `<img src="${photo}" style="width:32px; height:32px; border-radius:50%; object-fit:cover; border:2px solid var(--gold);">`;
            } else {
                const initials = currentUserName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
                userProfileIcon.outerHTML = `<div style="width:32px; height:32px; border-radius:50%; background:var(--gold); color:var(--deep-navy); display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.8rem;">${initials}</div>`;
            }
        }
    }

    // ── Profile Navigation Logic ─────────────────────────────────────────────
    if (userProfile) {
        userProfile.style.cursor = 'pointer';
        userProfile.addEventListener('click', () => {
            window.location.href = 'profile.html';
        });
    }

    // ── Page detection — call the right data loader ──────────────────────────
    const path = window.location.pathname;

    if (path.includes('hotels.html')) {
        fetchItems('/api/hotels', 'hotels-container', renderHotelCard);

    } else if (path.includes('food.html')) {
        fetchItems('/api/foods', 'food-container', renderFoodCard);

    } else if (path.includes('destinations.html')) {
        fetchItems('/api/destinations', 'destinations-container', renderDestCard);

    } else if (path.includes('dashboard.html')) {
        updateDashboardUI(currentSafetyScore, currentStatus);
        fetchDashboard();

    } else {
        // index.html / Home
        fetchDashboard();
    }

    // ── 1. Register User (index.html) ────────────────────────────────────────
    const btnRegister = document.getElementById('btn-register');
    if (btnRegister) {
        btnRegister.addEventListener('click', async () => {
            const regNameEl = document.getElementById('reg-name');
            if (!regNameEl) return;
            const nameInput = regNameEl.value.trim();

            if (!nameInput) {
                showAlert('Please enter your name', 'warning');
                return;
            }

            try {
                const res  = await fetch(`${API_BASE}/register`, {
                    method:  'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body:    JSON.stringify({ name: nameInput })
                });
                const data = await res.json();

                if (res.ok) {
                    currentUserId   = data.user_id;
                    currentUserName = nameInput;
                    localStorage.setItem('currentUserId',     currentUserId);
                    localStorage.setItem('currentUserName',   currentUserName);
                    localStorage.setItem('currentSafetyScore', 100);
                    localStorage.setItem('currentStatus',     'Safe');

                    if (currentUserDisplay) currentUserDisplay.textContent = currentUserName;
                    showAlert(`Registered successfully! ID: ${currentUserId}`);
                    regNameEl.value = '';

                    setTimeout(() => window.location.href = 'dashboard.html', 1500);
                } else {
                    showAlert(data.error || 'Registration failed', 'error');
                }
            } catch (err) {
                showAlert('Cannot connect to server. Is backend running?', 'error');
            }
        });
    }

    // ── 2. Location Tracking (dashboard.html) ────────────────────────────────
    const btnUpdateLoc = document.getElementById('btn-update-loc');
    if (btnUpdateLoc) {
        btnUpdateLoc.addEventListener('click', async () => {
            if (!currentUserId) {
                showAlert('Please register first via Home page', 'warning');
                return;
            }

            const locInputEl = document.getElementById('loc-input');
            if (!locInputEl) return;
            const locInput = locInputEl.value;

            if (locInput === '') {
                showAlert('Enter a location', 'warning');
                return;
            }

            try {
                const res  = await fetch(`${API_BASE}/location`, {
                    method:  'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body:    JSON.stringify({ user_id: currentUserId, location: locInput })
                });
                const data = await res.json();

                if (res.ok) {
                    showAlert('Location updated');
                    localStorage.setItem('currentSafetyScore', data.user.safety_score);
                    localStorage.setItem('currentStatus',      data.user.status);
                    updateDashboardUI(data.user.safety_score, data.user.status);
                    if (data.user.status === 'RISK') {
                        showAlert('Warning: High Risk Area! Safety Score reduced.', 'warning');
                    }
                } else {
                    showAlert(data.error, 'error');
                }
            } catch (err) {
                showAlert('Cannot connect to server', 'error');
            }
        });
    }

    // ── 3. Panic Button (dashboard.html) ─────────────────────────────────────
    const btnPanic = document.getElementById('btn-panic');
    if (btnPanic) {
        btnPanic.addEventListener('click', async () => {
            if (!currentUserId) {
                showAlert('Please register first via Home page', 'warning');
                return;
            }

            try {
                const res  = await fetch(`${API_BASE}/panic`, {
                    method:  'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body:    JSON.stringify({ user_id: currentUserId })
                });
                const data = await res.json();

                if (res.ok) {
                    showAlert('SOS ALERT TRIGGERED! Authorities notified.', 'error');
                    localStorage.setItem('currentSafetyScore', data.user.safety_score);
                    localStorage.setItem('currentStatus',      data.user.status);
                    updateDashboardUI(data.user.safety_score, data.user.status);
                } else {
                    showAlert(data.error, 'error');
                }
            } catch (err) {
                showAlert('Cannot connect to server', 'error');
            }
        });
    }

    // ── Admin Refresh Button (dashboard.html) ─────────────────────────────────
    const btnRefreshAdmin = document.getElementById('btn-refresh-admin');
    if (btnRefreshAdmin) {
        btnRefreshAdmin.addEventListener('click', fetchDashboard);
    }

}); // end DOMContentLoaded
