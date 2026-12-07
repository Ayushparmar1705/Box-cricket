
import { useEffect, useRef, useState } from "react";
import * as maptilersdk from "@maptiler/sdk";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import { Search, MapPin, Loader2, Navigation, Globe, Layers, LocateFixed } from "lucide-react";

const API_KEY = import.meta.env.VITE_MAPTILER_API_KEY;

export interface VenueLocation {
  address: string;
  latitude: number;
  longitude: number;
}

export interface VenuePickerProps {
  value?: VenueLocation | null;
  onChange: (location: VenueLocation) => void;
}
export type VenueLocationPickerProps = VenuePickerProps;

interface GeocodingFeature {
  id: string;
  place_name?: string;
  text?: string;
  center: [number, number];
}

export default function VenuePicker({
  value,
  onChange,
}: VenuePickerProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maptilersdk.Map | null>(null);
  const markerRef = useRef<maptilersdk.Marker | null>(null);

  const [query, setQuery] = useState(value?.address ?? "");
  const [results, setResults] = useState<GeocodingFeature[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mapMode, setMapMode] = useState<"hybrid" | "satellite" | "streets">("hybrid");

  const mapModeRef = useRef<"hybrid" | "satellite" | "streets">("hybrid");

  // Add 3D extruded buildings layer (Google Earth style)
  const add3DBuildingsLayer = (map: maptilersdk.Map, mode: "hybrid" | "satellite" | "streets") => {
    try {
      if (!API_KEY || map.getLayer("3d-buildings")) return;

      if (!map.getSource("openmaptiles")) {
        map.addSource("openmaptiles", {
          type: "vector",
          url: `https://api.maptiler.com/tiles/v3/tiles.json?key=${API_KEY}`,
        });
      }

      const layers = map.getStyle()?.layers || [];
      const labelLayerId = layers.find(
        (l) => l.type === "symbol" && (l.layout as any)?.["text-field"]
      )?.id;

      map.addLayer(
        {
          id: "3d-buildings",
          source: "openmaptiles",
          "source-layer": "building",
          type: "fill-extrusion",
          minzoom: 14,
          paint: {
            "fill-extrusion-color": mode === "streets" ? "#cbd5e1" : "#94a3b8",
            "fill-extrusion-height": [
              "interpolate",
              ["linear"],
              ["zoom"],
              14,
              0,
              14.5,
              ["coalesce", ["get", "render_height"], 12],
            ],
            "fill-extrusion-base": [
              "interpolate",
              ["linear"],
              ["zoom"],
              14,
              0,
              14.5,
              ["coalesce", ["get", "render_min_height"], 0],
            ],
            "fill-extrusion-opacity": mode === "streets" ? 0.78 : 0.52,
          },
        },
        labelLayerId
      );
    } catch (e) {
      console.warn("3D buildings layer skipped:", e);
    }
  };

  const placeDraggableMarker = (lng: number, lat: number) => {
    if (!mapRef.current) return;
    markerRef.current?.remove();
    const marker = new maptilersdk.Marker({ draggable: true, color: "#10b981" })
      .setLngLat([lng, lat])
      .addTo(mapRef.current);

    marker.on("dragend", () => {
      const lngLat = marker.getLngLat();
      onChange({
        address: query || value?.address || "",
        latitude: Number(lngLat.lat.toFixed(6)),
        longitude: Number(lngLat.lng.toFixed(6)),
      });
    });

    markerRef.current = marker;
  };

  useEffect(() => {
    if (!API_KEY || !mapContainer.current || mapRef.current) return;

    maptilersdk.config.apiKey = API_KEY;

    const initialLng = value ? value.longitude : 72.52904;
    const initialLat = value ? value.latitude : 23.04009;

    const map = new maptilersdk.Map({
      container: mapContainer.current,
      style: maptilersdk.MapStyle.HYBRID,
      center: [initialLng, initialLat],
      zoom: value ? 16 : 12,
      pitch: 45,
      projection: "globe",
      terrain: true,
      terrainControl: true,
      projectionControl: true,
    });

    mapRef.current = map;

    map.on("style.load", () => {
      add3DBuildingsLayer(map, mapModeRef.current);
    });

    if (value) {
      placeDraggableMarker(initialLng, initialLat);
    }

    // Allow owner to click anywhere on the 3D Earth map to pin exact turf location
    map.on("click", (e) => {
      const { lng, lat } = e.lngLat;
      placeDraggableMarker(lng, lat);
      onChange({
        address: query || value?.address || "",
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
      });
    });

    // Ensure map renders full width/height inside modals after open transition
    const resizeTimer = window.setTimeout(() => {
      map.resize();
    }, 250);

    return () => {
      window.clearTimeout(resizeTimer);
      markerRef.current?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Initialize the map once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMapModeChange = (mode: "hybrid" | "satellite" | "streets") => {
    setMapMode(mode);
    mapModeRef.current = mode;
    if (!mapRef.current) return;
    const styleMap = {
      hybrid: maptilersdk.MapStyle.HYBRID,
      satellite: maptilersdk.MapStyle.SATELLITE,
      streets: maptilersdk.MapStyle.STREETS,
    };
    mapRef.current.setStyle(styleMap[mode]);
  };

  // Reverse geocode lat/lng to readable address when user clicks map or uses GPS
  async function reverseGeocode(lat: number, lng: number): Promise<string> {
    try {
      if (API_KEY) {
        const res = await fetch(
          `https://api.maptiler.com/geocoding/${lng},${lat}.json?key=${API_KEY}&limit=1`
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.features?.[0]?.place_name) {
            return data.features[0].place_name;
          }
        }
      }
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      if (nomRes.ok) {
        const nomData = await nomRes.json();
        if (nomData?.display_name) return nomData.display_name;
      }
    } catch {
      // ignore
    }
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  }

  // Use browser GPS to jump straight to owner's current location
  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    setLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const addr = await reverseGeocode(lat, lng);
        setQuery(addr);
        setResults([]);
        onChange({ address: addr, latitude: lat, longitude: lng });
        if (mapRef.current) {
          placeDraggableMarker(lng, lat);
          mapRef.current.flyTo({ center: [lng, lat], zoom: 17, pitch: 45 });
        }
        setLoading(false);
      },
      () => {
        setError("Location permission denied. Please search area or click directly on the map.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function searchLocation() {
    const trimmed = query.trim();
    if (!trimmed) {
      setError("Please enter a location, Google Maps link, or lat,lng.");
      return;
    }

    // 1. Check if user pasted a Google Maps link or raw coordinates (e.g. "23.04009, 72.52904")
    const coordMatch = trimmed.match(/(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
    if (coordMatch) {
      const lat = Number(parseFloat(coordMatch[1]).toFixed(6));
      const lng = Number(parseFloat(coordMatch[2]).toFixed(6));
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        setLoading(true);
        setError("");
        setResults([]);
        const addr = await reverseGeocode(lat, lng);
        setQuery(addr);
        onChange({ address: addr, latitude: lat, longitude: lng });
        if (mapRef.current) {
          placeDraggableMarker(lng, lat);
          mapRef.current.flyTo({ center: [lng, lat], zoom: 17, pitch: 45 });
        }
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    setError("");
    setResults([]);

    try {
      let combined: GeocodingFeature[] = [];

      // 2. Try MapTiler Geocoding
      if (API_KEY) {
        const url = new URL(
          `https://api.maptiler.com/geocoding/${encodeURIComponent(trimmed)}.json`
        );
        url.searchParams.set("key", API_KEY);
        url.searchParams.set("limit", "5");
        url.searchParams.set("country", "in");
        url.searchParams.set("language", "en");

        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data.features)) {
            combined = data.features;
          }
        }
      }

      // 3. Fallback / supplement with OpenStreetMap Nominatim (much better for Indian flats, societies, buildings)
      if (combined.length < 3) {
        const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=6&q=${encodeURIComponent(trimmed)}`;
        const nomRes = await fetch(nomUrl);
        if (nomRes.ok) {
          const nomData = await nomRes.json();
          if (Array.isArray(nomData)) {
            const nomFeatures: GeocodingFeature[] = nomData.map((item: any) => ({
              id: `osm-${item.place_id}`,
              place_name: item.display_name,
              text: item.name || item.display_name,
              center: [parseFloat(item.lon), parseFloat(item.lat)],
            }));
            combined = [...combined, ...nomFeatures];
          }
        }
      }

      setResults(combined);

      if (!combined.length) {
        setError("Location not found. Try searching the nearby area/road, paste a Google Maps link, or click directly on the map.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  function selectLocation(place: GeocodingFeature) {
    const [longitude, latitude] = place.center;

    const location: VenueLocation = {
      address: place.place_name ?? place.text ?? query,
      latitude,
      longitude,
    };

    onChange(location);
    setQuery(location.address);
    setResults([]);
    setError("");

    if (mapRef.current) {
      placeDraggableMarker(longitude, latitude);

      mapRef.current.flyTo({
        center: [longitude, latitude],
        zoom: 17,
        pitch: 50,
      });
    }
  }

  return (
    <div className="venue-picker space-y-3">
      <label
        htmlFor="venue-location"
        className="block text-xs font-bold text-slate-700"
      >
        Search Venue Location
      </label>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            id="venue-location"
            className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void searchLocation();
              }
            }}
            placeholder="Search area, landmark, or address..."
          />
        </div>

        <button
          type="button"
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
          disabled={loading}
          onClick={() => void searchLocation()}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Searching...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>Search</span>
            </>
          )}
        </button>

        <button
          type="button"
          title="Use My Current GPS Location"
          className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
          disabled={loading}
          onClick={handleUseCurrentLocation}
        >
          <LocateFixed className="w-4 h-4 text-emerald-600" />
          <span className="hidden sm:inline">My Location</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      {results.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-sm overflow-hidden max-h-52 overflow-y-auto">
          {results.map((place) => (
            <button
              type="button"
              key={place.id}
              onClick={() => selectLocation(place)}
              className="w-full px-3.5 py-2.5 text-left text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors flex items-start gap-2.5 cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span className="font-medium leading-snug">
                {place.place_name ?? place.text}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
        {/* Google Earth-style Map Mode Switcher */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-white/15 shadow-lg">
          <button
            type="button"
            onClick={() => handleMapModeChange("hybrid")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              mapMode === "hybrid"
                ? "bg-emerald-500 text-white shadow-xs"
                : "text-slate-200 hover:text-white hover:bg-white/10"
            }`}
          >
            <Globe className="w-3 h-3" />
            <span>Earth 3D</span>
          </button>
          <button
            type="button"
            onClick={() => handleMapModeChange("satellite")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              mapMode === "satellite"
                ? "bg-emerald-500 text-white shadow-xs"
                : "text-slate-200 hover:text-white hover:bg-white/10"
            }`}
          >
            <span>Satellite</span>
          </button>
          <button
            type="button"
            onClick={() => handleMapModeChange("streets")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              mapMode === "streets"
                ? "bg-emerald-500 text-white shadow-xs"
                : "text-slate-200 hover:text-white hover:bg-white/10"
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>Streets</span>
          </button>
        </div>

        <div
          ref={mapContainer}
          className="w-full h-[350px]"
        />
      </div>

      <p className="text-[11px] text-slate-500">
        Tip: Search an area above, or click anywhere on the 3D Earth map / drag the green pin to mark your exact turf entrance.
      </p>

      {value && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Navigation className="w-3 h-3 text-emerald-600" />
              <span>Latitude</span>
            </label>
            <input
              className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono font-medium text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              type="number"
              step="any"
              value={value.latitude}
              onChange={(e) => onChange({ ...value, latitude: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Navigation className="w-3 h-3 text-emerald-600" />
              <span>Longitude</span>
            </label>
            <input
              className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono font-medium text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              type="number"
              step="any"
              value={value.longitude}
              onChange={(e) => onChange({ ...value, longitude: Number(e.target.value) })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
