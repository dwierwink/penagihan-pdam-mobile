import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { getPickerMapHtml } from './generatePickerHtml';

function MapPicker({ style, initialCoords, onSelectCoords }) {
  const iframeRef = useRef(null);
  const onSelectCoordsRef = useRef(onSelectCoords);
  onSelectCoordsRef.current = onSelectCoords;

  // Simpan HTML awal di dalam ref agar iframe TIDAK PERNAH me-reload saat pin digeser atau GPS terupdate
  const htmlRef = useRef(null);
  if (!htmlRef.current) {
    htmlRef.current = getPickerMapHtml(initialCoords);
  }

  useEffect(() => {
    const handleWindowMessage = (event) => {
      let data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch (e) {
          return;
        }
      }
      if (data && (data.type === 'CONFIRM_COORD' || data.type === 'COORD_CHANGED') && onSelectCoordsRef.current) {
        onSelectCoordsRef.current(data.lat, data.lng, data.type === 'CONFIRM_COORD');
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, []);

  return (
    <View style={[styles.container, style]}>
      <iframe
        ref={iframeRef}
        title="Google Maps Picker Alamat Rumah"
        srcDoc={htmlRef.current}
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          borderRadius: 16,
        }}
        allow="geolocation *"
      />
    </View>
  );
}

export default React.memo(MapPicker);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
  },
});
