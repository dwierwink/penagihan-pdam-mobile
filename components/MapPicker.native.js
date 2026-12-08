import React, { useMemo, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { getPickerMapHtml } from './generatePickerHtml';

function MapPicker({ style, initialCoords, onSelectCoords }) {
  const webViewRef = useRef(null);
  const onSelectCoordsRef = useRef(onSelectCoords);
  onSelectCoordsRef.current = onSelectCoords;

  // Simpan HTML awal di dalam ref agar WebView TIDAK PERNAH me-reload saat pin digeser atau GPS terupdate
  const htmlRef = useRef(null);
  if (!htmlRef.current) {
    htmlRef.current = getPickerMapHtml(initialCoords);
  }
  const webViewSource = useMemo(() => ({ html: htmlRef.current }), []);

  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data && (data.type === 'CONFIRM_COORD' || data.type === 'COORD_CHANGED') && onSelectCoordsRef.current) {
        onSelectCoordsRef.current(data.lat, data.lng, data.type === 'CONFIRM_COORD');
      }
    } catch (e) {
      console.warn('WebView message error:', e);
    }
  };

  return (
    <View style={[styles.container, style]}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={webViewSource}
        style={styles.webView}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        geolocationEnabled={true}
        androidLayerType="hardware"
        overScrollMode="never"
        bounces={false}
        scrollEnabled={false}
        mixedContentMode="always"
        startInLoadingState={true}
        onMessage={handleMessage}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#07326E" />
          </View>
        )}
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
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
});
