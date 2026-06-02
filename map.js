// map.js — Leaflet Interactive Map + OSRM Routing (Fixed Version)
// ============================================================

// ── Global Map State ──
let leafletMap        = null;
let originMarker      = null;
let destinationMarker = null;
let straightLine      = null;
let routePolyline     = null;
let routeShadow       = null;
let gpsTrackingId     = null;
let gpsKoordinat      = null;
let gpsSource         = null;

const DEFAULT_CENTER  = [-7.3310, 110.4940];
let currentCoordinates = DEFAULT_CENTER;

let mapDistanceKm  = 0;
let mapDurationSec = 0;
let mapRouteSource = 'osrm';

let _routeDebounceTimer = null;
const ROUTE_DEBOUNCE_MS = 900;

// ─────────────────────────────────────────────────────────────
// MARKER ICONS
// ─────────────────────────────────────────────────────────────
function createMarkerIcon(type, label) {
    return L.divIcon({
        className: 'custom-marker',
        html: `<div class="marker-pin ${type}"><span class="marker-label">${label}</span></div><div class="marker-shadow"></div>`,
        iconSize: [40, 48],
        iconAnchor: [20, 48],
        popupAnchor: [0, -54]
    });
}

// ─────────────────────────────────────────────────────────────
// INISIALISASI LEAFLET MAP
// ─────────────────────────────────────────────────────────────
function initLeafletMap() {
    const mapContainer = document.getElementById('map');
    if (!mapContainer) {
        console.error('Map container not found!');
        showMapFallback();
        return;
    }

    if (typeof L === 'undefined') {
        console.error('Leaflet not loaded');
        showMapFallback();
        return;
    }

    if (leafletMap) {
        leafletMap.remove();
        leafletMap = null;
    }

    try {
        leafletMap = L.map('map', {
            center: DEFAULT_CENTER,
            zoom: 13,
            zoomControl: false,
            attributionControl: false
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap'
        }).addTo(leafletMap);

        L.control.zoom({ position: 'bottomleft' }).addTo(leafletMap);
        L.control.attribution({ position: 'bottomleft', prefix: false })
            .addAttribution('© OpenStreetMap')
            .addTo(leafletMap);

        const originIcon = createMarkerIcon('origin', 'A');
        const destIcon = createMarkerIcon('destination', 'B');

        originMarker = L.marker(DEFAULT_CENTER, { icon: originIcon, draggable: true }).addTo(leafletMap);
        originMarker.bindPopup('<strong>📍 Titik Jemput (A)</strong><br>Geser pin ke lokasi penjemputan');

        const destLatLng = [DEFAULT_CENTER[0] + 0.015, DEFAULT_CENTER[1] + 0.02];
        destinationMarker = L.marker(destLatLng, { icon: destIcon, draggable: true }).addTo(leafletMap);
        destinationMarker.bindPopup('<strong>📍 Titik Tujuan (B)</strong><br>Geser pin ke lokasi tujuan');

        straightLine = L.polyline([originMarker.getLatLng(), destinationMarker.getLatLng()], {
            color: '#6366F1', weight: 2, opacity: 0.45, dashArray: '8, 8'
        }).addTo(leafletMap);

        originMarker.on('dragend', () => {
            const pos = originMarker.getLatLng();
            currentCoordinates = [pos.lat, pos.lng];
            gpsKoordinat = `${pos.lat.toFixed(6)},${pos.lng.toFixed(6)}`;
            reverseGeocode(pos.lat, pos.lng, 'asal');
            updateStraightLine();
            scheduleFetchRoute();
        });

        destinationMarker.on('dragend', () => {
            const pos = destinationMarker.getLatLng();
            reverseGeocode(pos.lat, pos.lng, 'tujuan');
            updateStraightLine();
            scheduleFetchRoute();
        });

        leafletMap.on('click', (e) => {
            const tujuanInput = document.getElementById('tujuan');
            const tujuanKosong = !tujuanInput || !tujuanInput.value.trim() || tujuanInput.value === 'Memuat alamat...';
            const originDist = e.latlng.distanceTo(originMarker.getLatLng());
            const destDist = e.latlng.distanceTo(destinationMarker.getLatLng());

            let targetMarker, inputId, label;
            if (tujuanKosong || destDist < originDist) {
                targetMarker = destinationMarker;
                inputId = 'tujuan';
                label = 'Tujuan (B)';
            } else {
                targetMarker = originMarker;
                inputId = 'asal';
                label = 'Jemput (A)';
                currentCoordinates = [e.latlng.lat, e.latlng.lng];
                gpsKoordinat = `${e.latlng.lat.toFixed(6)},${e.latlng.lng.toFixed(6)}`;
            }
            targetMarker.setLatLng(e.latlng);
            reverseGeocode(e.latlng.lat, e.latlng.lng, inputId);
            updateStraightLine();
            scheduleFetchRoute();
            showToast(`Pin ${label} dipindahkan`, 'info', 1400);
        });

        reverseGeocode(DEFAULT_CENTER[0], DEFAULT_CENTER[1], 'asal');
        reverseGeocode(destLatLng[0], destLatLng[1], 'tujuan');
        scheduleFetchRoute();

        setTimeout(() => leafletMap.invalidateSize(), 300);
        
        const fallback = document.getElementById('mapFallback');
        if (fallback) fallback.classList.add('hidden');
        
    } catch (err) {
        console.error('Leaflet init error:', err);
        showMapFallback();
    }
}

