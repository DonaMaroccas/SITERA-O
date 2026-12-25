import { useEffect, useRef, useState } from "react";
import { Map as MapLibreMap, NavigationControl, setWorkerUrl, type MapMouseEvent, type GeoJSONSource } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { DeliveryRate, GeoPoint } from "./catalog";
import type { Feature, FeatureCollection, Point, Polygon } from "geojson";

setWorkerUrl(workerUrl);
const styleUrl = "https://tiles.openfreemap.org/styles/positron";
const empty: FeatureCollection = { type: "FeatureCollection", features: [] };
const emptyPoint: FeatureCollection<Point> = { type: "FeatureCollection", features: [] };

function circle(center: GeoPoint, radius: number) {
  const earth = 6371008.8;
  const lat1 = center.lat * Math.PI / 180;
  const lng1 = center.lng * Math.PI / 180;
  const points: number[][] = [];
  for (let i = 0; i <= 72; i++) {
    const bearing = i * 5 * Math.PI / 180;
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(radius / earth) + Math.cos(lat1) * Math.sin(radius / earth) * Math.cos(bearing));
    const lng2 = lng1 + Math.atan2(Math.sin(bearing) * Math.sin(radius / earth) * Math.cos(lat1), Math.cos(radius / earth) - Math.sin(lat1) * Math.sin(lat2));
    points.push([lng2 * 180 / Math.PI, lat2 * 180 / Math.PI]);
  }
  return points;
}

export function DeliveryMap({ center, zones, selectedPoint, onCenter, onSelectPoint }: {
  center: GeoPoint | null;
  zones: DeliveryRate[];
  selectedPoint?: GeoPoint | null;
  onCenter?: (point: GeoPoint) => void;
  onSelectPoint?: (point: GeoPoint) => void;
}) {
  const [failed, setFailed] = useState(false);
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const loaded = useRef(false);
  const props = useRef({ center, zones, selectedPoint, onCenter, onSelectPoint });
  props.current = { center, zones, selectedPoint, onCenter, onSelectPoint };

  const sync = () => {
    const instance = map.current;
    if (!instance || !loaded.current) return;
    const current = props.current;
    const features: Feature<Polygon, { color: string }>[] = current.center ? current.zones.map((zone, index) => ({
      type: "Feature" as const,
      properties: { color: ["#8138e8", "#e7a62b", "#2d9c77", "#df5477", "#307ac2"][index % 5] },
      geometry: { type: "Polygon" as const, coordinates: [circle(current.center!, zone.radiusMeters)] },
    })) : [];
    (instance.getSource("delivery-rates") as GeoJSONSource)?.setData({ type: "FeatureCollection", features });
    const depot: FeatureCollection<Point> = current.center ? { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [current.center.lng, current.center.lat] } }] } : emptyPoint;
    (instance.getSource("delivery-depot") as GeoJSONSource)?.setData(depot);
    const point: FeatureCollection<Point> = current.selectedPoint ? { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [current.selectedPoint.lng, current.selectedPoint.lat] } }] } : emptyPoint;
    (instance.getSource("delivery-customer") as GeoJSONSource)?.setData(point);
  };

  useEffect(() => {
    if (!element.current || map.current) return;
    const initial = center || { lat: -22.94, lng: -43.37 };
    let instance: MapLibreMap;
    try {
      instance = new MapLibreMap({
        container: element.current,
        style: styleUrl,
        center: [initial.lng, initial.lat],
        zoom: center ? 13 : 11,
      });
    } catch {
      setFailed(true);
      return;
    }
    instance.addControl(new NavigationControl({ showCompass: false }), "top-right");
    instance.on("load", () => {
      instance.addSource("delivery-rates", { type: "geojson", data: empty });
      instance.addLayer({ id: "delivery-rates-fill", type: "fill", source: "delivery-rates", paint: { "fill-color": ["get", "color"], "fill-opacity": 0.17 } });
      instance.addLayer({ id: "delivery-rates-line", type: "line", source: "delivery-rates", paint: { "line-color": ["get", "color"], "line-width": 2 } });
      instance.addSource("delivery-depot", { type: "geojson", data: empty });
      instance.addLayer({ id: "delivery-depot-point", type: "circle", source: "delivery-depot", paint: { "circle-radius": 8, "circle-color": "#8138e8", "circle-stroke-color": "#ffffff", "circle-stroke-width": 3 } });
      instance.addSource("delivery-customer", { type: "geojson", data: empty });
      instance.addLayer({ id: "delivery-customer-point", type: "circle", source: "delivery-customer", paint: { "circle-radius": 8, "circle-color": "#e64e45", "circle-stroke-color": "#ffffff", "circle-stroke-width": 3 } });
      loaded.current = true;
      sync();
    });
    instance.on("click", (event: MapMouseEvent) => {
      const point = { lat: event.lngLat.lat, lng: event.lngLat.lng };
      if (props.current.onSelectPoint) props.current.onSelectPoint(point);
      else props.current.onCenter?.(point);
    });
    map.current = instance;
    return () => { loaded.current = false; instance.remove(); map.current = null; };
  }, []);

  useEffect(() => { sync(); }, [center, zones, selectedPoint]);
  return failed
    ? <div className="delivery-map map-loading" role="status">O navegador não conseguiu iniciar o mapa. Recarregue a página para tentar novamente.</div>
    : <div className="delivery-map" ref={element} aria-label="Mapa interativo de entrega" />;
}
