import React from 'react';
import { StyleSheet, View } from 'react-native';

export interface MapWebViewProps {
  html: string;
  style?: any;
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
}

export default function MapWebView({
  html,
  style,
  onLoadEnd,
}: MapWebViewProps) {
  return (
    <View style={[styles.container, style]}>
      <iframe
        srcDoc={html}
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          backgroundColor: '#0E1612',
        }}
        onLoad={onLoadEnd}
        title="Live Venue Map"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#0E1612',
  },
});