function showMapFallback() {
    const mapContainer = document.getElementById('map');
    if (!mapContainer) return;
    mapContainer.innerHTML = `
        <div style="height:100%; display:flex; align-items:center; justify-content:center; background:#1e293b; color:white; flex-direction:column; padding:20px; text-align:center;">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#F87171" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <p style="margin-top:12px;">Peta tidak dapat dimuat.</p>
            <p style="font-size:12px; color:#94A3B8;">Silakan refresh halaman atau periksa koneksi internet.</p>
            <button onclick="location.reload()" style="margin-top:12px; background:#E11D48; border:none; color:white; padding:8px 20px; border-radius:8px; cursor:pointer;">Refresh</button>
        </div>
    `;
    mapContainer.style.height = '300px';
    showToast('Gagal memuat peta. Silakan refresh.', 'error', 5000);
}

function updateStraightLine() {
    if (straightLine && originMarker && destinationMarker) {
        straightLine.setLatLngs([originMarker.getLatLng(), destinationMarker.getLatLng()]);
    }
}

function scheduleFetchRoute() {
    clearTimeout(_routeDebounceTimer);
    setRouteStatus('loading', '🔄 Menghitung rute...');
    _routeDebounceTimer = setTimeout(() => {
        if (originMarker && destinationMarker) {
            fetchOSRMRoute(originMarker.getLatLng(), destinationMarker.getLatLng());
        }
    }, ROUTE_DEBOUNCE_MS);
}

async function fetchOSRMRoute(originLatLng, destLatLng) {
    try {
        const url = `https://router.project-osrm.org/route/v1/driving/${originLatLng.lng},${originLatLng.lat};${destLatLng.lng},${destLatLng.lat}?overview=full&geometries=geojson`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('OSRM request failed');
        const data = await response.json();
        
        if (!data.routes || !data.routes[0]) {
            fallbackToHaversine();
            return;
        }

        const route = data.routes[0];
        const distKm = Math.round(route.distance / 100) / 10;
        const durationSec = route.duration;
        const speedFactor = (typeof GOOGLE_MAPS_SPEED_FACTOR !== 'undefined') ? GOOGLE_MAPS_SPEED_FACTOR : 1.3;
        const etaSec = Math.round(durationSec / speedFactor);

        mapDistanceKm = distKm;
        mapDurationSec = etaSec;
        mapRouteSource = 'osrm';

        const coordinates = route.geometry.coordinates;
        const latLngs = coordinates.map(coord => [coord[1], coord[0]]);
        drawRoadPolyline(latLngs);
        if (straightLine) straightLine.setStyle({ opacity: 0 });
        
        updateDistanceBadge(distKm, etaSec);
        setRouteStatus('ok', '✅ Rute aktif via OpenStreetMap');
        
        if (latLngs.length > 1) {
            leafletMap.fitBounds(L.polyline(latLngs).getBounds(), { padding: [50, 50], maxZoom: 14 });
        }
        
        if (typeof prosesHitung === 'function') prosesHitung();
        
    } catch (err) {
        console.warn('OSRM error:', err);
        setRouteStatus('error', '❌ Gagal menghitung rute, menggunakan estimasi');
        fallbackToHaversine();
    }
}

function drawRoadPolyline(latLngs) {
    if (routePolyline) leafletMap.removeLayer(routePolyline);
    if (routeShadow) leafletMap.removeLayer(routeShadow);
    
    routeShadow = L.polyline(latLngs, { color: '#6366F1', weight: 14, opacity: 0.25 }).addTo(leafletMap);
    routePolyline = L.polyline(latLngs, { color: '#A5B4FC', weight: 5, opacity: 0.95 }).addTo(leafletMap);
    
    // Marker tetap di atas polyline (tanpa bringToFront yang tidak ada di Leaflet)
    // Jika perlu, gunakan setZIndexOffset untuk menaikkan prioritas marker
    if (originMarker) originMarker.setZIndexOffset(1000);
    if (destinationMarker) destinationMarker.setZIndexOffset(1000);
}

