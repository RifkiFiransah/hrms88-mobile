import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

interface Coord {
  latitude: number;
  longitude: number;
}

interface AbsensiMapProps {
  userCoord?: Coord | null;
  officeCoord: Coord;
  radiusMeters?: number;
}

export const AbsensiMap: React.FC<AbsensiMapProps> = ({
  userCoord,
  officeCoord,
  radiusMeters = 60,
}) => {
  const html = useMemo(() => {
    const officeLat = Number(officeCoord.latitude);
    const officeLng = Number(officeCoord.longitude);
    const hasUser =
      userCoord != null &&
      Number.isFinite(userCoord.latitude) &&
      Number.isFinite(userCoord.longitude);
    const userLat = hasUser ? Number(userCoord!.latitude) : null;
    const userLng = hasUser ? Number(userCoord!.longitude) : null;

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #e2e8f0; font-family: sans-serif; }
    .fallback { display: flex; align-items: center; justify-content: center; height: 100%; padding: 12px; text-align: center; color: #334155; font-size: 13px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function () {
      var mapEl = document.getElementById('map');
      if (typeof L === 'undefined') {
        mapEl.innerHTML = '<div class="fallback">Peta offline. Koordinat kantor: ${officeLat.toFixed(6)}, ${officeLng.toFixed(6)}</div>';
        return;
      }

      var office = [${officeLat}, ${officeLng}];
      var map = L.map('map', { zoomControl: true, attributionControl: false }).setView(office, 17);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
      }).addTo(map);

      L.circle(office, {
        color: '#2563eb',
        fillColor: '#3b82f6',
        fillOpacity: 0.18,
        radius: ${radiusMeters}
      }).addTo(map);

      var officeMarker = L.circleMarker(office, {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: '#ef4444',
        fillOpacity: 1
      }).addTo(map).bindPopup('Kantor');

      ${
        hasUser
          ? `
      var user = [${userLat}, ${userLng}];
      L.circleMarker(user, {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: '#2563eb',
        fillOpacity: 1
      }).addTo(map).bindPopup('Lokasi Anda');

      var bounds = L.latLngBounds([office, user]);
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 18 });
      `
          : `officeMarker.openPopup();`
      }
    })();
  </script>
</body>
</html>`;
  }, [officeCoord.latitude, officeCoord.longitude, userCoord?.latitude, userCoord?.longitude, radiusMeters]);

  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.map}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 200,
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 8,
  },
  map: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
