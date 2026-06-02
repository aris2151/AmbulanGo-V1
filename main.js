// main.js - Initialization & event listeners for real-time calculation
// ============================================================

let isInitialized = false;

document.addEventListener('DOMContentLoaded', function () {
    if (isInitialized) return;
    isInitialized = true;

    // Initialize Leaflet Map
    initLeafletMap();

    // Initialize Nominatim Autocomplete for location inputs
    initGooglePlacesAutocomplete();

    // Try to detect GPS location
    flyToCurrentLocation();

    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            if (tabName) switchTab(tabName, btn);

            // Fix Leaflet map size when switching back to reguler tab
            if (tabName === 'reguler' && typeof leafletMap !== 'undefined' && leafletMap) {
                setTimeout(() => leafletMap.invalidateSize(), 200);
            }
        });
    });

    // Floating GPS button on map → locate user
    const btnLocate = document.getElementById('btnLocatePicker');
    if (btnLocate) btnLocate.addEventListener('click', locateOnMap);

    // Real-time calculation bindings (location inputs) - FIX: gunakan prosesHitung
    const asalInput = document.getElementById('asal');
    const tujuanInput = document.getElementById('tujuan');
    
    if (asalInput) asalInput.addEventListener('input', prosesHitung);
    if (tujuanInput) tujuanInput.addEventListener('input', prosesHitung);

    // Opsi tambahan auto-calculate - FIX: gunakan prosesHitung
    const elemenAuto = ['jenisAmbulans', 'isPP', 'waktuTunggu', 'petiMati', 'formalin'];
    elemenAuto.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', prosesHitung);
            el.addEventListener('input', prosesHitung);
        }
    });

    // Navigation button (Deep Link to Google Maps)
    const btnNavigateGMaps = document.getElementById('btnNavigateGMaps');
    if (btnNavigateGMaps) btnNavigateGMaps.addEventListener('click', navigateWithGoogleMaps);

    // Refresh GPS button (inside map card)
    const btnRefreshGPS = document.getElementById('btnRefreshGPS');
    if (btnRefreshGPS) btnRefreshGPS.addEventListener('click', flyToCurrentLocation);

    // SOS
    document.getElementById('btnSOSCepat')?.addEventListener('click', kirimSOSCepat);
    document.getElementById('btnSOSLengkap')?.addEventListener('click', prosesSOSLengkap);
    document.getElementById('btnRetryGPS')?.addEventListener('click', flyToCurrentLocation);

    // Auto calculate pertama kali (setelah map loaded) - FIX: gunakan prosesHitung
    setTimeout(prosesHitung, 500);
});

// ─────────────────────────────────────────────────────────────
// Nominatim (OpenStreetMap) Autocomplete & Search Initialization
// ─────────────────────────────────────────────────────────────
function initGooglePlacesAutocomplete() {
    // Setup search button handlers for Nominatim geocoding
    setupSearchButtonHandlers();
    
    // Setup input event listeners for live search suggestions
    setupLiveSearchSuggestions();
}

// Setup search button click handlers for manual address search
function setupSearchButtonHandlers() {
    const btnSearchAsal = document.getElementById('btnSearchAsal');
    const btnSearchTujuan = document.getElementById('btnSearchTujuan');
    
    if (btnSearchAsal) {
        btnSearchAsal.addEventListener('click', () => {
            const asalInput = document.getElementById('asal');
            if (asalInput && asalInput.value.trim()) {
                geocodeAddress(asalInput.value.trim(), 'asal');
            } else {
                showToast('Ketik alamat terlebih dahulu', 'warning');
            }
        });
    }
    
    if (btnSearchTujuan) {
        btnSearchTujuan.addEventListener('click', () => {
            const tujuanInput = document.getElementById('tujuan');
            if (tujuanInput && tujuanInput.value.trim()) {
                geocodeAddress(tujuanInput.value.trim(), 'tujuan');
            } else {
                showToast('Ketik alamat terlebih dahulu', 'warning');
            }
        });
    }
    
    // Also support Enter key press
    const asalInput = document.getElementById('asal');
    const tujuanInput = document.getElementById('tujuan');
    
    if (asalInput) {
        asalInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (asalInput.value.trim()) {
                    geocodeAddress(asalInput.value.trim(), 'asal');
                }
            }
        });
    }
    
    if (tujuanInput) {
        tujuanInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (tujuanInput.value.trim()) {
                    geocodeAddress(tujuanInput.value.trim(), 'tujuan');
                }
            }
        });
    }
}

// Setup live search suggestions as user types
function setupLiveSearchSuggestions() {
    let debounceTimer = null;
    
    const asalInput = document.getElementById('asal');
    const tujuanInput = document.getElementById('tujuan');
    
    if (asalInput) {
        asalInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            const query = e.target.value.trim();
            
            if (query.length >= 3) {
                debounceTimer = setTimeout(() => {
                    searchAddressSuggestions(query, 'asal');
                }, 300);
            } else {
                hideSuggestions('asal');
            }
        });
        
        // Hide suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (!asalInput.contains(e.target)) {
                hideSuggestions('asal');
            }
        });
    }
    
    if (tujuanInput) {
        tujuanInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            const query = e.target.value.trim();
            
            if (query.length >= 3) {
                debounceTimer = setTimeout(() => {
                    searchAddressSuggestions(query, 'tujuan');
                }, 300);
            } else {
                hideSuggestions('tujuan');
            }
        });
        
        document.addEventListener('click', (e) => {
            if (!tujuanInput.contains(e.target)) {
                hideSuggestions('tujuan');
            }
        });
    }
}

function autoCalculate() {
    prosesHitung();
}