function fallbackToHaversine() {
    if (!originMarker || !destinationMarker) return;
    const a = originMarker.getLatLng();
    const b = destinationMarker.getLatLng();
    const hv = haversineDistanceLatLng(a.lat, a.lng, b.lat, b.lng);
    mapDistanceKm = Math.max(0.5, Math.round(hv * 1.3 * 10) / 10);
    mapDurationSec = 0;
    mapRouteSource = 'haversine';
    
    if (straightLine) straightLine.setStyle({ opacity: 0.45 });
    if (routePolyline) leafletMap.removeLayer(routePolyline);
    if (routeShadow) leafletMap.removeLayer(routeShadow);
    routePolyline = null;
    routeShadow = null;
    
    setRouteStatus('ok', '✅ Estimasi jarak (garis lurus)');
    updateDistanceBadge(mapDistanceKm, 0);
    
    // Zoom otomatis ke kedua marker (fallback)
    if (leafletMap) {
        const bounds = L.latLngBounds(a, b);
        leafletMap.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
    
    if (typeof prosesHitung === 'function') prosesHitung();
}

function haversineDistanceLatLng(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = d => d * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lng2 - lng1);
    const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function navigateWithGoogleMaps() {
    const asal = document.getElementById('asal')?.value.trim();
    const tujuan = document.getElementById('tujuan')?.value.trim();
    if (!asal || !tujuan) {
        showToast('Isi lokasi penjemputan dan tujuan', 'warning');
        return;
    }
    let url = `https://www.google.com/maps/dir/${encodeURIComponent(asal)}/${encodeURIComponent(tujuan)}`;
    window.open(url, '_blank');
    showToast('Membuka Google Maps...', 'info');
}

function updateDistanceBadge(km, durationSec) {
    let badge = document.getElementById('mapDistanceBadge');
    if (!badge) {
        const wrapper = document.querySelector('.map-container-wrapper');
        if (!wrapper) return;
        badge = document.createElement('div');
        badge.id = 'mapDistanceBadge';
        badge.className = 'map-distance-badge';
        wrapper.appendChild(badge);
    }
    let durHtml = '';
    if (durationSec > 0) {
        const mins = Math.round(durationSec / 60);
        durHtml = `<span class="badge-dur">⏱️ ~${mins} mnt</span>`;
    }
    badge.innerHTML = `📏 <strong>${km} km</strong> ${durHtml} <span class="badge-src">🗺️ OSM</span>`;
}

function setRouteStatus(type, message) {
    const bar = document.getElementById('routeStatusBar');
    if (bar) {
        bar.className = `route-status route-status-${type}`;
        bar.innerHTML = message;
        bar.classList.remove('hidden');
    }
}

function selectPlaceSuggestion(placeResult, targetInputId) {
    if (!placeResult || !placeResult.geometry) return;
    const lat = placeResult.geometry.location.lat();
    const lng = placeResult.geometry.location.lng();
    const label = placeResult.formatted_address || placeResult.name;
    const inputEl = document.getElementById(targetInputId);
    if (inputEl) inputEl.value = label;
    
    const latLng = L.latLng(lat, lng);
    if (targetInputId === 'asal') {
        originMarker.setLatLng(latLng);
        currentCoordinates = [lat, lng];
        gpsKoordinat = `${lat.toFixed(6)},${lng.toFixed(6)}`;
    } else {
        destinationMarker.setLatLng(latLng);
    }
    updateStraightLine();
    leafletMap.flyTo(latLng, 15);
    scheduleFetchRoute();
    showToast(`📍 Pin dipindahkan ke ${label.split(',')[0]}`, 'success', 2000);
}

async function reverseGeocode(lat, lon, inputId) {
    const inputEl = document.getElementById(inputId);
    if (!inputEl) return;
    inputEl.value = 'Memuat alamat...';
    try {
        const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&accept-language=id`);
        const data = await resp.json();
        if (data && data.display_name) {
            inputEl.value = data.display_name.split(',')[0];
        } else {
            inputEl.value = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
        }
    } catch (err) {
        inputEl.value = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
    }
    inputEl.dispatchEvent(new Event('input'));
    if (typeof prosesHitung === 'function') prosesHitung();
}

async function geocodeAddress(address, inputId) {
    const inputEl = document.getElementById(inputId);
    if (!inputEl) return;
    inputEl.value = 'Mencari...';
    try {
        const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&countrycodes=id&limit=1&accept-language=id`);
        const results = await resp.json();
        if (results && results[0]) {
            const r = results[0];
            const placeResult = {
                formatted_address: r.display_name,
                geometry: { location: { lat: () => parseFloat(r.lat), lng: () => parseFloat(r.lon) } }
            };
            selectPlaceSuggestion(placeResult, inputId);
            showToast('Alamat ditemukan', 'success', 2000);
        } else {
            showToast('Alamat tidak ditemukan', 'warning');
            inputEl.value = address;
        }
    } catch (err) {
        showToast('Gagal mencari alamat', 'error');
        inputEl.value = address;
    }
}

