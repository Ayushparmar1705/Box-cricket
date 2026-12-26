import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapWebView from './MapWebView';

// Default fallback coordinates (Bengaluru sports hub)
const DEFAULT_LATITUDE = 12.9716;
const DEFAULT_LONGITUDE = 77.5946;

export type MapViewMode = 'dark' | 'satellite' | 'streets';

export interface LiveVenueMapProps {
  venueName: string;
  courtName?: string;
  address: string;
  latitude?: number;
  longitude?: number;
  googleMapLink?: string;
  height?: number;
}

// Calculate distance in km between two GPS coordinates using Haversine formula
function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

// Extract latitude & longitude from Google Maps URLs
function extractCoordsFromUrl(url?: string): { lat: number; lng: number } | null {
  if (!url) return null;
  try {
    const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) {
      return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
    }
    const qMatch = url.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (qMatch) {
      return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
    }
    const llMatch = url.match(/[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (llMatch) {
      return { lat: parseFloat(llMatch[1]), lng: parseFloat(llMatch[2]) };
    }
  } catch {
    // Ignore URL parse errors
  }
  return null;
}

export default function LiveVenueMap({
  venueName,
  courtName,
  address,
  latitude,
  longitude,
  googleMapLink,
  height = 240,
}: LiveVenueMapProps) {
  const [venueCoords, setVenueCoords] = useState<{ lat: number; lng: number }>({
    lat: latitude || DEFAULT_LATITUDE,
    lng: longitude || DEFAULT_LONGITUDE,
  });
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [viewMode, setViewMode] = useState<MapViewMode>('dark');
  const [isResolvingCoords, setIsResolvingCoords] = useState(true);
  const [isMapLoading, setIsMapLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 1. Resolve Venue GPS Coordinates
  useEffect(() => {
    let isMounted = true;

    const resolveCoordinates = async () => {
      // Option A: Direct Props
      if (latitude && longitude && !isNaN(latitude) && !isNaN(longitude)) {
        if (isMounted) {
          setVenueCoords({ lat: latitude, lng: longitude });
          setIsResolvingCoords(false);
        }
        return;
      }

      // Option B: Extract from Google Map link if available
      const parsed = extractCoordsFromUrl(googleMapLink);
      if (parsed) {
        if (isMounted) {
          setVenueCoords(parsed);
          setIsResolvingCoords(false);
        }
        return;
      }

      // Option C: Geocode address using free native expo-location
      if (address && address.trim().length > 3) {
        try {
          const geocoded = await Location.geocodeAsync(address);
          if (geocoded && geocoded.length > 0 && isMounted) {
            setVenueCoords({
              lat: geocoded[0].latitude,
              lng: geocoded[0].longitude,
            });
            setIsResolvingCoords(false);
            return;
          }
        } catch (err) {
          console.log('Address geocoding fallback:', err);
        }
      }

      // Fallback
      if (isMounted) {
        setIsResolvingCoords(false);
      }
    };

    resolveCoordinates();

    return () => {
      isMounted = false;
    };
  }, [latitude, longitude, address, googleMapLink]);

  // 2. Fetch User's Live Location
  useEffect(() => {
    let isMounted = true;

    const fetchUserLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;

        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        if (isMounted && pos?.coords) {
          setUserCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        }
      } catch (err) {
        console.log('Could not fetch user location for map:', err);
      }
    };

    fetchUserLocation();

    return () => {
      isMounted = false;
    };
  }, []);

  // Distance and estimated driving time
  const distanceInfo = useMemo(() => {
    if (!userCoords) return null;
    const km = calculateDistanceKm(
      userCoords.lat,
      userCoords.lng,
      venueCoords.lat,
      venueCoords.lng
    );
    const mins = Math.max(2, Math.round((km / 22) * 60));
    return { km, mins };
  }, [userCoords, venueCoords]);

  // Launch Native Turn-by-Turn Navigation
  const handleGetDirections = () => {
    const lat = venueCoords.lat;
    const lng = venueCoords.lng;
    const label = encodeURIComponent(venueName || 'Box Cricket Turf');

    if (Platform.OS === 'android') {
      const navUrl = `google.navigation:q=${lat},${lng}`;
      Linking.canOpenURL(navUrl)
        .then((supported) => {
          if (supported) {
            Linking.openURL(navUrl);
          } else {
            Linking.openURL(
              `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${label}`
            );
          }
        })
        .catch(() => {
          Linking.openURL(
            `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
          );
        });
    } else if (Platform.OS === 'ios') {
      const appleMapsUrl = `maps://app?daddr=${lat},${lng}&q=${label}`;
      Linking.canOpenURL(appleMapsUrl)
        .then((supported) => {
          if (supported) {
            Linking.openURL(appleMapsUrl);
          } else {
            Linking.openURL(
              `https://maps.apple.com/?daddr=${lat},${lng}&q=${label}`
            );
          }
        })
        .catch(() => {
          Linking.openURL(
            `https://maps.apple.com/?daddr=${lat},${lng}`
          );
        });
    } else {
      Linking.openURL(
        `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
      );
    }
  };

  // Open in Maps App
  const handleOpenInMaps = () => {
    if (googleMapLink) {
      Linking.openURL(googleMapLink);
      return;
    }
    const query = address
      ? encodeURIComponent(`${venueName}, ${address}`)
      : `${venueCoords.lat},${venueCoords.lng}`;
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
  };

  // Share Venue Location
  const handleShareLocation = async () => {
    try {
      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${venueCoords.lat},${venueCoords.lng}`;
      await Share.share({
        title: venueName,
        message: `🏏 Let's play cricket at ${venueName}!\n📍 ${address || 'Turf Location'}\n🗺️ Location link: ${mapUrl}`,
      });
    } catch (err: any) {
      Alert.alert('Share', err?.message || 'Could not share location');
    }
  };

  // Generate Custom Leaflet HTML with Multi-Mode View Styles
  const leafletHtml = useMemo(() => {
    const vLat = venueCoords.lat;
    const vLng = venueCoords.lng;
    const safeVenueName = JSON.stringify(venueName || 'Box Cricket Turf');
    const safeCourtName = JSON.stringify(courtName || 'Court');
    const safeAddress = JSON.stringify(address || 'Turf Location');
    const hasUser = Boolean(userCoords);
    const uLat = userCoords?.lat || 0;
    const uLng = userCoords?.lng || 0;
    const currentMode = viewMode;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          html, body, #map { width: 100%; height: 100%; background: #0A0F0D; }
          
          /* Custom Cricket Turf Marker */
          .turf-marker-wrapper {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .turf-marker {
            background: linear-gradient(135deg, #10B981, #047857);
            border: 3px solid #FFFFFF;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 16px rgba(16, 185, 129, 0.65);
            color: #FFFFFF;
            font-size: 18px;
            z-index: 2;
          }
          .turf-pulse {
            position: absolute;
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: rgba(16, 185, 129, 0.4);
            animation: pulse-ring 2.2s infinite ease-out;
            z-index: 1;
          }
          @keyframes pulse-ring {
            0% { transform: scale(1); opacity: 0.9; }
            70% { transform: scale(2.2); opacity: 0; }
            100% { transform: scale(2.5); opacity: 0; }
          }
          
          /* User Location Pulsing Dot */
          .user-marker {
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: #3B82F6;
            border: 3px solid #FFFFFF;
            box-shadow: 0 0 0 6px rgba(59, 130, 246, 0.35);
          }

          /* Clean Dark Mode Popup */
          .leaflet-popup-content-wrapper {
            background: rgba(15, 23, 42, 0.95);
            backdrop-filter: blur(8px);
            color: #F8FAFC;
            border-radius: 14px;
            border: 1px solid rgba(255, 255, 255, 0.15);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            padding: 6px;
            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.6);
          }
          .leaflet-popup-tip {
            background: rgba(15, 23, 42, 0.95);
          }
          .popup-header {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-bottom: 4px;
          }
          .popup-title {
            font-size: 14px;
            font-weight: 800;
            color: #10B981;
            letter-spacing: -0.2px;
          }
          .popup-court {
            display: inline-block;
            font-size: 11px;
            font-weight: 700;
            color: #F8FAFC;
            background: #064E3B;
            border: 1px solid #059669;
            border-radius: 6px;
            padding: 2px 7px;
            margin-bottom: 6px;
          }
          .popup-address {
            font-size: 11px;
            color: #94A3B8;
            line-height: 15px;
          }

          /* Custom Floating On-Map Action Buttons */
          .map-quick-bar {
            position: absolute;
            top: 12px;
            right: 12px;
            z-index: 1000;
            display: flex;
            flex-direction: column;
            gap: 8px;
          }
          .map-control-btn {
            background: rgba(15, 23, 42, 0.9);
            border: 1px solid rgba(255, 255, 255, 0.18);
            border-radius: 10px;
            width: 36px;
            height: 36px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #F8FAFC;
            font-size: 15px;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            user-select: none;
          }
        </style>
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      </head>
      <body>
        <div id="map"></div>

        <!-- Custom Map On-Screen Controls -->
        <div class="map-quick-bar">
          <button class="map-control-btn" title="Center Turf" onclick="centerVenue()">🎯</button>
          ${hasUser ? '<button class="map-control-btn" title="My Location" onclick="centerUser()">📍</button>' : ''}
        </div>

        <script>
          const vLat = ${vLat};
          const vLng = ${vLng};
          const hasUser = ${hasUser ? 'true' : 'false'};
          const uLat = ${uLat};
          const uLng = ${uLng};
          const venueName = ${safeVenueName};
          const courtName = ${safeCourtName};
          const address = ${safeAddress};
          const mode = "${currentMode}";

          // Initialize Map
          const map = L.map('map', {
            zoomControl: false,
            attributionControl: false
          });

          // Layer 1: Dark Mode Turf (CartoDB Dark Matter)
          const darkLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 20,
            subdomains: 'abcd'
          });

          // Layer 2: High-Resolution Satellite View (Esri World Imagery)
          const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19
          });

          // Layer 3: Clean Street Map (OpenStreetMap)
          const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19
          });

          // Apply selected Custom Map View
          if (mode === 'satellite') {
            satelliteLayer.addTo(map);
          } else if (mode === 'streets') {
            streetLayer.addTo(map);
          } else {
            darkLayer.addTo(map);
          }

          // Venue Custom Turf Icon
          const turfIcon = L.divIcon({
            className: 'custom-turf-pin',
            html: '<div class="turf-marker-wrapper"><div class="turf-pulse"></div><div class="turf-marker">🏏</div></div>',
            iconSize: [40, 40],
            iconAnchor: [20, 20],
            popupAnchor: [0, -22]
          });

          // Add Venue Marker & Detailed Popup
          const escapeHtml = (str) => String(str || '').replace(/[&<>"']/g, function(ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
          });
          const venueMarker = L.marker([vLat, vLng], { icon: turfIcon }).addTo(map);
          const popupHtml = '<div class="popup-header"><span class="popup-title">' + escapeHtml(venueName) + '</span></div>' +
                            (courtName ? '<div class="popup-court">🏏 ' + escapeHtml(courtName) + '</div>' : '') +
                            '<div class="popup-address">📍 ' + escapeHtml(address) + '</div>';
          venueMarker.bindPopup(popupHtml).openPopup();

          // If User location exists, add user dot & dashed route line
          if (hasUser) {
            const userIcon = L.divIcon({
              className: 'custom-user-pin',
              html: '<div class="user-marker"></div>',
              iconSize: [18, 18],
              iconAnchor: [9, 9]
            });
            L.marker([uLat, uLng], { icon: userIcon }).addTo(map);

            // Dashed connection line from user to venue
            L.polyline([[uLat, uLng], [vLat, vLng]], {
              color: '#10B981',
              weight: 3,
              dashArray: '6, 8',
              opacity: 0.85
            }).addTo(map);

            const bounds = L.latLngBounds([[uLat, uLng], [vLat, vLng]]);
            map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
          } else {
            map.setView([vLat, vLng], 15);
          }

          // Custom Actions
          window.centerVenue = function() {
            map.flyTo([vLat, vLng], 16, { duration: 1 });
            venueMarker.openPopup();
          };

          window.centerUser = function() {
            if (hasUser) {
              map.flyTo([uLat, uLng], 16, { duration: 1 });
            }
          };
        </script>
      </body>
      </html>
    `;
  }, [venueCoords, userCoords, venueName, courtName, address, viewMode]);

  return (
    <View style={styles.container}>
      {/* Header with Title and Fullscreen Action */}
      <View style={styles.headerRow}>
        <View style={styles.headerTitleBox}>
          <View style={styles.liveIndicatorDot} />
          <Text style={styles.headerTitle}>VENUE & COURT LOCATION</Text>
        </View>

        <TouchableOpacity
          style={styles.expandButton}
          onPress={() => setIsFullscreen(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="expand-outline" size={15} color="#059669" />
          <Text style={styles.expandButtonText}>Fullscreen</Text>
        </TouchableOpacity>
      </View>

      {/* Custom Map View Mode Switcher Pills */}
      <View style={styles.viewModeRow}>
        <TouchableOpacity
          style={[
            styles.viewModePill,
            viewMode === 'dark' && styles.viewModePillActive,
          ]}
          onPress={() => setViewMode('dark')}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="weather-night"
            size={14}
            color={viewMode === 'dark' ? '#FFFFFF' : '#475569'}
          />
          <Text
            style={[
              styles.viewModeText,
              viewMode === 'dark' && styles.viewModeTextActive,
            ]}
          >
            Turf Night
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.viewModePill,
            viewMode === 'satellite' && styles.viewModePillActive,
          ]}
          onPress={() => setViewMode('satellite')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="earth"
            size={13}
            color={viewMode === 'satellite' ? '#FFFFFF' : '#475569'}
          />
          <Text
            style={[
              styles.viewModeText,
              viewMode === 'satellite' && styles.viewModeTextActive,
            ]}
          >
            Satellite
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.viewModePill,
            viewMode === 'streets' && styles.viewModePillActive,
          ]}
          onPress={() => setViewMode('streets')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="map-outline"
            size={13}
            color={viewMode === 'streets' ? '#FFFFFF' : '#475569'}
          />
          <Text
            style={[
              styles.viewModeText,
              viewMode === 'streets' && styles.viewModeTextActive,
            ]}
          >
            Street View
          </Text>
        </TouchableOpacity>
      </View>

      {/* Map Container */}
      <View style={[styles.mapWrapper, { height }]}>
        {isResolvingCoords ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#10B981" />
            <Text style={styles.loadingText}>Locating venue coordinates...</Text>
          </View>
        ) : (
          <MapWebView
            html={leafletHtml}
            style={styles.webView}
            onLoadStart={() => setIsMapLoading(true)}
            onLoadEnd={() => setIsMapLoading(false)}
          />
        )}

        {isMapLoading && !isResolvingCoords && (
          <View style={styles.overlayLoading}>
            <ActivityIndicator size="small" color="#10B981" />
          </View>
        )}

        {/* Distance Badge Floating on Map */}
        {distanceInfo && (
          <View style={styles.distanceBadge}>
            <Ionicons name="navigate-circle" size={15} color="#10B981" />
            <Text style={styles.distanceBadgeText}>
              {distanceInfo.km} km away · ~{distanceInfo.mins} mins
            </Text>
          </View>
        )}
      </View>

      {/* Address Details Card */}
      <View style={styles.detailsCard}>
        <View style={styles.addressRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="location-sharp" size={18} color="#059669" />
          </View>
          <View style={styles.addressTextBox}>
            <Text style={styles.venueNameText} numberOfLines={1}>
              {venueName} {courtName ? `· ${courtName}` : ''}
            </Text>
            <Text style={styles.addressFullText} numberOfLines={2}>
              {address || 'Location details not provided'}
            </Text>
          </View>
        </View>

        {/* Action Buttons Row: Directions, Open in Maps, Share */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.directionsButton}
            onPress={handleGetDirections}
            activeOpacity={0.85}
          >
            <Ionicons name="navigate" size={16} color="#FFFFFF" />
            <Text style={styles.directionsButtonText}>Get Directions</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleOpenInMaps}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="google-maps" size={17} color="#334155" />
            <Text style={styles.secondaryButtonText}>Open in Maps</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleShareLocation}
            activeOpacity={0.8}
          >
            <Ionicons name="share-social-outline" size={18} color="#334155" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Fullscreen Map Modal */}
      <Modal
        visible={isFullscreen}
        animationType="slide"
        onRequestClose={() => setIsFullscreen(false)}
      >
        <View style={styles.fullscreenContainer}>
          {/* Fullscreen Top Header */}
          <View style={styles.fullscreenHeader}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setIsFullscreen(false)}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={22} color="#0F172A" />
            </TouchableOpacity>

            <View style={styles.fullscreenTitleBox}>
              <Text style={styles.fullscreenTitle} numberOfLines={1}>
                {venueName}
              </Text>
              <Text style={styles.fullscreenSub} numberOfLines={1}>
                {address}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.headerNavigateBtn}
              onPress={handleGetDirections}
              activeOpacity={0.8}
            >
              <Ionicons name="navigate" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Fullscreen Mode Switcher */}
          <View style={styles.fullscreenModeRow}>
            <TouchableOpacity
              style={[
                styles.fullscreenPill,
                viewMode === 'dark' && styles.fullscreenPillActive,
              ]}
              onPress={() => setViewMode('dark')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.fullscreenPillText,
                  viewMode === 'dark' && styles.fullscreenPillTextActive,
                ]}
              >
                🏟️ Turf Night
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.fullscreenPill,
                viewMode === 'satellite' && styles.fullscreenPillActive,
              ]}
              onPress={() => setViewMode('satellite')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.fullscreenPillText,
                  viewMode === 'satellite' && styles.fullscreenPillTextActive,
                ]}
              >
                🛰️ Satellite
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.fullscreenPill,
                viewMode === 'streets' && styles.fullscreenPillActive,
              ]}
              onPress={() => setViewMode('streets')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.fullscreenPillText,
                  viewMode === 'streets' && styles.fullscreenPillTextActive,
                ]}
              >
                🗺️ Streets
              </Text>
            </TouchableOpacity>
          </View>

          {/* Fullscreen Map */}
          <MapWebView
            html={leafletHtml}
            style={styles.fullscreenWebView}
          />

          {/* Fullscreen Bottom Float Bar */}
          <View style={styles.fullscreenBottomBar}>
            {distanceInfo && (
              <View style={styles.fullscreenDistancePill}>
                <Ionicons name="location" size={15} color="#10B981" />
                <Text style={styles.fullscreenDistanceText}>
                  {distanceInfo.km} km away · ~{distanceInfo.mins} mins drive
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.fullscreenNavAction}
              onPress={handleGetDirections}
              activeOpacity={0.88}
            >
              <Ionicons name="navigate" size={18} color="#FFFFFF" />
              <Text style={styles.fullscreenNavText}>Start Live Navigation</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  headerTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  liveIndicatorDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  headerTitle: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  expandButtonText: {
    color: '#059669',
    fontSize: 11,
    fontWeight: '700',
  },

  /* Custom View Mode Switcher */
  viewModeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  viewModePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
  },
  viewModePillActive: {
    backgroundColor: '#059669',
    borderColor: '#059669',
  },
  viewModeText: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '600',
  },
  viewModeTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  mapWrapper: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#0A0F0D',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    position: 'relative',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  webView: {
    flex: 1,
    backgroundColor: '#0A0F0D',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0A0F0D',
    gap: 8,
  },
  loadingText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '500',
  },
  overlayLoading: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    padding: 6,
    borderRadius: 12,
  },
  distanceBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  distanceBadgeText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressTextBox: {
    flex: 1,
  },
  venueNameText: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  addressFullText: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  directionsButton: {
    flex: 1,
    height: 42,
    backgroundColor: '#059669',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  directionsButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  secondaryButtonText: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '600',
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Fullscreen Modal Styles */
  fullscreenContainer: {
    flex: 1,
    backgroundColor: '#0A0F0D',
  },
  fullscreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 54 : 36,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenTitleBox: {
    flex: 1,
    marginHorizontal: 12,
  },
  fullscreenTitle: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '800',
  },
  fullscreenSub: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 1,
  },
  headerNavigateBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenModeRow: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    padding: 8,
    gap: 8,
    justifyContent: 'center',
  },
  fullscreenPill: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  fullscreenPillActive: {
    backgroundColor: '#059669',
  },
  fullscreenPillText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  fullscreenPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  fullscreenWebView: {
    flex: 1,
  },
  fullscreenBottomBar: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 36 : 20,
    left: 20,
    right: 20,
    gap: 10,
  },
  fullscreenDistancePill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  fullscreenDistanceText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  fullscreenNavAction: {
    height: 52,
    backgroundColor: '#059669',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  fullscreenNavText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
