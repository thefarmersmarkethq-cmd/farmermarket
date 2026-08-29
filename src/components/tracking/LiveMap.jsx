import React, { useMemo, useId } from 'react';

const ANIMATION_CSS = `
@keyframes tracking-pulse {
  0% { r: 7; opacity: 0.45; }
  100% { r: 20; opacity: 0; }
}
.tracking-pulse { animation: tracking-pulse 2s ease-out infinite; transform-box: fill-box; transform-origin: center; }
.tracking-pin { transition: transform 400ms ease; }
`;

const StatusBadge = ({ status, className = '' }) => {
  const map = {
    Processing: { label: 'Processing', cls: 'bg-surface-container text-on-surface-variant' },
    'Picked Up': { label: 'Picked Up', cls: 'bg-secondary-container text-on-secondary-container' },
    'In Transit': { label: 'In Transit', cls: 'bg-primary-container text-on-primary-container' },
    Delivered: { label: 'Delivered', cls: 'bg-secondary text-on-secondary' },
    Cancelled: { label: 'Cancelled', cls: 'bg-error-container text-on-error-container' },
  };
  const s = map[status] || map.Processing;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-body font-bold ${s.cls} ${className}`}>
      {s.label}
    </span>
  );
};

const fitProjection = (points) => {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const latPad = (maxLat - minLat || 0.1) * 0.18;
  const lngPad = (maxLng - minLng || 0.1) * 0.18;
  const paddedMinLat = minLat - latPad, paddedMaxLat = maxLat + latPad;
  const paddedMinLng = minLng - lngPad, paddedMaxLng = maxLng + lngPad;

  const project = (lat, lng, w, h) => {
    const x = ((lng - paddedMinLng) / (paddedMaxLng - paddedMinLng || 1)) * w;
    const y = (1 - (lat - paddedMinLat) / (paddedMaxLat - paddedMinLat || 1)) * h;
    return [x, y];
  };
  return project;
};

const LiveMap = ({ deliveries = [], selectedId = null, onSelect, single = false, className = '' }) => {
  const uid = useId().replace(/[:]/g, '');
  const W = 800, H = 480;

  const { project, allPoints } = useMemo(() => {
    const pts = [];
    deliveries.forEach((d) => {
      if (d.hub?.lat != null) pts.push({ lat: d.hub.lat, lng: d.hub.lng });
      if (d.consumer?.lat != null) pts.push({ lat: d.consumer.lat, lng: d.consumer.lng });
      (d.route || []).forEach((p) => pts.push(p));
    });
    if (pts.length === 0) pts.push({ lat: 9, lng: 8 }, { lat: 6.5, lng: 3.4 });
    return { project: fitProjection(pts), allPoints: pts };
  }, [deliveries]);

  const gridLines = useMemo(() => {
    const lines = [];
    const latStep = 0.5, lngStep = 0.5;
    const minLat = Math.floor(Math.min(...allPoints.map((p) => p.lat)) / latStep) * latStep;
    const maxLat = Math.ceil(Math.max(...allPoints.map((p) => p.lat)) / latStep) * latStep;
    const minLng = Math.floor(Math.min(...allPoints.map((p) => p.lng)) / lngStep) * lngStep;
    const maxLng = Math.ceil(Math.max(...allPoints.map((p) => p.lng)) / lngStep) * lngStep;
    for (let lat = minLat; lat <= maxLat; lat += latStep) {
      const [x1, y1] = project(lat, minLng, W, H);
      const [x2, y2] = project(lat, maxLng, W, H);
      lines.push({ x1, y1, x2, y2 });
    }
    for (let lng = minLng; lng <= maxLng; lng += lngStep) {
      const [x1, y1] = project(minLat, lng, W, H);
      const [x2, y2] = project(maxLat, lng, W, H);
      lines.push({ x1, y1, x2, y2 });
    }
    return lines;
  }, [allPoints, project]);

  const roadPaths = useMemo(() => {
    const paths = [];
    deliveries.forEach((d) => {
      const pts = [d.hub, ...(d.route || []), d.consumer].filter((p) => p && p.lat != null);
      if (pts.length < 2) return;
      const coords = pts.map((p) => project(p.lat, p.lng, W, H));
      let dPath = `M ${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)}`;
      for (let i = 1; i < coords.length; i++) dPath += ` L ${coords[i][0].toFixed(1)} ${coords[i][1].toFixed(1)}`;
      paths.push(dPath);
    });
    return paths;
  }, [deliveries, project]);

  const renderDelivery = (d) => {
    const isSel = d.id === selectedId;
    const hub = d.hub && project(d.hub.lat, d.hub.lng, W, H);
    const consumer = d.consumer && project(d.consumer.lat, d.consumer.lng, W, H);
    // Fix: tracking store sets `position`, not `current` — was always undefined before
    const pinCoords = d.position || d.current;
    const current = pinCoords && project(pinCoords.lat, pinCoords.lng, W, H);
    const scale = single ? 1.25 : 1;
    const dim = selectedId && !isSel && !single ? 0.35 : 1;

    const routePts = [d.hub, ...(d.route || []), d.consumer].filter((p) => p && p.lat != null);
    const routeCoords = routePts.map((p) => project(p.lat, p.lng, W, H));
    let routePath = '';
    if (routeCoords.length >= 2) {
      routePath = `M ${routeCoords[0][0].toFixed(1)} ${routeCoords[0][1].toFixed(1)}`;
      for (let i = 1; i < routeCoords.length; i++) routePath += ` L ${routeCoords[i][0].toFixed(1)} ${routeCoords[i][1].toFixed(1)}`;
    }

    return (
      <g key={d.id} style={{ opacity: dim }} className="tracking-pin" onClick={() => onSelect && onSelect(d.id)}>
        {!single && routePath && (
          <path d={routePath} fill="none" stroke="currentColor" className="tracking-route text-primary" strokeWidth={isSel ? 3 : 2} strokeDasharray="6 6" strokeOpacity={isSel ? 0.95 : 0.6} />
        )}

        {hub && (
          <g transform={`translate(${hub[0]}, ${hub[1]})`}>
            <rect x={-7 * scale} y={-7 * scale} width={14 * scale} height={14 * scale} transform="rotate(45)" className="fill-primary" stroke="white" strokeWidth="1.5" />
          </g>
        )}

        {consumer && (
          <g transform={`translate(${consumer[0]}, ${consumer[1]})`}>
            <circle r={9 * scale} className="fill-secondary" stroke="white" strokeWidth="2" />
            <circle r={3 * scale} className="fill-white" />
          </g>
        )}

        {current && (
          <g transform={`translate(${current[0]}, ${current[1]})`}>
            <circle r={20} className="fill-primary tracking-pulse" />
            <circle r={9 * scale} className="fill-primary" stroke="white" strokeWidth="2.5" />
            <circle r={3.5 * scale} className="fill-white" />
            {single && (
              <text x="0" y="-16" textAnchor="middle" className="fill-on-surface font-body" fontSize="13" fontWeight="700">
                {/* Fix: progress is 0..1 float — multiply by 100 before rounding */}
                {d.progress != null ? `${Math.round(d.progress * 100)}%` : ''}
              </text>
            )}
          </g>
        )}

        {single && (
          <g transform={`translate(${W / 2}, 26)`}>
            <rect x="-120" y="-18" width="240" height="36" rx="18" className="fill-surface-container" style={{ stroke: '#c1c8c2' }} strokeWidth="1" />
            <text x="0" y="6" textAnchor="middle" className="fill-on-surface font-body" fontSize="13" fontWeight="700">
              {d.id} · ETA {d.eta != null ? `${Math.max(0, Math.round(d.eta))} min` : '—'}
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <div className={`relative w-full rounded-3xl overflow-hidden border border-outline-variant/30 bg-surface-container shadow-level-1 ${className}`}>
      <style>{ANIMATION_CSS}</style>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full block" role="img" aria-label="Live delivery map">
        {gridLines.map((l, i) => (
          <line key={`g${i}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} className="stroke-primary" strokeOpacity="0.08" strokeWidth="1" />
        ))}

        {roadPaths.map((p, i) => (
          <path key={`r${i}`} d={p} fill="none" className="stroke-outline-variant" strokeOpacity="0.4" strokeWidth="3" strokeLinecap="round" />
        ))}

        {deliveries.map(renderDelivery)}
      </svg>

      {!single && (
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          <StatusBadge status="In Transit" />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-body font-bold bg-surface-container text-on-surface-variant border border-outline-variant/30">
            <span className="w-2.5 h-2.5 rounded-sm rotate-45 bg-primary inline-block" /> Hub
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-body font-bold bg-surface-container text-on-surface-variant border border-outline-variant/30">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary inline-block" /> Consumer
          </span>
        </div>
      )}

      {deliveries.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="font-body text-on-surface-variant text-sm">No active deliveries to display.</p>
        </div>
      )}
    </div>
  );
};

export default LiveMap;
