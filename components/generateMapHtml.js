export function getMapHtml(initialCoords, customers = [], periodKey = '') {
  const hasRealInitGps = Boolean(
    initialCoords &&
    typeof initialCoords.lat === 'number' &&
    typeof initialCoords.lng === 'number' &&
    !isNaN(initialCoords.lat) &&
    !isNaN(initialCoords.lng) &&
    initialCoords.lat !== 0 &&
    initialCoords.lng !== 0
  );
  const initLat = hasRealInitGps ? initialCoords.lat : -7.1539;
  const initLng = hasRealInitGps ? initialCoords.lng : 112.6561;
  const safePeriodKey = String(periodKey || '').replace(/[^a-zA-Z0-9_-]/g, '');

  const parseVal = (v) => {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return (!isNaN(v) && isFinite(v) && v !== 0) ? v : null;
    if (typeof v === 'string') {
      const s = v.trim().replace(',', '.');
      if (!s || s === '-' || s === '0' || s.toLowerCase() === 'null' || s.toLowerCase() === 'nan') return null;
      const num = parseFloat(s);
      return (!isNaN(num) && isFinite(num) && num !== 0) ? num : null;
    }
    return null;
  };

  const sanitizeLatLng = (rawLat, rawLng) => {
    if (rawLat === null || rawLng === null) return null;
    let lat = rawLat;
    let lng = rawLng;
    if (lat > 50 && lng < 20) {
      const temp = lat;
      lat = lng;
      lng = temp;
    }
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat !== 0 || lng !== 0)) {
      return { lat, lng };
    }
    return null;
  };

  // Ekstrak & sanitasi data koordinat pelanggan asli (100% selaras dengan Daftar Tagihan)
  const sanitizedCustomers = Array.isArray(customers)
    ? customers
        .map((c, index) => {
          if (!c) return null;
          let lat = null;
          let lng = null;

          const directLat = parseVal(c.lat !== undefined ? c.lat : c.latitude);
          const directLng = parseVal(c.lng !== undefined ? c.lng : c.longitude);
          const directRes = sanitizeLatLng(directLat, directLng);
          if (directRes) {
            lat = directRes.lat;
            lng = directRes.lng;
          } else if (c.koordinat && typeof c.koordinat === 'string') {
            const cleanStr = c.koordinat.replace(/[()]/g, '').trim();
            if (cleanStr && cleanStr !== '-' && cleanStr !== '0' && cleanStr !== '0,0' && cleanStr !== '0, 0') {
              const parts = cleanStr.includes(';') ? cleanStr.split(';') : cleanStr.split(',');
              if (parts.length >= 2) {
                const strRes = sanitizeLatLng(parseVal(parts[0]), parseVal(parts[1]));
                if (strRes) {
                  lat = strRes.lat;
                  lng = strRes.lng;
                }
              }
            }
          } else if (c._coords && typeof c._coords === 'object') {
            const coordsRes = sanitizeLatLng(
              parseVal(c._coords.lat !== undefined ? c._coords.lat : c._coords.latitude),
              parseVal(c._coords.lng !== undefined ? c._coords.lng : c._coords.longitude)
            );
            if (coordsRes) {
              lat = coordsRes.lat;
              lng = coordsRes.lng;
            }
          }

          if (lat === null || lng === null) return null;

          return {
            id: String(c.id || c.tagihanId || ('cust_' + index)),
            nama: String(c.nama || c.name || 'Pelanggan'),
            noSmb: String(c.noSmb || c.smb || c.nomorSmb || c.no_smb || c.nosmb || ''),
            fotoPersil: c.fotoPersil || null,
            lat,
            lng,
          };
        })
        .filter(Boolean)
    : [];

  let startLat = initLat;
  let startLng = initLng;
  if (sanitizedCustomers.length > 0 && typeof sanitizedCustomers[0].lat === 'number' && typeof sanitizedCustomers[0].lng === 'number') {
    startLat = sanitizedCustomers[0].lat;
    startLng = sanitizedCustomers[0].lng;
  }

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <!-- Kebijakan Keamanan Terbuka Bebas Blokir untuk Semua CDN, Script, Tile, dan API Rute -->
  <meta http-equiv="Content-Security-Policy" content="default-src * 'unsafe-inline' 'unsafe-eval' data: blob: gap: https: http:; script-src * 'unsafe-inline' 'unsafe-eval' data: blob: https: http:; style-src * 'unsafe-inline' data: blob: https: http:; img-src * data: blob: https: http:; connect-src * https: http: ws: wss:; font-src * data: https: http:;" />
  <title>Google Maps Rute Tagihan PDAM Real-Time</title>

  <!-- Leaflet CSS (Multi-CDN Anti-Blokir: unpkg -> cdnjs) -->
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" onerror="this.onerror=null;this.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';" />

  <!-- Leaflet JS (Multi-CDN Anti-Blokir dengan Failover Otomatis) -->
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    if (typeof L === 'undefined') {
      document.write('<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"><\\/script>');
    }
  </script>
  <script>
    if (typeof L === 'undefined') {
      document.write('<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"><\\/script>');
    }
  </script>

  <!-- Leaflet Rotate Plugin (dengan fallback failover) -->
  <script src="https://unpkg.com/leaflet-rotate@0.5.2/dist/leaflet-rotate.js" onerror="this.onerror=null;var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/leaflet-rotate@0.5.2/dist/leaflet-rotate.js';document.head.appendChild(s);"></script>

  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    html, body, #map {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #e5e7eb;
      touch-action: none;
      -webkit-touch-callout: none;
      -webkit-user-select: none;
      user-select: none;
    }

    /* GPU Compositing hemat VRAM khusus pada layer rotasi */
    .leaflet-rotate-pane {
      will-change: transform;
    }

    /* Top Floating Search Bar */
    .top-controls {
      position: absolute;
      top: 12px;
      left: 12px;
      right: 12px;
      z-index: 1000;
      display: flex;
      flex-direction: column;
      gap: 6px;
      pointer-events: none;
    }
    .top-controls > * {
      pointer-events: auto;
    }
    .search-box {
      display: flex;
      align-items: center;
      background: #ffffff;
      border-radius: 14px;
      padding: 6px 12px;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.14);
      border: 1px solid #e2e8f0;
    }
    .search-icon {
      font-size: 16px;
      color: #64748b;
      margin-right: 8px;
    }
    .search-input {
      flex: 1;
      border: none;
      outline: none;
      font-size: 13.5px;
      color: #0f172a;
      background: transparent;
    }
    .search-input::placeholder {
      color: #94a3b8;
    }
    .clear-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px 8px;
      font-size: 14px;
      color: #64748b;
      border-radius: 6px;
    }
    .search-action-btn {
      background: #07326e;
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
      padding: 6px 12px;
      margin-left: 6px;
      border-radius: 10px;
      border: none;
      cursor: pointer;
    }
    .search-action-btn:hover {
      background: #0a3871;
    }

    /* Autocomplete Suggestions */
    .suggestions-list {
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.18);
      border: 1px solid #e2e8f0;
      max-height: 180px;
      overflow-y: auto;
      display: none;
    }
    .suggestion-item {
      padding: 10px 14px;
      font-size: 12.5px;
      color: #334155;
      border-bottom: 1px solid #f1f5f9;
      cursor: pointer;
      display: flex;
      align-items: center;
    }
    .suggestion-item:last-child {
      border-bottom: none;
    }
    .suggestion-item:hover, .suggestion-item:active {
      background: #f8fafc;
      color: #07326e;
      font-weight: 600;
    }
    .suggestion-item span {
      margin-right: 8px;
    }

    /* Quick Badges below search */
    .chip-row {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding: 2px 0;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    .chip-row::-webkit-scrollbar {
      display: none;
    }
    .chip {
      background: rgba(255, 255, 255, 0.96);
      border: 1px solid #cbd5e1;
      padding: 5px 11px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 600;
      color: #1e293b;
      cursor: pointer;
      white-space: nowrap;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .chip.active {
      background: #07326e;
      color: #ffffff;
      border-color: #07326e;
    }
    .chip.following {
      background: #059669;
      color: #ffffff;
      border-color: #059669;
    }

    /* Marker GPS Saya (Tepat di titik koordinat 0,0 dalam _rotatePane: nol geser di segala zoom & rotasi) */
    .gps-ring-container {
      background: transparent !important;
      border: none !important;
      overflow: visible !important;
      pointer-events: none !important;
    }
    .gps-dot-wrap {
      position: absolute;
      left: -14px;
      top: -14px;
      width: 28px;
      height: 28px;
      pointer-events: none;
      contain: layout style;
    }
    .gps-marker-ring {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: rgba(37, 99, 235, 0.22);
      border: 1.5px solid rgba(37, 99, 235, 0.65);
    }
    .gps-marker-core {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #2563eb;
      position: absolute;
      top: 7px;
      left: 7px;
      border: 2.5px solid #ffffff;
    }
    .gps-heading-cone {
      position: absolute;
      top: -13px;
      left: 6px;
      width: 16px;
      height: 16px;
      transform-origin: 8px 27px;
      pointer-events: none;
      display: none;
    }

    /* Pin Pelanggan Terpadu (Titik pin menempel 100% di _rotatePane, label nomor SMB terkunci tegak tidak ikut berputar) */
    .attached-customer-pin {
      background: transparent !important;
      border: none !important;
      overflow: visible !important;
      pointer-events: none !important;
    }
    .pin-upright {
      position: absolute;
      left: 0;
      top: 0;
      width: 0;
      height: 0;
      transform-origin: 0 0;
      transform: rotate(var(--map-counter-rot, 0deg));
      pointer-events: none;
    }
    .pin-anchor {
      position: absolute;
      left: 0;
      bottom: 0;
      transform: translate(-50%, 6px);
      display: flex;
      flex-direction: column;
      align-items: center;
      pointer-events: auto;
      cursor: pointer;
      touch-action: manipulation;
      contain: layout style;
    }
    .pin-badge {
      background: #07326e;
      color: #ffffff;
      font-weight: 700;
      font-size: 11px;
      line-height: 1.15;
      padding: 3px 7px;
      border-radius: 6px;
      border: 1.5px solid #ffffff;
      white-space: nowrap;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
    }
    .pin-stem {
      width: 2px;
      height: 7px;
      background: #0284c7;
    }
    .pin-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #0284c7;
      border: 2.5px solid #ffffff;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
    }
    .leaflet-popup-content {
      margin: 8px 12px !important;
      line-height: 1.3 !important;
    }

    /* Floating Zoom Controls (+ / -) */
    .floating-zoom-container {
      position: absolute;
      bottom: 22px;
      right: 14px;
      z-index: 999;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .floating-zoom-btn {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.96);
      color: #07326e;
      border: 1px solid #cbd5e1;
      font-size: 22px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.18);
      cursor: pointer;
      user-select: none;
      -webkit-user-select: none;
      touch-action: manipulation;
    }
    .floating-zoom-btn:active {
      background: #e2e8f0;
    }
  </style>
