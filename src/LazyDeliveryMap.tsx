import { useState, Component, Suspense, lazy, type ReactNode } from "react";
import type { DeliveryRate, GeoPoint } from "./catalog";

const LazyMap = lazy(() =>
  import("./DeliveryMap").then((module) => ({ default: module.DeliveryMap })),
);

class MapBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="delivery-map map-loading" role="status">
        Não foi possível carregar o mapa. Recarregue esta página para tentar
        novamente.
      </div>
    ) : (
      this.props.children
    );
  }
}

export function DeliveryMap({
  center,
  zones,
  selectedPoint,
  onCenter,
  onSelectPoint,
}: {
  center: GeoPoint | null;
  zones: DeliveryRate[];
  selectedPoint?: GeoPoint | null;
  onCenter?: (point: GeoPoint) => void;
  onSelectPoint?: (point: GeoPoint) => void;
}) {
  const [show, open] = useState(false);
  if (!show)
    return (
      <button type="button" className="secondary" onClick={() => open(true)}>
        Carregar mapa
      </button>
    );
  return (
    <MapBoundary>
      <Suspense
        fallback={
          <div className="delivery-map map-loading">Carregando mapa…</div>
        }
      >
        <LazyMap
          center={center}
          zones={zones}
          selectedPoint={selectedPoint}
          onCenter={onCenter}
          onSelectPoint={onSelectPoint}
        />
      </Suspense>
    </MapBoundary>
  );
}