async function searchAddressSuggestions(query, inputId) {
    if (query.length < 3) return;
    const containerId = inputId === 'asal' ? 'suggestionsAsal' : 'suggestionsTujuan';
    const container = document.getElementById(containerId);
    if (!container) return;
    try {
        const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=id&limit=5&accept-language=id`);
        const results = await resp.json();
        if (results.length === 0) {
            container.innerHTML = '<div class="geocode-item">Tidak ada hasil</div>';
        } else {
            let html = '';
            results.forEach(r => {
                const name = r.display_name.split(',').slice(0,2).join(',');
                html += `<div class="geocode-item" data-lat="${r.lat}" data-lon="${r.lon}" data-name="${r.display_name.replace(/"/g, '"')}">
                    <span class="geocode-icon">📍</span><span class="geocode-text">${name}</span>
                </div>`;
            });
            container.innerHTML = html;
            container.querySelectorAll('.geocode-item').forEach(item => {
                item.addEventListener('click', () => {
                    const lat = parseFloat(item.dataset.lat);
                    const lon = parseFloat(item.dataset.lon);
                    const name = item.dataset.name;
                    const placeResult = {
                        formatted_address: name,
                        geometry: { location: { lat: () => lat, lng: () => lon } }
                    };
                    selectPlaceSuggestion(placeResult, inputId);
                    container.classList.add('hidden');
                });
            });
        }
        container.classList.remove('hidden');
    } catch (err) {
        console.warn(err);
    }
}

function hideSuggestions(inputId) {
    const containerId = inputId === 'asal' ? 'suggestionsAsal' : 'suggestionsTujuan';
    const container = document.getElementById(containerId);
    if (container) container.classList.add('hidden');
}

function flyToCurrentLocation() {
    if (!navigator.geolocation) {
        showToast('GPS tidak didukung', 'warning');
        return;
    }
    showToast('Mendeteksi GPS...', 'info', 2000);
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            gpsKoordinat = `${lat.toFixed(6)},${lng.toFixed(6)}`;
            currentCoordinates = [lat, lng];
            if (leafletMap && originMarker) {
                leafletMap.flyTo([lat, lng], 15);
                originMarker.setLatLng([lat, lng]);
                reverseGeocode(lat, lng, 'asal');
                updateStraightLine();
                scheduleFetchRoute();
            }
            showToast(`Lokasi ditemukan (akurasi ±${Math.round(pos.coords.accuracy)}m)`, 'success', 3000);
        },
        (err) => {
            console.warn(err);
            showToast('Gagal dapat GPS, geser pin manual', 'warning');
            fallbackToIPGeolocation();
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

async function fallbackToIPGeolocation() {
    try {
        const resp = await fetch('https://ip-api.com/json/?fields=lat,lon,city');
        const data = await resp.json();
        if (data.lat && data.lon) {
            const lat = data.lat;
            const lng = data.lon;
            gpsKoordinat = `${lat.toFixed(6)},${lng.toFixed(6)}`;
            currentCoordinates = [lat, lng];
            if (leafletMap && originMarker) {
                leafletMap.flyTo([lat, lng], 13);
                originMarker.setLatLng([lat, lng]);
                reverseGeocode(lat, lng, 'asal');
                updateStraightLine();
                scheduleFetchRoute();
            }
            showToast(`Lokasi estimasi: ${data.city}`, 'info', 3000);
        }
    } catch (err) {
        console.warn(err);
    }
}

function locateOnMap() {
    if (gpsKoordinat && leafletMap && currentCoordinates) {
        leafletMap.flyTo(currentCoordinates, 15);
        if (originMarker) {
            originMarker.setLatLng(currentCoordinates);
            reverseGeocode(currentCoordinates[0], currentCoordinates[1], 'asal');
            updateStraightLine();
            scheduleFetchRoute();
        }
        showToast('Pin jemput ke lokasi Anda', 'success');
    } else {
        flyToCurrentLocation();
    }
}

// Expose functions globally
window.geocodeAddress = geocodeAddress;
window.searchAddressSuggestions = searchAddressSuggestions;
window.hideSuggestions = hideSuggestions;
window.locateOnMap = locateOnMap;
window.flyToCurrentLocation = flyToCurrentLocation;
window.navigateWithGoogleMaps = navigateWithGoogleMaps;
window.initLeafletMap = initLeafletMap;