</head>
<body>
  <div id="map"></div>

  <!-- Floating Zoom In / Zoom Out Controls -->
  <div class="floating-zoom-container">
    <button id="btn-zoom-in" class="floating-zoom-btn" type="button" aria-label="Perbesar">+</button>
    <button id="btn-zoom-out" class="floating-zoom-btn" type="button" aria-label="Perkecil">−</button>
  </div>

  <!-- Top Search Controls -->
  <div class="top-controls">
    <div class="search-box">
      <span class="search-icon">🔍</span>
      <input
        type="text"
        id="search-input"
        class="search-input"
        placeholder="Cari No. SMB rute (xx-xxxxx)..."
        autocomplete="off"
        inputmode="numeric"
        maxlength="8"
      />
      <button id="clear-btn" class="clear-btn" style="display:none;">✕</button>
      <button id="search-btn" class="search-action-btn">Cari</button>
    </div>

    <!-- Autocomplete Results -->
    <div id="suggestions" class="suggestions-list"></div>

    <!-- Quick Filter Chips -->
    <div class="chip-row">
      <div id="chip-follow" class="chip following">🎯 Ikuti Posisi Saya (Aktif)</div>
      <div id="chip-heading" class="chip">🧭 Sesuai Arah</div>
      <div id="chip-rute" class="chip active">🔒 Rute Terkunci</div>
      <div id="chip-layer" class="chip">🛰️ Peta Satelit</div>
    </div>
  </div>

  <!-- Standalone Photo Viewer Modal Fallback -->
  <div id="standalone-photo-modal" style="display:none; position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(15,23,42,0.85); z-index:9999; flex-direction:column; justify-content:center; align-items:center; padding:16px;">
    <div style="width:100%; max-width:380px; background:#ffffff; border-radius:18px; overflow:hidden; box-shadow:0 12px 36px rgba(0,0,0,0.4); display:flex; flex-direction:column;">
      <div style="background:#07326e; color:#ffffff; padding:12px 16px; display:flex; justify-content:space-between; align-items:center;">
        <span id="standalone-modal-title" style="font-size:13.5px; font-weight:700;">Foto Persil</span>
        <button id="standalone-modal-close" style="background:none; border:none; color:#ffffff; font-size:18px; cursor:pointer; padding:2px 8px; border-radius:6px;">✕</button>
      </div>
      <div id="standalone-modal-body" style="padding:14px; text-align:center; min-height:160px; display:flex; justify-content:center; align-items:center;">
      </div>
    </div>
  </div>

  <!-- Map Script -->
  <script>
    const PERIOD_KEY = ${JSON.stringify(safePeriodKey)};
    const HAS_REAL_INIT_GPS = ${hasRealInitGps ? 'true' : 'false'};
    let currentLat = ${startLat};
    let currentLng = ${startLng};
    let userGpsLat = ${hasRealInitGps ? initLat : 'null'};
    let userGpsLng = ${hasRealInitGps ? initLng : 'null'};
    let followUser = true; // Aktif secara default: langsung mengikuti pergerakan pengguna secara real-time
    let hasCenteredOnInitialGps = false;
    let programmaticMoveTimer = null;
    let isMapZooming = false;
    let isUserTouching = false;
    let pendingLocationUpdate = null;

    // Pastikan L.version kompatibel dengan leaflet-rotate untuk penanganan animasi vektor
    if (typeof L !== 'undefined') {
      L.version = '1.9.3';
    }

    // 1. Patch Inti Anti-Loncatan & Anti-Hentakan saat Rotasi 2 Jari (Tile + Rute Biru + Pin Menempel 100% Satu Layer)
    const hasRotate = typeof L !== 'undefined' && typeof L.Map !== 'undefined' && typeof L.Map.prototype.setBearing === 'function';

    try {
      // 1A. Pertahankan _pixelOrigin tetap konstan saat rotasi murni (nol drift floating-point & nol reproject)
      if (hasRotate && L.Map && L.Map.prototype._setBearing) {
        const origSetBearing = L.Map.prototype._setBearing;
        L.Map.prototype._setBearing = function(theta, mapCenter) {
          if (this._pitch) {
            return origSetBearing.apply(this, arguments);
          }
          const bearing = L.Util.wrapNum(theta, [0, 360]) * (Math.PI / 180);
          const center = this._getPixelCenter();
          const oldPos = this._getRotatePanePos().rotateFrom(-this._bearing, center);
          const newPos = oldPos.rotateFrom(bearing, center);
          this._pivot = center;
          this._bearing = bearing;
          this._rotatePanePos = newPos;
          L.DomUtil.setPosition(this._rotatePane, oldPos, bearing, center);
          delete this._lastCenter;
          if (mapCenter) {
            this._pixelOrigin = this.project(mapCenter, this._zoom)
              .subtract(this.containerPointToLayerPoint(this.getSize().divideBy(2)))
              .round();
          }
          this.fire('rotate');
        };
      }

      // 1B. Transform Canvas Rute 100% sinkron dengan Tile & Pin di segala sudut rotasi, tanpa redraw mid-rotate
      if (typeof L !== 'undefined' && L.Renderer) {
        L.Renderer.prototype._updateTransform = function(center, zoom) {
          if (!this._map) return;
          const scale = this._map.getZoomScale(zoom, this._zoom);
          if (this._map._rotate && this._topLeftPoint) {
            const offset = this._topLeftPoint.multiplyBy(scale).subtract(this._map._getNewPixelOrigin(center, zoom));
            L.DomUtil.setTransform(this._container, offset, scale);
          } else {
            const viewHalf = this._map.getSize().multiplyBy(0.5 + (this.options.padding || 0.1));
            const currentCenterPoint = this._map.project(this._center, zoom);
            const topLeftOffset = viewHalf.multiplyBy(-scale).add(currentCenterPoint)
              .subtract(this._map._getNewPixelOrigin(center, zoom));
            L.DomUtil.setTransform(this._container, topLeftOffset, scale);
          }
        };
        L.Renderer.prototype._onRotate = function() {
          // Jangan redraw/reproject Canvas selama rotasi berlangsung; Canvas berada di dalam _rotatePane dengan padding 0.65
        };
      }

      // 1C. Handler Rotasi 2 Jari & Pinch-Zoom Kontinu 60 FPS (Bebas Hentakan, Tanpa Quantization/Snap-Back)
      if (hasRotate && L.Map && L.Map.TouchGestures) {
        L.Map.TouchGestures.include({
          _onTouchStart: function(e) {
            const map = this._map;
            if (!e.touches || e.touches.length !== 2 || map._animatingZoom || this._active) {
              return;
            }
            const rect = map.getContainer().getBoundingClientRect();
            const p1 = new L.Point(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
            const p2 = new L.Point(e.touches[1].clientX - rect.left, e.touches[1].clientY - rect.top);
            const vx = p1.x - p2.x;
            const vy = p1.y - p2.y;
            const dist = Math.hypot(vx, vy);
            if (dist < 10) return;

            map._stop();
            if (typeof map._stopPitchBearingAnimation === 'function') {
              map._stopPitchBearingAnimation();
            }
            if (map.dragging && map.dragging.enabled()) {
              map.dragging.disable();
              this._reenableDragging = true;
            } else {
              this._reenableDragging = false;
            }

            this._active = true;
            this._moved = false;
            this._didRotate = false;
            this._didZoom = false;
            this._startDist = dist;
            this._startAngle = Math.atan2(vy, vx);
            this._startBearing = map.getBearing();
            this._startZoom = map.getZoom();
            this._centerPoint = map.getSize().divideBy(2);
            this._startCenter = map.getCenter();
            this._pinchStartLatLng = map.containerPointToLatLng(p1.add(p2).divideBy(2));
            this._center = this._startCenter;
            this._zoom = this._startZoom;
            this._pinchBaseScale = 1;
            this._isPinchZooming = false;
            this._rotateStartedFired = false;
            this._animRequest = null;
            this._pendingBearing = null;
            this._pendingZoom = null;
            this._pendingCenter = null;

            L.DomEvent.on(document, 'touchmove', this._onTouchMove, this);
            L.DomEvent.on(document, 'touchend touchcancel', this._onTouchEnd, this);
            L.DomEvent.preventDefault(e);
          },

          _onTouchMove: function(e) {
            if (!this._active || !e.touches || e.touches.length !== 2) return;
            const map = this._map;
            const rect = map.getContainer().getBoundingClientRect();
            const p1 = new L.Point(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
            const p2 = new L.Point(e.touches[1].clientX - rect.left, e.touches[1].clientY - rect.top);
            const vx = p1.x - p2.x;
            const vy = p1.y - p2.y;
            const dist = Math.hypot(vx, vy);
            if (dist < 10) return;

            const mid = p1.add(p2).divideBy(2);
            let nextBearing = null;

            // 1. Rotasi 2 jari kontinu menggunakan atan2
            if (this.rotate) {
              const angle = Math.atan2(vy, vx);
              const deltaDeg = (angle - this._startAngle) * (180 / Math.PI);
              if (!this._didRotate && Math.abs(deltaDeg) >= 2.0) {
                this._didRotate = true;
                if (!this._rotateStartedFired) {
                  this._rotateStartedFired = true;
                  map.fire('rotatestart');
                }
              }
              if (this._didRotate) {
                nextBearing = this._startBearing + deltaDeg;
                this._moved = true;
              }
            }

            // 2. Pinch-Zoom kontinu 1:1 (tanpa _limitZoom quantization!) yang menempel tepat di titik tengah 2 jari
            let nextZoom = null;
            let nextCenter = null;
            if (this.zoom) {
              const rawScale = dist / this._startDist;
              // Deadzone tipis 3% saat tidak sedang memutar (langsung responsif), 7% saat sedang memutar murni
              const zoomThreshold = this._didRotate ? 0.07 : 0.03;
              if (!this._isPinchZooming && Math.abs(rawScale - 1) >= zoomThreshold) {
                this._isPinchZooming = true;
                this._pinchBaseScale = rawScale;
                this._startZoom = map.getZoom();
                this._pinchStartLatLng = map.containerPointToLatLng(mid);
                this._didZoom = true;
                map._moveStart(true, false);
              }
              if (this._isPinchZooming) {
                const effectiveScale = rawScale / this._pinchBaseScale;
                const minZ = map.getMinZoom();
                const maxZ = map.getMaxZoom();
                let z = map.getScaleZoom(effectiveScale, this._startZoom);
                if (z < minZ) z = minZ;
                if (z > maxZ) z = maxZ;
                nextZoom = z;

                const bearingRad = (nextBearing !== null ? L.Util.wrapNum(nextBearing, [0, 360]) : map.getBearing()) * (Math.PI / 180);
                const delta = mid.subtract(this._centerPoint);
                const rotatedDelta = delta.rotate(-bearingRad);
                nextCenter = map.unproject(map.project(this._pinchStartLatLng, nextZoom).subtract(rotatedDelta), nextZoom);

                this._zoom = nextZoom;
                this._center = nextCenter;
                this._moved = true;
              }
            }

            // Gabungkan update rotasi & zoom dalam 1 requestAnimationFrame agar sinkron sempurna 60 FPS tanpa bentrok frame
            this._pendingBearing = nextBearing;
            this._pendingZoom = nextZoom;
            this._pendingCenter = nextCenter;

            if (!this._animRequest) {
              const self = this;
              this._animRequest = L.Util.requestAnimFrame(function() {
                self._animRequest = null;
                if (!self._active) return;
                if (self._pendingBearing !== null) {
                  map.setBearing(self._pendingBearing);
                }
                if (self._pendingZoom !== null && self._pendingCenter) {
                  map._move(self._pendingCenter, self._pendingZoom, { pinch: true, round: false });
                }
              });
            }

            L.DomEvent.preventDefault(e);
          },

          _onTouchEnd: function(e) {
            if (!this._active) return;
            if (e && e.touches && e.touches.length >= 2) return;

            const map = this._map;
            const didRotate = this._didRotate;
            const didZoom = this._didZoom;
            const finalBearing = this._pendingBearing;
            const finalCenter = this._center || this._startCenter;
            const finalZoom = this._zoom;

            if (this._animRequest) {
              L.Util.cancelAnimFrame(this._animRequest);
              this._animRequest = null;
            }

            this._active = false;
            this._moved = false;
            this._didRotate = false;
            this._didZoom = false;
            this._isPinchZooming = false;
            this._pendingBearing = null;
            this._pendingZoom = null;
            this._pendingCenter = null;

            L.DomEvent.off(document, 'touchmove', this._onTouchMove, this);
            L.DomEvent.off(document, 'touchend touchcancel', this._onTouchEnd, this);

            if (this._reenableDragging && map.dragging) {
              map.dragging.enable();
            }

            if (didRotate && finalBearing !== null) {
              map.setBearing(finalBearing);
            }

            if (didZoom) {
              // Selesaikan zoom langsung pada nilai kontinu akhir TANPA snap-back/hentakan animasi 250ms!
              map._move(finalCenter, finalZoom, undefined, false);
              map._moveEnd(true);
            }
            if (didRotate) {
              map.fire('rotateend');
              if (!didZoom) {
                // Muat tile di sudut yang baru terbuka pasca-rotasi tanpa mengubah _pixelOrigin sedikitpun
                setTimeout(function() {
                  try {
                    const activeTile = (typeof currentLayer !== 'undefined' && currentLayer === 'hybrid') ? googleHybrid : googleRoads;
                    if (activeTile && typeof activeTile._update === 'function') {
                      activeTile._update();
                    }
                  } catch (err) {}
                  try {
                    if (typeof routeCanvasRenderer !== 'undefined' && routeCanvasRenderer && routeCanvasRenderer._bounds &&
                        !routeCanvasRenderer._bounds.contains(map._getPaddedPixelBounds(0))) {
                      routeCanvasRenderer._update();
                    }
                  } catch (err) {}
                }, 40);
              }
            }
          }
        });
      }
    } catch (e) {
      console.warn('Rotate/Renderer patch error:', e);
    }

    // 2. Inisialisasi Peta Ringan & Responsif (60 FPS saat scroll, geser, zoom, & rotasi)

    const mapOptions = {
      preferCanvas: true,
      zoomControl: false,
      attributionControl: false,
      zoomSnap: 0,                // Zoom kontinu 100% halus tanpa hentakan snap saat pinch 2 jari
      zoomDelta: 0.5,             // Tombol + / - tetap naik/turun 0.5 level secara halus
      wheelPxPerZoomLevel: 120,
      wheelDebounceTime: 60,
      zoomAnimation: true,
      zoomAnimationThreshold: 6,
      fadeAnimation: false,       // Matikan fade opacity tile agar geser/scroll jauh lebih ringan di Android WebView
      markerZoomAnimation: true,
      bounceAtZoomLimits: false,
      inertia: true,
      inertiaDeceleration: 2800,
      inertiaMaxSpeed: 1500,
      touchZoom: true,
      tap: false,
    };

    if (hasRotate) {
      mapOptions.rotate = true;
      mapOptions.touchRotate = true;
      mapOptions.rotateControl = false;
      mapOptions.bearing = 0;
    }

    const map = L.map('map', mapOptions).setView([currentLat, currentLng], 15);

    // Pane khusus Pin Pelanggan DI DALAM _rotatePane agar pin menempel 100% menyatu dengan layer rotasi peta!
    // Tidak ada kalkulasi JS saat digeser maupun diputar — GPU memutar tile + rute + pin sekaligus dalam satu layer.
    const pinPaneParent = (map._rotate && map._rotatePane) ? map._rotatePane : map._mapPane;
    const customerPinPane = map.createPane('customerPinPane', pinPaneParent);
    customerPinPane.style.zIndex = 550;
    customerPinPane.style.pointerEvents = 'none';

    // Subclass Marker yang menempel langsung pada layer rotasi (_rotatePane)
    const AttachedPinMarker = L.Marker.extend({
      getEvents: function() {
        const events = {
          zoom: this.update,
          viewreset: this.update
        };
        if (this._zoomAnimated) {
          events.zoomanim = this._animateZoom;
        }
        return events;
      },
      _setPos: function(pos) {
        if (this._icon) {
          L.DomUtil.setPosition(this._icon, pos);
        }
        this._zIndex = pos.y + (this.options.zIndexOffset || 0);
        this._resetZIndex();
      },
      _animateZoom: function(opt) {
        const pos = this._map._latLngToNewLayerPoint(this._latlng, opt.zoom, opt.center).round();
        this._setPos(pos);
      }
    });

    setTimeout(function() { if (map && typeof map.invalidateSize === 'function') map.invalidateSize(false); }, 150);
    setTimeout(function() { if (map && typeof map.invalidateSize === 'function') map.invalidateSize(false); }, 600);

    // Opsi Tile Layer Ringan (keepBuffer 2 menghemat 4x memori GPU dibanding 6, bebas macet saat geser)
    const tileOptions = {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      updateWhenZooming: false,
      updateWhenIdle: true,
      keepBuffer: 2,
      detectRetina: false,
    };

    const googleRoads = L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', tileOptions);
    const googleHybrid = L.tileLayer('https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', tileOptions);

    let currentLayer = 'roads';
    googleRoads.addTo(map);

    function toggleLayer() {
      const chipLayer = document.getElementById('chip-layer');
      if (currentLayer === 'roads') {
        map.removeLayer(googleRoads);
        googleHybrid.addTo(map);
        currentLayer = 'hybrid';
        if (chipLayer) {
          chipLayer.classList.add('active');
          chipLayer.innerText = '🗺️ Peta Jalan';
        }
      } else {
        map.removeLayer(googleHybrid);
        googleRoads.addTo(map);
        currentLayer = 'roads';
        if (chipLayer) {
          chipLayer.classList.remove('active');
          chipLayer.innerText = '🛰️ Peta Satelit';
        }
      }
    }
    document.getElementById('chip-layer').addEventListener('click', toggleLayer);

    // 3. Marker GPS Saya & Canvas Renderer Tunggal (Padding 0.45: hemat ~40% VRAM GPU namun tetap aman diputar 360 derajat)
    const routeCanvasRenderer = L.canvas({ padding: 0.45, tolerance: 0 });
    let gpsRadarMarker = null;
    let gpsAccuracyCircle = null;
    let gpsHeadingConeEl = null;
    let isProgrammaticMove = false;

    function createOrUpdateGpsMarker(lat, lng, accuracy, heading) {
      if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return;
      currentLat = lat;
      currentLng = lng;
      userGpsLat = lat;
      userGpsLng = lng;

      const acc = (typeof accuracy === 'number' && accuracy > 0 && accuracy < 150) ? accuracy : 15;

      if (!gpsRadarMarker) {
        const gpsIcon = L.divIcon({
          className: 'gps-ring-container',
          html: '<div class="gps-dot-wrap">' +
                  '<div class="gps-marker-ring"><div class="gps-marker-core"></div></div>' +
                  '<div id="gps-heading-cone" class="gps-heading-cone">' +
                    '<svg viewBox="0 0 16 16" width="16" height="16">' +
                      '<polygon points="8,0 15,15 8,11 1,15" fill="#2563EB" />' +
                    '</svg>' +
                  '</div>' +
                '</div>',
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        });
        // Gunakan AttachedPinMarker di dalam customerPinPane (_rotatePane) agar titik GPS biru 100% presisi
        // tepat di koordinat jalan asli (0 piksel meleset di segala level zoom & rotasi!)
        gpsRadarMarker = new AttachedPinMarker([lat, lng], {
          icon: gpsIcon,
          pane: 'customerPinPane',
          zIndexOffset: 3000,
          interactive: false
        }).addTo(map);
        gpsHeadingConeEl = document.getElementById('gps-heading-cone');
      } else {
        gpsRadarMarker.setLatLng([lat, lng]);
      }

      if (!gpsAccuracyCircle) {
        gpsAccuracyCircle = L.circle([lat, lng], {
          renderer: routeCanvasRenderer,
          radius: acc,
          color: '#2563eb',
          weight: 1.2,
          fillColor: '#3b82f6',
          fillOpacity: 0.08,
          interactive: false,
        }).addTo(map);
      } else {
        gpsAccuracyCircle.setLatLng([lat, lng]);
        gpsAccuracyCircle.setRadius(acc);
      }

      if (typeof heading === 'number' && !isNaN(heading) && heading >= 0) {
        applyHeadingUpdate(heading);
      }
    }

    // Hanya tampilkan titik GPS biru jika koordinat GPS asli sudah tersedia (bukan koordinat fallback default!)
    if (HAS_REAL_INIT_GPS && typeof userGpsLat === 'number' && typeof userGpsLng === 'number' && !isNaN(userGpsLat) && !isNaN(userGpsLng)) {
      createOrUpdateGpsMarker(userGpsLat, userGpsLng, 15, null);
    }

    // 4. Rute Jalan Biru PDAM yang DIKUNCI per Bulan (Sesuai Jalan Riil & Tidak Berubah saat GPS/Map Bergerak)
    let initialCustomers = ${JSON.stringify(sanitizedCustomers)};
    if (!Array.isArray(initialCustomers)) initialCustomers = [];

    let customerMarkers = [];
    let canvasOverviewDots = [];
    let mountedMarkerMap = new Map(); // id -> AttachedPinMarker (untuk viewport culling pada data besar)
    const VIRTUAL_CULL_THRESHOLD = 60;
    const MAX_VISIBLE_DOM_PINS = 65;

    let routeBgPolyline = null;
    let routePolyline = null;
    let lockedRoadPoints = null;
    let lockedRouteDistance = 0;
    let lockedRouteSignature = '';
    let isRouteLocked = false;
    let isRouteVisible = true;
    let currentValidCustomers = [];
    let isFetchingRoute = false;
    let routeFetchToken = 0;

    let lastPanLat = null;
    let lastPanLng = null;
    let hasReceivedNativeGps = false;
    let hasFittedInitialBounds = false;
    let userHasInteractedWithMap = false;

    // Perhitungan jarak meter antara dua koordinat (Haversine)
    function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
      const R = 6371000;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    }

    // Helper Pusatkan Peta Membingkai Seluruh Titik Pelanggan Rute Terkunci
    function fitMapToRoute(force) {
      if (!map) return;
      if (!force && (hasFittedInitialBounds || userHasInteractedWithMap)) {
        return;
      }
      hasFittedInitialBounds = true;

      try {
        if (typeof map.invalidateSize === 'function') map.invalidateSize(false);
      } catch (e) {}

      const points = [];
      if (Array.isArray(currentValidCustomers) && currentValidCustomers.length > 0) {
        for (let i = 0; i < currentValidCustomers.length; i++) {
          const c = currentValidCustomers[i];
          if (typeof c.lat === 'number' && typeof c.lng === 'number' && !isNaN(c.lat) && !isNaN(c.lng) && c.lat !== 0 && c.lng !== 0) {
            points.push([c.lat, c.lng]);
          }
        }
      }

      if (points.length === 0) {
        if (typeof userGpsLat === 'number' && typeof userGpsLng === 'number' && !isNaN(userGpsLat)) {
          map.setView([userGpsLat, userGpsLng], 15);
        }
        return;
      }

      try {
        const bounds = L.latLngBounds(points);
        if (bounds && bounds.isValid()) {
          isProgrammaticMove = true;
          map.fitBounds(bounds, { padding: [55, 55], maxZoom: 16 });
          setTimeout(function() { isProgrammaticMove = false; }, 700);
        }
      } catch (e) {
        console.warn('Gagal fitBounds:', e);
      }
    }
    window.fitMapToRoute = fitMapToRoute;

    // Menggambar Garis Rute Biru PDAM di atas Canvas Tunggal (Satu Layer dengan Tile & Pin)
    function updateRouteDisplay(points) {
      if (!Array.isArray(points) || points.length < 2 || !isRouteVisible) {
        if (routeBgPolyline) { map.removeLayer(routeBgPolyline); routeBgPolyline = null; }
        if (routePolyline) { map.removeLayer(routePolyline); routePolyline = null; }
        return;
      }

      if (!routeBgPolyline) {
        routeBgPolyline = L.polyline(points, {
          renderer: routeCanvasRenderer,
          color: '#FFFFFF',
          weight: 9,
          opacity: 0.92,
          lineJoin: 'round',
          lineCap: 'round',
          smoothFactor: 1.5,
          interactive: false,
        }).addTo(map);
      } else {
        if (!map.hasLayer(routeBgPolyline)) routeBgPolyline.addTo(map);
        routeBgPolyline.setLatLngs(points);
      }

      if (!routePolyline) {
        routePolyline = L.polyline(points, {
          renderer: routeCanvasRenderer,
          color: '#0284c7',
          weight: 5.5,
          opacity: 0.96,
          lineJoin: 'round',
          lineCap: 'round',
          smoothFactor: 1.5,
          interactive: false,
        }).addTo(map);
      } else {
        if (!map.hasLayer(routePolyline)) routePolyline.addTo(map);
        routePolyline.setLatLngs(points);
      }
    }

    // Hash ringan untuk kunci cache rute jalan terkunci per bulan
    function computeRouteSignature(custList) {
      if (!Array.isArray(custList) || custList.length === 0) return '';
      const parts = custList.map(function(c) {
        return Number(c.origLat !== undefined ? c.origLat : c.lat).toFixed(5) + ',' + Number(c.origLng !== undefined ? c.origLng : c.lng).toFixed(5);
      });
      parts.sort();
      const raw = PERIOD_KEY + '|' + parts.join(';');
      let h = 5381;
      for (let i = 0; i < raw.length; i++) {
        h = ((h << 5) + h) ^ raw.charCodeAt(i);
      }
      return PERIOD_KEY + '_' + custList.length + '_' + (h >>> 0).toString(36);
    }

    // Urutkan titik pelanggan secara spasial (Nearest-Neighbor + 2-opt ringan) agar rute biru mengalir rapi mengikuti jalan tanpa zig-zag
    function buildOrderedRoadWaypoints(validTargets) {
      // 1. Gabungkan titik pelanggan yang sangat berdekatan (<= 15 m) agar waypoint OSRM efisien
      const uniquePts = [];
      for (let i = 0; i < validTargets.length; i++) {
        const lat = validTargets[i].origLat !== undefined ? validTargets[i].origLat : validTargets[i].lat;
        const lng = validTargets[i].origLng !== undefined ? validTargets[i].origLng : validTargets[i].lng;
        let isNearExisting = false;
        for (let j = 0; j < uniquePts.length; j++) {
          if (Math.abs(uniquePts[j][0] - lat) < 0.00014 && Math.abs(uniquePts[j][1] - lng) < 0.00014) {
            isNearExisting = true;
            break;
          }
        }
        if (!isNearExisting) {
          uniquePts.push([lat, lng]);
        }
      }

      if (uniquePts.length <= 2) {
        return uniquePts;
      }

      // 2. Pilih titik awal deterministik (paling barat-utara agar rute bulan selalu konsisten 100% setiap dibuka)
      let startIdx = 0;
      for (let i = 1; i < uniquePts.length; i++) {
        if (uniquePts[i][1] < uniquePts[startIdx][1] ||
            (uniquePts[i][1] === uniquePts[startIdx][1] && uniquePts[i][0] > uniquePts[startIdx][0])) {
          startIdx = i;
        }
      }

      // 3. Nearest-Neighbor chain
      const visited = new Uint8Array(uniquePts.length);
      const order = [uniquePts[startIdx]];
      visited[startIdx] = 1;
      let curr = uniquePts[startIdx];

      for (let step = 1; step < uniquePts.length; step++) {
        let bestIdx = -1;
        let bestDistSq = Infinity;
        for (let i = 0; i < uniquePts.length; i++) {
          if (visited[i]) continue;
          const dLat = uniquePts[i][0] - curr[0];
          const dLng = uniquePts[i][1] - curr[1];
          const dSq = dLat * dLat + dLng * dLng;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestIdx = i;
          }
        }
        if (bestIdx === -1) break;
        visited[bestIdx] = 1;
        curr = uniquePts[bestIdx];
        order.push(curr);
      }

      // 4. Optimasi 2-opt ringan untuk menghilangkan jalur menyilang (dibatasi agar instan < 3ms)
      const n = order.length;
      if (n >= 4 && n <= 160) {
        let improved = true;
        let passes = 0;
        while (improved && passes < 15) {
          improved = false;
          passes++;
          for (let i = 0; i < n - 2; i++) {
            for (let k = i + 2; k < n - 1; k++) {
              const d1 =
                Math.hypot(order[i][0] - order[i + 1][0], order[i][1] - order[i + 1][1]) +
                Math.hypot(order[k][0] - order[k + 1][0], order[k][1] - order[k + 1][1]);
              const d2 =
                Math.hypot(order[i][0] - order[k][0], order[i][1] - order[k][1]) +
                Math.hypot(order[i + 1][0] - order[k + 1][0], order[i + 1][1] - order[k + 1][1]);
              if (d2 + 1e-7 < d1) {
                let left = i + 1;
                let right = k;
                while (left < right) {
                  const tmp = order[left];
                  order[left] = order[right];
                  order[right] = tmp;
                  left++;
                  right--;
                }
                improved = true;
              }
            }
          }
        }
      }

      return order;
    }

    // Fetch satu potongan rute jalan dari OSRM dengan failover 2 server & timeout aman
    function fetchWithTimeout(url, timeoutMs) {
      return new Promise(function(resolve, reject) {
        let settled = false;
        const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        const timer = setTimeout(function() {
          if (!settled) {
            settled = true;
            if (controller) {
              try { controller.abort(); } catch (e) {}
            }
            reject(new Error('Timeout'));
          }
        }, timeoutMs);

        fetch(url, controller ? { signal: controller.signal } : {})
          .then(function(res) {
            clearTimeout(timer);
            if (!settled) {
              settled = true;
              if (!res.ok) reject(new Error('HTTP ' + res.status));
              else resolve(res.json());
            }
          })
          .catch(function(err) {
            clearTimeout(timer);
            if (!settled) {
              settled = true;
              reject(err);
            }
          });
      });
    }

    async function fetchOsrmSegment(segmentPts) {
      if (!segmentPts || segmentPts.length < 2) return null;
      const waypoints = segmentPts.map(function(pt) {
        return pt[1].toFixed(6) + ',' + pt[0].toFixed(6);
      }).join(';');

      const servers = [
        'https://router.project-osrm.org/route/v1/driving/',
        'https://routing.openstreetmap.de/routed-car/route/v1/driving/'
      ];

      for (let s = 0; s < servers.length; s++) {
        try {
          const url = servers[s] + waypoints + '?overview=simplified&geometries=geojson';
          const data = await fetchWithTimeout(url, 8500);
          if (data && data.code === 'Ok' && data.routes && data.routes[0] && data.routes[0].geometry && Array.isArray(data.routes[0].geometry.coordinates)) {
            const coords = data.routes[0].geometry.coordinates.map(function(pt) {
              return [pt[1], pt[0]];
            });
            return {
              points: coords,
              distance: data.routes[0].distance || 0
            };
          }
        } catch (err) {
          // Coba server cadangan berikutnya
        }
      }
      return null;
    }

    function readCachedLockedRoute(sig) {
      if (!sig) return null;
      try {
        const raw = window.localStorage.getItem('pdam_locked_route_v1_' + sig);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.points) && parsed.points.length >= 2) {
          return parsed;
        }
      } catch (e) {}
      return null;
    }

    function saveCachedLockedRoute(sig, points, distance) {
      if (!sig || !Array.isArray(points) || points.length < 2) return;
      try {
        // Batasi jumlah cache agar localStorage tetap bersih & ringan (maksimal 6 periode terakhir)
        const prefix = 'pdam_locked_route_v1_';
        const existingKeys = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.indexOf(prefix) === 0) existingKeys.push(k);
        }
        if (existingKeys.length >= 6) {
          for (let i = 0; i < existingKeys.length - 5; i++) {
            window.localStorage.removeItem(existingKeys[i]);
          }
        }
        const compactPoints = points.map(function(pt) {
          return [Number(pt[0].toFixed(5)), Number(pt[1].toFixed(5))];
        });
        window.localStorage.setItem(prefix + sig, JSON.stringify({
          points: compactPoints,
          distance: Math.round(distance || 0)
        }));
      } catch (e) {}
    }

    function updateRouteChipLabel(distMeters, custCount, isLoading) {
      const chip = document.getElementById('chip-rute');
      if (!chip || !isRouteVisible) return;
      if (isLoading) {
        chip.innerText = '🛣️ Memuat Rute Jalan...';
        chip.classList.add('active');
        return;
      }
      if (typeof distMeters === 'number' && distMeters > 0) {
        const distFormatted = distMeters < 1000
          ? Math.round(distMeters) + ' m'
          : (distMeters / 1000).toFixed(1) + ' km';
        chip.innerText = '🔒 Rute Terkunci: ' + distFormatted;
      } else {
        chip.innerText = '🔒 Rute Terkunci (' + custCount + ' Pelanggan)';
      }
      chip.classList.add('active');
    }

    // Bangun & KUNCI rute jalan biru mengikuti jalan riil untuk seluruh pelanggan bulan terpilih
    async function buildAndLockRoadRoute(custList, shouldFitBounds) {
      if (!isRouteVisible) return;
      if (!Array.isArray(custList) || custList.length === 0) {
        lockedRoadPoints = null;
        isRouteLocked = false;
        updateRouteDisplay(null);
        return;
      }

      const validTargets = custList.filter(function(c) {
        return typeof c.lat === 'number' && typeof c.lng === 'number' && !isNaN(c.lat) && !isNaN(c.lng) && c.lat !== 0 && c.lng !== 0;
      });
      if (validTargets.length === 0) return;

      const sig = computeRouteSignature(validTargets);

      // Jika rute untuk bulan & daftar pelanggan ini SUDAH DIKUNCI, jangan pernah ubah atau fetch ulang!
      if (isRouteLocked && lockedRouteSignature === sig && Array.isArray(lockedRoadPoints) && lockedRoadPoints.length >= 2) {
        updateRouteDisplay(lockedRoadPoints);
        updateRouteChipLabel(lockedRouteDistance, validTargets.length, false);
        return;
      }

      // 1. Cek cache lokal: jika rute bulan ini sudah pernah dikunci sebelumnya, muat INSTAN tanpa delay jaringan
      const cached = readCachedLockedRoute(sig);
      if (cached) {
        lockedRoadPoints = cached.points;
        lockedRouteDistance = cached.distance || 0;
        lockedRouteSignature = sig;
        isRouteLocked = true;
        updateRouteDisplay(lockedRoadPoints);
        updateRouteChipLabel(lockedRouteDistance, validTargets.length, false);
        if (shouldFitBounds && !userHasInteractedWithMap && !hasFittedInitialBounds) {
          fitMapToRoute(false);
        }
        return;
      }

      // 2. Susun urutan jalan untuk seluruh pelanggan tagihan bulan ini
      let orderedWaypoints = buildOrderedRoadWaypoints(validTargets);

      // Jika hanya ada 1 titik pelanggan dan posisi awal GPS berada dalam jarak wajar (<= 40 km), buat rute jalan menuju pelanggan tersebut
      if (orderedWaypoints.length === 1 && typeof userGpsLat === 'number' && typeof userGpsLng === 'number' && userGpsLat !== 0) {
        const d = calculateDistanceMeters(userGpsLat, userGpsLng, orderedWaypoints[0][0], orderedWaypoints[0][1]);
        if (d > 20 && d <= 40000) {
          orderedWaypoints = [[userGpsLat, userGpsLng], orderedWaypoints[0]];
        }
      }

      if (shouldFitBounds && !userHasInteractedWithMap && !hasFittedInitialBounds) {
        fitMapToRoute(false);
      }

      if (orderedWaypoints.length < 2) {
        lockedRoadPoints = null;
        lockedRouteSignature = sig;
        isRouteLocked = true;
        updateRouteDisplay(null);
        updateRouteChipLabel(0, validTargets.length, false);
        return;
      }

      const myToken = ++routeFetchToken;
      isFetchingRoute = true;
      updateRouteChipLabel(0, validTargets.length, true);

      // 3. Pecah menjadi beberapa potongan (maks 20 titik/potongan) agar SELURUH pelanggan terhubung mengikuti jalan asli
      const CHUNK_SIZE = 20;
      const stitchedRoadPoints = [];
      let totalDistMeters = 0;
      let anyOsrmSuccess = false;

      // Filter segmen jika ada lompatan koordinat ekstrem (> 60 km) agar tidak menggagalkan seluruh rute
      const continuousGroups = [];
      let currentGroup = [orderedWaypoints[0]];
      for (let i = 1; i < orderedWaypoints.length; i++) {
        const prev = orderedWaypoints[i - 1];
        const curr = orderedWaypoints[i];
        const jumpDist = calculateDistanceMeters(prev[0], prev[1], curr[0], curr[1]);
        if (jumpDist > 60000) {
          if (currentGroup.length >= 2) continuousGroups.push(currentGroup);
          currentGroup = [curr];
        } else {
          currentGroup.push(curr);
        }
      }
      if (currentGroup.length >= 2) continuousGroups.push(currentGroup);

      for (let g = 0; g < continuousGroups.length; g++) {
        const grp = continuousGroups[g];
        let idx = 0;
        while (idx < grp.length - 1) {
          if (myToken !== routeFetchToken) {
            isFetchingRoute = false;
            return;
          }
          const endIdx = Math.min(idx + CHUNK_SIZE, grp.length);
          const chunk = grp.slice(idx, endIdx);
          const res = await fetchOsrmSegment(chunk);
          if (myToken !== routeFetchToken) {
            isFetchingRoute = false;
            return;
          }

          if (res && res.points && res.points.length >= 2) {
            anyOsrmSuccess = true;
            totalDistMeters += (res.distance || 0);
            const startPush = (stitchedRoadPoints.length > 0 && idx > 0) ? 1 : 0;
            for (let p = startPush; p < res.points.length; p++) {
              stitchedRoadPoints.push(res.points[p]);
            }
          } else {
            // Jika potongan gagal (misal tidak ada internet), sambung titik potongan ini sebagai cadangan
            const startPush = (stitchedRoadPoints.length > 0 && idx > 0) ? 1 : 0;
            for (let p = startPush; p < chunk.length; p++) {
              stitchedRoadPoints.push(chunk[p]);
            }
          }

          if (endIdx >= grp.length) break;
          idx = endIdx - 1; // Overlap 1 titik agar sambungan rute jalan mulus tanpa putus
        }
      }

      isFetchingRoute = false;
      if (myToken !== routeFetchToken) return;

      const finalPoints = stitchedRoadPoints.length >= 2 ? stitchedRoadPoints : orderedWaypoints;
      lockedRoadPoints = finalPoints;
      lockedRouteDistance = totalDistMeters;
      lockedRouteSignature = sig;
      isRouteLocked = true; // KUNCI RUTE! Tidak akan berubah meski GPS bergerak atau peta digeser/diputar

      updateRouteDisplay(lockedRoadPoints);
      updateRouteChipLabel(totalDistMeters, validTargets.length, false);

      if (anyOsrmSuccess) {
        saveCachedLockedRoute(sig, finalPoints, totalDistMeters);
      }
    }

    // 5. Foto Persil Action
    window.triggerShowFotoPersilById = function(id) {
      const found = currentValidCustomers.find(function(c) { return String(c.id) === String(id); });
      if (found) {
        triggerShowFotoPersil(found);
      }
    };

    function triggerShowFotoPersil(cust) {
      if (!cust) return;
      const payload = {
        type: 'OPEN_FOTO_PERSIL',
        id: cust.id,
        noSmb: cust.noSmb || '',
        nama: cust.nama || '',
        fotoPersil: cust.fotoPersil || null
      };

      let sent = false;
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        sent = true;
      }
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(JSON.stringify(payload), '*');
        sent = true;
      }

      if (!sent) {
        showStandalonePhotoModal(cust);
      }
    }

    function showStandalonePhotoModal(cust) {
      const modal = document.getElementById('standalone-photo-modal');
      const title = document.getElementById('standalone-modal-title');
      const body = document.getElementById('standalone-modal-body');
      const closeBtn = document.getElementById('standalone-modal-close');
      if (!modal || !title || !body) return;

      const smb = cust.noSmb || cust.nama || 'Pelanggan';
      title.innerText = 'Foto Persil - SMB ' + smb;
      if (cust.fotoPersil) {
        body.innerHTML = '<img src="' + cust.fotoPersil + '" style="max-width:100%; max-height:55vh; border-radius:10px; object-fit:contain;" alt="Foto Persil" />';
      } else {
        body.innerHTML = '<div style="color:#64748B; font-size:13px; padding:24px; font-weight:500;">Foto persil untuk No. SMB ' + smb + ' belum tersedia.</div>';
      }
      modal.style.display = 'flex';
      if (closeBtn) {
        closeBtn.onclick = function() { modal.style.display = 'none'; };
      }
      modal.onclick = function(e) {
        if (e.target === modal) modal.style.display = 'none';
      };
    }

    // 6. Pembuatan Pin Pelanggan Ultra-Ringan (Menempel pada Layer Rotasi _rotatePane)
    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function createAttachedCustomerMarker(cust, idx) {
      const smbRaw = (cust.noSmb || '').trim();
      const cleanSmb = smbRaw.replace(/^SMB[-:\\s_]*/i, '').trim();
      const displaySmb = cleanSmb || smbRaw || cust.nama || ('Pelanggan ' + (idx + 1));

      const pinIcon = L.divIcon({
        className: 'attached-customer-pin',
        html: '<div class="pin-upright">' +
                '<div class="pin-anchor">' +
                  '<div class="pin-badge">' + escapeHtml(displaySmb) + '</div>' +
                  '<div class="pin-stem"></div>' +
                  '<div class="pin-dot"></div>' +
                '</div>' +
              '</div>',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        popupAnchor: [0, -34]
      });

      const m = new AttachedPinMarker([cust.lat, cust.lng], {
        icon: pinIcon,
        pane: 'customerPinPane',
        zIndexOffset: 100 + (idx % 500)
      });
      m._cust = cust;

      const handleSmbAction = function(ev) {
        if (ev && ev.originalEvent && typeof ev.originalEvent.stopPropagation === 'function') {
          ev.originalEvent.stopPropagation();
        }
        if (!m.isPopupOpen()) {
          m.openPopup();
        }
        triggerShowFotoPersil(cust);
      };

      const popupEl = document.createElement('div');
      popupEl.style.cssText = 'font-size:13px; color:#07326E; text-align:center; padding:4px 8px; cursor:pointer; min-width:130px;';
      popupEl.innerHTML =
        '<div style="font-weight:800; font-size:13px; color:#07326E;">' + escapeHtml(displaySmb) + '</div>' +
        '<div style="font-size:11px; color:#64748B; margin:2px 0;">' + escapeHtml(cust.nama || '') + '</div>' +
        '<div style="font-size:11px; color:#0284C7; margin-top:4px; font-weight:700; background:#E0F2FE; padding:3px 6px; border-radius:6px;">📷 Lihat Foto Persil</div>';
      popupEl.onclick = handleSmbAction;
      m.bindPopup(popupEl);
      m.on('click', handleSmbAction);

      return m;
    }

    function clearAllCustomerLayers() {
      mountedMarkerMap.forEach(function(m) {
        try { map.removeLayer(m); } catch (e) {}
      });
      mountedMarkerMap.clear();
      customerMarkers.forEach(function(m) {
        try { map.removeLayer(m); } catch (e) {}
      });
      customerMarkers = [];
      canvasOverviewDots.forEach(function(d) {
        try { map.removeLayer(d); } catch (e) {}
      });
      canvasOverviewDots = [];
    }

    // Viewport Culling untuk daftar pelanggan besar (> 60) agar scroll/geser tetap 60 FPS
    let cullTimer = null;
    function syncVisibleCustomerPins() {
      if (!isRouteVisible || !map) return;
      if (currentValidCustomers.length <= VIRTUAL_CULL_THRESHOLD) return;

      const bounds = map.getBounds().pad(0.45);
      const center = map.getCenter();
      const inView = [];

      for (let i = 0; i < currentValidCustomers.length; i++) {
        const cust = currentValidCustomers[i];
        if (bounds.contains([cust.lat, cust.lng])) {
          const dLat = cust.lat - center.lat;
          const dLng = cust.lng - center.lng;
          inView.push({ cust: cust, idx: i, distSq: dLat * dLat + dLng * dLng });
        }
      }

      if (inView.length > MAX_VISIBLE_DOM_PINS) {
        inView.sort(function(a, b) { return a.distSq - b.distSq; });
        inView.length = MAX_VISIBLE_DOM_PINS;
      }

      const desiredIds = new Set();
      for (let i = 0; i < inView.length; i++) {
        desiredIds.add(inView[i].cust.id);
      }

      // Hapus pin yang keluar jauh dari layar
      mountedMarkerMap.forEach(function(marker, id) {
        if (!desiredIds.has(id) && !marker.isPopupOpen()) {
          map.removeLayer(marker);
          mountedMarkerMap.delete(id);
          if (marker._cust) marker._cust._marker = null;
        }
      });

      // Tambah pin yang masuk area layar
      for (let i = 0; i < inView.length; i++) {
        const item = inView[i];
        if (!mountedMarkerMap.has(item.cust.id)) {
          const m = createAttachedCustomerMarker(item.cust, item.idx);
          m.addTo(map);
          item.cust._marker = m;
          mountedMarkerMap.set(item.cust.id, m);
        }
      }
    }

    function scheduleSyncVisiblePins() {
      if (currentValidCustomers.length <= VIRTUAL_CULL_THRESHOLD) return;
      if (cullTimer) clearTimeout(cullTimer);
      cullTimer = setTimeout(syncVisibleCustomerPins, 100);
    }

    function renderRealCustomerMarkers(rawList, isInitial) {
      clearAllCustomerLayers();

      if (!Array.isArray(rawList)) return;

      const parseVal = function(v) {
        if (v === null || v === undefined) return null;
        if (typeof v === 'number') return (!isNaN(v) && isFinite(v) && v !== 0) ? v : null;
        if (typeof v === 'string') {
          const s = v.trim().replace(',', '.');
          if (!s || s === '-' || s === '0' || s.toLowerCase() === 'null' || s.toLowerCase() === 'nan') return null;
          const num = parseFloat(s);
          return (!isNaN(num) && isFinite(num) && num !== 0) ? num : null;
        }
        return null;
      };

      const sanitizeLatLng = function(rawLat, rawLng) {
        if (rawLat === null || rawLng === null) return null;
        let lat = rawLat;
        let lng = rawLng;
        if (lat > 50 && lng < 20) {
          const temp = lat;
          lat = lng;
          lng = temp;
        }
        if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat !== 0 || lng !== 0)) {
          return { lat: lat, lng: lng };
        }
        return null;
      };

      const validList = rawList.map(function(c, idx) {
        if (!c) return null;
        let lat = null;
        let lng = null;

        const directLat = parseVal(c.lat !== undefined ? c.lat : c.latitude);
        const directLng = parseVal(c.lng !== undefined ? c.lng : c.longitude);
        const directRes = sanitizeLatLng(directLat, directLng);
        if (directRes) {
          lat = directRes.lat;
          lng = directRes.lng;
        } else if (c.koordinat && typeof c.koordinat === 'string') {
          const cleanStr = c.koordinat.replace(/[()]/g, '').trim();
          if (cleanStr && cleanStr !== '-' && cleanStr !== '0' && cleanStr !== '0,0' && cleanStr !== '0, 0') {
            const parts = cleanStr.includes(';') ? cleanStr.split(';') : cleanStr.split(',');
            if (parts.length >= 2) {
              const strRes = sanitizeLatLng(parseVal(parts[0]), parseVal(parts[1]));
              if (strRes) {
                lat = strRes.lat;
                lng = strRes.lng;
              }
            }
          }
        } else if (c._coords && typeof c._coords === 'object') {
          const coordsRes = sanitizeLatLng(
            parseVal(c._coords.lat !== undefined ? c._coords.lat : c._coords.latitude),
            parseVal(c._coords.lng !== undefined ? c._coords.lng : c._coords.longitude)
          );
          if (coordsRes) {
            lat = coordsRes.lat;
            lng = coordsRes.lng;
          }
        }

        if (lat === null || lng === null) return null;

        return {
          id: String(c.id || c.tagihanId || ('cust_' + idx)),
          nama: c.nama || c.name || 'Pelanggan',
          noSmb: c.noSmb || c.smb || c.nomorSmb || c.no_smb || c.nosmb || '',
          fotoPersil: c.fotoPersil || null,
          origLat: lat,
          origLng: lng,
          lat: lat,
          lng: lng
        };
      }).filter(Boolean);

      currentValidCustomers = validList;

      // Anti-tertumpuk mikro (~8m) untuk pelanggan berkoordinat identik / sangat berdekatan (<= 12m)
      const threshold = 0.00012;
      const offsetDistance = 0.000075;
      const assigned = new Set();

      for (let i = 0; i < validList.length; i++) {
        if (assigned.has(i)) continue;
        const group = [i];
        assigned.add(i);

        for (let j = i + 1; j < validList.length; j++) {
          if (assigned.has(j)) continue;
          const dLat = Math.abs(validList[i].lat - validList[j].lat);
          const dLng = Math.abs(validList[i].lng - validList[j].lng);
          if (dLat < threshold && dLng < threshold) {
            group.push(j);
            assigned.add(j);
          }
        }

        if (group.length > 1) {
          const count = group.length;
          group.forEach(function(itemIdx, k) {
            const angle = (count === 2)
              ? (k === 0 ? Math.PI : 0)
              : ((2 * Math.PI * k) / count - Math.PI / 2);

            const latOffset = offsetDistance * Math.sin(angle);
            const lngOffset = offsetDistance * Math.cos(angle) / Math.cos(validList[itemIdx].lat * Math.PI / 180);

            validList[itemIdx].lat += latOffset;
            validList[itemIdx].lng += lngOffset;
          });
        }
      }

      if (validList.length <= VIRTUAL_CULL_THRESHOLD) {
        // <= 60 pelanggan: pasang semua pin ultra-ringan sekali saja (0 DOM churn saat geser/putar)
        for (let idx = 0; idx < validList.length; idx++) {
          const cust = validList[idx];
          const m = createAttachedCustomerMarker(cust, idx);
          m.addTo(map);
          cust._marker = m;
          customerMarkers.push(m);
        }
      } else {
        // > 60 pelanggan: gambar titik Canvas ringan untuk seluruh pelanggan + viewport culling pin SMB
        for (let idx = 0; idx < validList.length; idx++) {
          const cust = validList[idx];
          const dot = L.circleMarker([cust.lat, cust.lng], {
            renderer: routeCanvasRenderer,
            radius: 5,
            color: '#FFFFFF',
            weight: 1.5,
            fillColor: '#0284c7',
            fillOpacity: 0.95,
            interactive: false
          }).addTo(map);
          canvasOverviewDots.push(dot);
        }
      }

      if (validList.length > 0) {
        const shouldFit = isInitial && !userHasInteractedWithMap && !hasFittedInitialBounds;
        if (shouldFit) {
          fitMapToRoute(false);
        }
        if (validList.length > VIRTUAL_CULL_THRESHOLD) {
          syncVisibleCustomerPins();
        }
        // Bangun & KUNCI rute biru mengikuti jalan riil
        buildAndLockRoadRoute(validList, shouldFit);
      } else {
        lockedRoadPoints = null;
        isRouteLocked = false;
        updateRouteDisplay(null);
        const chip = document.getElementById('chip-rute');
        if (chip) chip.innerText = '🔒 Rute Terkunci (0 Pelanggan)';
      }
    }

    // Klik chip "Rute Terkunci": pusatkan kembali kamera ke seluruh rute bulan ini tanpa mengubah garis rute
    function toggleRoute() {
      isRouteVisible = true;
      disableFollowUser();
      if (lockedRoadPoints && lockedRoadPoints.length >= 2) {
        updateRouteDisplay(lockedRoadPoints);
      }
      userHasInteractedWithMap = false;
      fitMapToRoute(true);
    }
    document.getElementById('chip-rute').addEventListener('click', toggleRoute);

    // 7. Menerima Update GPS Real-Time (Ikuti posisi saya secara real-time & halus saat bergerak; rute biru tetap terkunci!)
    window.handleLocationUpdate = function(lat, lng, accuracy, heading) {
      if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) return;
      hasReceivedNativeGps = true;

      userGpsLat = lat;
      userGpsLng = lng;
      currentLat = lat;
      currentLng = lng;

      // Selalu perbarui posisi marker GPS biru secara real-time
      createOrUpdateGpsMarker(lat, lng, accuracy, heading);

      if (followUser) {
        const chipFollow = document.getElementById('chip-follow');
        if (chipFollow && chipFollow.innerText !== '🎯 Ikuti Posisi Saya (Aktif)') {
          chipFollow.classList.add('following');
          chipFollow.innerText = '🎯 Ikuti Posisi Saya (Aktif)';
        }
      }

      if (isMapZooming || isUserTouching || (map && map._animatingZoom)) {
        pendingLocationUpdate = { lat: lat, lng: lng, accuracy: accuracy, heading: heading };
        return;
      }

      // Smooth Camera Follow: Otomatis ikuti posisi pengguna saat bergerak secara real-time
      if (followUser && map) {
        // Saat GPS pertama kali terkunci di area layanan (<= 50 km dari pelanggan, atau belum ada pelanggan), langsung pusatkan ke posisi saya
        if (!hasCenteredOnInitialGps) {
          hasCenteredOnInitialGps = true;
          let isNearRoute = true;
          if (Array.isArray(currentValidCustomers) && currentValidCustomers.length > 0) {
            const dFirst = calculateDistanceMeters(lat, lng, currentValidCustomers[0].lat, currentValidCustomers[0].lng);
            isNearRoute = dFirst <= 50000;
          }
          if (isNearRoute) {
            lastPanLat = lat;
            lastPanLng = lng;
            isProgrammaticMove = true;
            if (programmaticMoveTimer) clearTimeout(programmaticMoveTimer);
            const targetZoom = Math.max(map.getZoom(), 17);
            map.setView([lat, lng], targetZoom, { animate: true, duration: 0.5 });
            programmaticMoveTimer = setTimeout(function() { isProgrammaticMove = false; }, 650);
            return;
          }
        }

        let distFromLastPan = 999;
        if (lastPanLat !== null && lastPanLng !== null) {
          distFromLastPan = calculateDistanceMeters(lastPanLat, lastPanLng, lat, lng);
        }
        const mapCenter = map.getCenter();
        const distFromCamera = mapCenter ? calculateDistanceMeters(mapCenter.lat, mapCenter.lng, lat, lng) : 999;

        if (distFromLastPan >= 1.0 || distFromCamera >= 4.0) {
          lastPanLat = lat;
          lastPanLng = lng;
          isProgrammaticMove = true;
          if (programmaticMoveTimer) clearTimeout(programmaticMoveTimer);
          map.panTo([lat, lng], { animate: true, duration: 0.45, easeLinearity: 0.25 });
          programmaticMoveTimer = setTimeout(function() { isProgrammaticMove = false; }, 550);
        }
      }
    };

    // Update data pelanggan secara dinamis dari native/web (hanya rebuild jika daftar/koordinat benar-benar berubah)
    let lastCustCoordFingerprint = '';
    let lastCustFullFingerprint = '';

    function buildCoordFingerprint(list) {
      if (!Array.isArray(list)) return '';
      return list.map(function(c) {
        if (!c) return '';
        const id = c.id || c.tagihanId || c.noSmb || '';
        const lat = c.lat !== undefined ? c.lat : c.latitude;
        const lng = c.lng !== undefined ? c.lng : c.longitude;
        return id + ':' + lat + ':' + lng;
      }).join('|');
    }

    function buildFullFingerprint(list) {
      if (!Array.isArray(list)) return '';
      return list.map(function(c) {
        if (!c) return '';
        const id = c.id || c.tagihanId || c.noSmb || '';
        const lat = c.lat !== undefined ? c.lat : c.latitude;
        const lng = c.lng !== undefined ? c.lng : c.longitude;
        const foto = c.fotoPersil ? '1' : '0';
        return id + ':' + lat + ':' + lng + ':' + foto;
      }).join('|');
    }

    window.updateCustomersData = function(data) {
      let parsed = data;
      while (typeof parsed === 'string') {
        try { parsed = JSON.parse(parsed); } catch (e) { break; }
      }
      if (!Array.isArray(parsed)) return;

      const newFullFp = buildFullFingerprint(parsed);
      if (newFullFp && newFullFp === lastCustFullFingerprint) {
        return;
      }

      const newCoordFp = buildCoordFingerprint(parsed);
      lastCustFullFingerprint = newFullFp;

      // Jika daftar & koordinat pelanggan masih sama persis (misal hanya foto persil diperbarui),
      // cukup perbarui fotoPersil di memori tanpa merender ulang pin atau membuka kunci rute!
      if (newCoordFp && newCoordFp === lastCustCoordFingerprint && currentValidCustomers.length === parsed.length) {
        const fotoById = {};
        for (let i = 0; i < parsed.length; i++) {
          const item = parsed[i];
          if (item) {
            const k = String(item.id || item.tagihanId || '');
            if (k) fotoById[k] = item.fotoPersil || null;
          }
        }
        for (let i = 0; i < currentValidCustomers.length; i++) {
          const c = currentValidCustomers[i];
          if (Object.prototype.hasOwnProperty.call(fotoById, c.id)) {
            c.fotoPersil = fotoById[c.id];
          }
        }
        return;
      }

      lastCustCoordFingerprint = newCoordFp;
      isRouteLocked = false;
      lockedRoadPoints = null;
      renderRealCustomerMarkers(parsed, false);
    };

    // 8. Logika Rotasi Peta & Arah Hadap (Heading-Up & Free 2-Finger Rotation)
    let currentHeading = null;
    let isHeadingFollowActive = false;
    let lastBearingApplied = 0;

    function applyHeadingUpdate(heading) {
      if (typeof heading !== 'number' || isNaN(heading) || heading < 0) return;
      currentHeading = (heading % 360 + 360) % 360;

      if (!gpsHeadingConeEl) {
        gpsHeadingConeEl = document.getElementById('gps-heading-cone');
      }
      if (gpsHeadingConeEl) {
        gpsHeadingConeEl.style.display = 'block';
        // Karena marker GPS berada di dalam _rotatePane, arah Utara selalu 0 deg terhadap peta:
        // panah otomatis menunjuk tepat ke arah kompas asli di segala sudut rotasi!
        gpsHeadingConeEl.style.transform = 'rotate(' + Math.round(currentHeading) + 'deg)';
      }

      if (isHeadingFollowActive && map.setBearing && !isMapZooming && !isUserTouching && !(map && map._animatingZoom)) {
        const diff = Math.abs((currentHeading - lastBearingApplied + 540) % 360 - 180);
        if (diff >= 4.0) {
          lastBearingApplied = currentHeading;
          map.setBearing(-currentHeading);
        }
      }
    }

    window.handleHeadingUpdate = function(heading) {
      applyHeadingUpdate(heading);
    };

    map.on('rotate', function() {
      const bearing = map.getBearing ? map.getBearing() : 0;
      // Kunci seluruh pin nomor SMB agar selalu tegak (0° terhadap layar) meski peta diputar 360°
      if (customerPinPane) {
        customerPinPane.style.setProperty('--map-counter-rot', (-bearing) + 'deg');
      }
    });

    map.on('rotatestart', function() {
      if (!isProgrammaticMove) {
        userHasInteractedWithMap = true;
      }
      if (isHeadingFollowActive) {
        isHeadingFollowActive = false;
        const chipHeading = document.getElementById('chip-heading');
        if (chipHeading) {
          chipHeading.classList.remove('following');
          chipHeading.innerText = '🧭 Sesuai Arah';
        }
      }
    });

    function toggleHeadingFollow() {
      isHeadingFollowActive = !isHeadingFollowActive;
      const chipHeading = document.getElementById('chip-heading');
      if (isHeadingFollowActive) {
        if (chipHeading) {
          chipHeading.classList.add('following');
          chipHeading.innerText = '🧭 Sesuai Arah (Aktif)';
        }
        if (currentHeading !== null && map.setBearing) {
          lastBearingApplied = currentHeading;
          map.setBearing(-currentHeading);
        }
      } else {
        if (chipHeading) {
          chipHeading.classList.remove('following');
          chipHeading.innerText = '🧭 Sesuai Arah';
        }
      }
    }
    document.getElementById('chip-heading').addEventListener('click', toggleHeadingFollow);

    // Dengarkan pesan postMessage dari parent iframe / webview
    function handleMessageEvent(event) {
      let data = event.data;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch (e) { return; }
      }
      if (data && data.type === 'UPDATE_LOCATION') {
        window.handleLocationUpdate(data.lat, data.lng, data.accuracy, data.heading);
      } else if (data && data.type === 'UPDATE_HEADING') {
        window.handleHeadingUpdate(data.heading);
      } else if (data && data.type === 'UPDATE_CUSTOMERS') {
        window.updateCustomersData(data.customers);
      } else if (data && data.type === 'REFRESH_MAP') {
        if (typeof refreshMapAndRoute === 'function') {
          refreshMapAndRoute();
        }
      }
    }
    window.addEventListener('message', handleMessageEvent);
    document.addEventListener('message', handleMessageEvent);

    // 9. Geolocation Browser (HANYA aktif di browser standalone, MATI di Native WebView agar tidak dobel sensor & berat)
    function triggerAutoGPS() {
      const isInsideNativeWebView = !!(window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function');
      if (isInsideNativeWebView) return;

      if (navigator.geolocation) {
        navigator.geolocation.watchPosition(
          function(pos) {
            if (hasReceivedNativeGps) return;
            window.handleLocationUpdate(
              pos.coords.latitude,
              pos.coords.longitude,
              pos.coords.accuracy,
              pos.coords.heading
            );
          },
          function() {},
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 3000 }
        );
      }

      if (window.DeviceOrientationEvent) {
        let lastOrientTime = 0;
        window.addEventListener('deviceorientation', function(e) {
          const now = Date.now();
          if (now - lastOrientTime < 250) return;
          lastOrientTime = now;
          let heading = null;
          if (typeof e.webkitCompassHeading === 'number') {
            heading = e.webkitCompassHeading;
          } else if (typeof e.alpha === 'number') {
            heading = (360 - e.alpha) % 360;
          }
          if (heading !== null && !isNaN(heading)) {
            applyHeadingUpdate(heading);
          }
        });
      }
    }
    triggerAutoGPS();

    // 10. Toggle Mode "Ikuti Posisi Saya"
    function toggleFollowUser() {
      const chipFollow = document.getElementById('chip-follow');
      if (!followUser) {
        followUser = true;
        if (chipFollow) {
          chipFollow.classList.add('following');
          chipFollow.innerText = '🎯 Ikuti Posisi Saya (Aktif)';
        }
        if (typeof userGpsLat === 'number' && typeof userGpsLng === 'number' && !isNaN(userGpsLat) && !isNaN(userGpsLng)) {
          hasCenteredOnInitialGps = true;
          lastPanLat = userGpsLat;
          lastPanLng = userGpsLng;
          isProgrammaticMove = true;
          if (programmaticMoveTimer) clearTimeout(programmaticMoveTimer);
          const targetZoom = Math.max(map.getZoom(), 17);
          map.flyTo([userGpsLat, userGpsLng], targetZoom, { duration: 0.65 });
          programmaticMoveTimer = setTimeout(function() { isProgrammaticMove = false; }, 750);
        } else {
          hasCenteredOnInitialGps = false;
          if (chipFollow) {
            chipFollow.innerText = '🎯 Mencari GPS...';
          }
          // Minta host Native segera mengambil fix GPS segar
          try {
            const reqPayload = JSON.stringify({ type: 'REQUEST_GPS' });
            if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
              window.ReactNativeWebView.postMessage(reqPayload);
            } else if (window.parent && window.parent !== window) {
              window.parent.postMessage(reqPayload, '*');
            }
          } catch (e) {}
        }
      } else {
        followUser = false;
        if (chipFollow) {
          chipFollow.classList.remove('following');
          chipFollow.innerText = '🎯 Ikuti Posisi Saya';
        }
      }
    }
    document.getElementById('chip-follow').addEventListener('click', toggleFollowUser);

    function disableFollowUser() {
      if (isProgrammaticMove || !followUser) return;
      followUser = false;
      const chipFollow = document.getElementById('chip-follow');
      if (chipFollow) {
        chipFollow.classList.remove('following');
        chipFollow.innerText = '🎯 Ikuti Posisi Saya';
      }
    }

    // Hanya geser manual 1 jari (drag) yang menghentikan auto-follow; zoom & rotasi 2 jari tetap mempertahankan auto-follow!
    map.on('dragstart', function() {
      if (!isProgrammaticMove) {
        userHasInteractedWithMap = true;
        disableFollowUser();
      }
    });

    map.on('moveend', function() {
      scheduleSyncVisiblePins();
    });

    map.on('zoomstart', function() {
      isMapZooming = true;
      if (!isProgrammaticMove) {
        userHasInteractedWithMap = true;
      }
    });

    map.on('zoomend', function() {
      isMapZooming = false;
      if (!isProgrammaticMove) {
        userHasInteractedWithMap = true;
      }
      scheduleSyncVisiblePins();
      if (pendingLocationUpdate) {
        const p = pendingLocationUpdate;
        pendingLocationUpdate = null;
        setTimeout(function() {
          if (!isMapZooming && !isUserTouching) {
            window.handleLocationUpdate(p.lat, p.lng, p.accuracy, p.heading);
          }
        }, 200);
      }
    });

    // Pastikan kanvas & rute terkunci tetap utuh saat kembali dari modal foto (TANPA fetch ulang)
    function refreshMapAndRoute() {
      if (isMapZooming || isUserTouching) return;
      if (map && typeof map.invalidateSize === 'function') {
        map.invalidateSize(false);
      }
      if (lockedRoadPoints && lockedRoadPoints.length >= 2 && isRouteVisible) {
        if (!routePolyline || !map.hasLayer(routePolyline)) {
          updateRouteDisplay(lockedRoadPoints);
        }
      }
    }

    const btnZoomIn = document.getElementById('btn-zoom-in');
    const btnZoomOut = document.getElementById('btn-zoom-out');
    if (btnZoomIn) {
      btnZoomIn.addEventListener('click', function(e) {
        e.stopPropagation();
        userHasInteractedWithMap = true;
        if (map) map.zoomIn(0.5);
      });
    }
    if (btnZoomOut) {
      btnZoomOut.addEventListener('click', function(e) {
        e.stopPropagation();
        userHasInteractedWithMap = true;
        if (map) map.zoomOut(0.5);
      });
    }

    window.refreshMapAndRoute = refreshMapAndRoute;
    window.addEventListener('resize', refreshMapAndRoute);
    document.addEventListener('visibilitychange', function() {
      if (document.visibilityState === 'visible') {
        refreshMapAndRoute();
      }
    });

    const mapEl = document.getElementById('map');
    if (mapEl) {
      mapEl.addEventListener('touchstart', function() {
        isUserTouching = true;
      }, { passive: true });

      mapEl.addEventListener('touchend', function(e) {
        if (!e.touches || e.touches.length === 0) {
          setTimeout(function() {
            isUserTouching = false;
            if (pendingLocationUpdate && !isMapZooming) {
              const p = pendingLocationUpdate;
              pendingLocationUpdate = null;
              window.handleLocationUpdate(p.lat, p.lng, p.accuracy, p.heading);
            }
          }, 180);
        }
      }, { passive: true });

      mapEl.addEventListener('touchcancel', function() {
        isUserTouching = false;
      }, { passive: true });
    }

    // 11. Fitur Pencarian Khusus Nomor SMB di Dalam Rute Tagihan
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const clearBtn = document.getElementById('clear-btn');
    const suggestionsList = document.getElementById('suggestions');
    let prevSearchVal = '';

    function formatSmbInput(text, prevText) {
      const isDeleting = text.length < (prevText ? prevText.length : 0);
      const digits = text.replace(/\\D/g, '').slice(0, 7);
      if (!digits) return '';
      if (digits.length <= 2) {
        if (!isDeleting && digits.length === 2) {
          return digits + '-';
        }
        return digits;
      }
      return digits.slice(0, 2) + '-' + digits.slice(2);
    }

    function filterCustomersBySmb(query) {
      if (!Array.isArray(currentValidCustomers) || currentValidCustomers.length === 0) return [];
      const cleanQuery = (query || '').trim().toLowerCase();
      if (!cleanQuery) return [];
      const queryDigits = cleanQuery.replace(/\\D/g, '');

      return currentValidCustomers.filter(function(cust) {
        const smb = String(cust.noSmb || cust.nama || '').trim().toLowerCase();
        const smbDigits = smb.replace(/\\D/g, '');
        return (
          smb.includes(cleanQuery) ||
          (queryDigits.length > 0 && smbDigits.includes(queryDigits))
        );
      });
    }

    function updateSmbSuggestions(query) {
      const matches = filterCustomersBySmb(query);
      suggestionsList.innerHTML = '';

      if (matches.length === 0) {
        suggestionsList.innerHTML = '<div class="suggestion-item" style="color:#ef4444; font-size:12px; padding:10px 14px; cursor:default;">Nomor SMB tidak ditemukan di dalam rute ini</div>';
        suggestionsList.style.display = 'block';
        return;
      }

      matches.slice(0, 8).forEach(function(cust) {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:9px 12px; cursor:pointer;';

        const smbFormatted = escapeHtml(cust.noSmb || 'SMB -');
        const nama = escapeHtml(cust.nama || 'Pelanggan');

        div.innerHTML =
          '<div style="display:flex; align-items:center; gap:8px; overflow:hidden;">' +
            '<span style="font-size:15px;">📍</span>' +
            '<div style="overflow:hidden;">' +
              '<div style="font-weight:700; color:#07326E; font-size:13px; white-space:nowrap;">' + smbFormatted + '</div>' +
              '<div style="font-size:11px; color:#64748B; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">' + nama + '</div>' +
            '</div>' +
          '</div>' +
          '<span style="font-size:11px; color:#0284C7; font-weight:600; background:#E0F2FE; padding:3px 9px; border-radius:12px; white-space:nowrap; margin-left:8px;">Buka</span>';

        div.addEventListener('click', function(ev) {
          ev.stopPropagation();
          selectAndFocusCustomer(cust);
        });

        suggestionsList.appendChild(div);
      });

      suggestionsList.style.display = 'block';
    }

    function selectAndFocusCustomer(cust) {
      if (!cust) return;
      userHasInteractedWithMap = true;
      disableFollowUser();

      // Pastikan marker pelanggan sudah terpasang di peta (khusus mode viewport culling > 60 pelanggan)
      let targetMarker = cust._marker || mountedMarkerMap.get(cust.id) || customerMarkers.find(function(m) { return m._cust && m._cust.id === cust.id; });
      if (!targetMarker) {
        const idx = currentValidCustomers.indexOf(cust);
        targetMarker = createAttachedCustomerMarker(cust, idx >= 0 ? idx : 0);
        targetMarker.addTo(map);
        cust._marker = targetMarker;
        if (currentValidCustomers.length > VIRTUAL_CULL_THRESHOLD) {
          mountedMarkerMap.set(cust.id, targetMarker);
        } else {
          customerMarkers.push(targetMarker);
        }
      }

      map.flyTo([cust.lat, cust.lng], 18, { duration: 0.7 });

      if (targetMarker) {
        setTimeout(function() {
          if (!targetMarker.isPopupOpen()) {
            targetMarker.openPopup();
          }
        }, 350);
      }

      if (cust.noSmb) {
        searchInput.value = cust.noSmb;
        prevSearchVal = cust.noSmb;
        clearBtn.style.display = 'block';
      }
      suggestionsList.style.display = 'none';
    }

    searchInput.addEventListener('input', function() {
      const formatted = formatSmbInput(this.value, prevSearchVal);
      this.value = formatted;
      prevSearchVal = formatted;

      if (formatted.trim().length > 0) {
        clearBtn.style.display = 'block';
        updateSmbSuggestions(formatted);
      } else {
        clearBtn.style.display = 'none';
        suggestionsList.style.display = 'none';
      }
    });

    clearBtn.addEventListener('click', function(ev) {
      ev.stopPropagation();
      searchInput.value = '';
      prevSearchVal = '';
      clearBtn.style.display = 'none';
      suggestionsList.style.display = 'none';
      searchInput.focus();
    });

    function doSearch() {
      const query = searchInput.value.trim();
      if (!query) return;

      const matches = filterCustomersBySmb(query);
      if (matches.length > 0) {
        selectAndFocusCustomer(matches[0]);
      } else {
        suggestionsList.innerHTML = '<div class="suggestion-item" style="color:#ef4444; font-size:12px; padding:10px 14px; cursor:default;">Nomor SMB tidak ditemukan di dalam rute ini</div>';
        suggestionsList.style.display = 'block';
      }
    }

    searchBtn.addEventListener('click', doSearch);
    searchInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') doSearch();
    });

    document.addEventListener('click', function(e) {
      if (!e.target.closest('.search-box') && !e.target.closest('#suggestions')) {
        suggestionsList.style.display = 'none';
      }
    });

    // Inisialisasi sidik jari awal pelanggan
    lastCustCoordFingerprint = buildCoordFingerprint(initialCustomers);
    lastCustFullFingerprint = buildFullFingerprint(initialCustomers);

    // Panggil awal: render pin menempel & kunci rute jalan untuk bulan ini
    renderRealCustomerMarkers(initialCustomers, true);

    // Beri tahu Native/Web host bahwa peta & window.handleLocationUpdate sudah 100% siap menerima GPS real-time
    try {
      const readyPayload = JSON.stringify({ type: 'MAP_READY' });
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        window.ReactNativeWebView.postMessage(readyPayload);
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(readyPayload, '*');
      }
    } catch (e) {}
  </script>
</body>
</html>`;
}
