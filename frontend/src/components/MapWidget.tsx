import React, { useEffect, useRef, useState } from "react";

interface MapLayer {
  id: string;
  name: string;
  enabled: boolean;
  type: "geojson" | "vector" | "raster";
  url?: string;
  data?: any;
  style?: any;
}

interface MapFeature {
  id: string;
  type: "asset" | "shipment" | "alert" | "patient" | "claim";
  properties: any;
  geometry: any;
}

interface MapWidgetProps {
  layers?: MapLayer[];
  center?: [number, number];
  zoom?: number;
  selectedFeatureId?: string;
  onFeatureClick?: (feature: MapFeature) => void;
  onAreaSelect?: (bounds: any) => void;
  onLayerToggle?: (layerId: string, enabled: boolean) => void;
  height?: string;
}

export const MapWidget: React.FC<MapWidgetProps> = ({
  layers = [
    { id: "assets", name: "Assets", enabled: true, type: "geojson" },
    { id: "shipments", name: "Shipments", enabled: true, type: "geojson" },
    { id: "alerts", name: "Alerts", enabled: true, type: "geojson" }
  ],
  center = [37.7749, -122.4194],
  zoom = 10,
  selectedFeatureId,
  onFeatureClick,
  onAreaSelect,
  onLayerToggle,
  height = "400px"
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<any>(null);
  const [features, setFeatures] = useState<MapFeature[]>([]);

  // Mock features for demonstration
  const mockFeatures: MapFeature[] = [
    {
      id: "asset-1",
      type: "asset",
      properties: { name: "Hospital A", status: "active", capacity: 150 },
      geometry: { type: "Point", coordinates: [37.7749, -122.4194] }
    },
    {
      id: "shipment-1", 
      type: "shipment",
      properties: { id: "SH-001", status: "in-transit", eta: "2h" },
      geometry: { type: "Point", coordinates: [37.7849, -122.4094] }
    },
    {
      id: "alert-1",
      type: "alert",
      properties: { severity: "high", message: "Equipment failure", ars: 85 },
      geometry: { type: "Point", coordinates: [37.7649, -122.4294] }
    }
  ];

  useEffect(() => {
    if (!mapRef.current) return;

    // Initialize map placeholder
    const mapContainer = mapRef.current;
    mapContainer.innerHTML = `
      <div style="
        width: 100%; 
        height: 100%; 
        background: linear-gradient(135deg, #1a2332 0%, #0f1a2b 100%);
        border-radius: var(--radius-sm);
        position: relative;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      ">
        <!-- Map Header -->
        <div style="
          padding: 12px 16px;
          background: rgba(0,0,0,0.3);
          border-bottom: 1px solid rgba(255,255,255,0.1);
          display: flex;
          justify-content: space-between;
          align-items: center;
        ">
          <div style="color: var(--text-1); font-weight: 600; font-size: 14px;">
            Common Operating Picture
          </div>
          <div style="display: flex; gap: 8px;">
            ${layers.map(layer => `
              <button 
                onclick="toggleLayer('${layer.id}')"
                style="
                  padding: 4px 8px;
                  background: ${layer.enabled ? 'var(--primary)' : 'var(--glass)'};
                  color: ${layer.enabled ? 'white' : 'var(--muted)'};
                  border: none;
                  border-radius: 4px;
                  font-size: 12px;
                  cursor: pointer;
                "
              >
                ${layer.name}
              </button>
            `).join('')}
          </div>
        </div>
        
        <!-- Map Content -->
        <div style="
          flex: 1;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--muted);
          font-size: 14px;
        ">
          <div style="text-align: center;">
            <div style="font-size: 48px; margin-bottom: 16px;">🗺️</div>
            <div>Map placeholder — integrate Mapbox/Leaflet here</div>
            <div style="font-size: 12px; margin-top: 8px; opacity: 0.7;">
              Center: ${center[0].toFixed(4)}, ${center[1].toFixed(4)} | Zoom: ${zoom}
            </div>
          </div>
        </div>
        
        <!-- Feature Pins -->
        <div style="position: absolute; top: 60px; left: 0; right: 0; bottom: 0; pointer-events: none;">
          ${mockFeatures.map((feature, index) => {
            const colors = {
              asset: "var(--accent)",
              shipment: "var(--primary)", 
              alert: "var(--danger)",
              patient: "var(--warning)",
              claim: "var(--muted)"
            };
            return `
              <div 
                onclick="selectFeature('${feature.id}')"
                style="
                  position: absolute;
                  left: ${20 + (index * 15)}%;
                  top: ${30 + (index * 10)}%;
                  width: 12px;
                  height: 12px;
                  background: ${colors[feature.type] || 'var(--primary)'};
                  border: 2px solid white;
                  border-radius: 50%;
                  cursor: pointer;
                  pointer-events: all;
                  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                  transition: all 0.2s ease;
                "
                onmouseover="this.style.transform='scale(1.2)'"
                onmouseout="this.style.transform='scale(1)'"
                title="${feature.properties.name || feature.id}"
              />
            `;
          }).join('')}
        </div>
      </div>
    `;

    // Add event handlers
    (window as any).toggleLayer = (layerId: string) => {
      onLayerToggle?.(layerId, !layers.find(l => l.id === layerId)?.enabled);
    };

    (window as any).selectFeature = (featureId: string) => {
      const feature = mockFeatures.find(f => f.id === featureId);
      if (feature) {
        onFeatureClick?.(feature);
      }
    };

    setMapInstance(mapRef.current);
    setFeatures(mockFeatures);

  }, [layers, center, zoom, onFeatureClick, onLayerToggle]);

  return (
    <div 
      ref={mapRef}
      style={{
        height: height,
        borderRadius: "var(--radius-sm)",
        overflow: "hidden",
        border: "var(--border-1)",
        background: "var(--surface-800)"
      }}
      className="card"
    />
  );
};
