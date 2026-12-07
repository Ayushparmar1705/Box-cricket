import React from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

export interface MapWebViewProps {
  html: string;
  style?: any;
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
}

export default function MapWebView({
  html,
  style,
  onLoadStart,
  onLoadEnd,
}: MapWebViewProps) {
  return (
    <WebView
      originWhitelist={['*']}
      source={{ html }}
      style={[styles.webView, style]}
      scrollEnabled={false}
      nestedScrollEnabled={true}
      onLoadStart={onLoadStart}
      onLoadEnd={onLoadEnd}
    />
  );
}

const styles = StyleSheet.create({
  webView: {
    flex: 1,
    backgroundColor: '#0E1612',
  },
});
