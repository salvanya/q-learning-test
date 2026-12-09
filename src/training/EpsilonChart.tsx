import { useEffect, useMemo, useRef, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { useDimensions } from '../hooks/use-dimensions';
import { EPS_DECAY, EPS_X_MAX, epsilon } from '../domain/qlearning';

export type Domain = [number, number];
export const FULL_DOMAIN: Domain = [0, EPS_X_MAX];
const MIN_SPAN = 10;
const MARGIN = { top: 16, right: 24, bottom: 46, left: 62 };

export function clampDomain([a, b]: Domain): Domain {
  const span = Math.min(EPS_X_MAX, Math.max(MIN_SPAN, b - a));
  const x0 = Math.max(0, Math.min((a + b) / 2 - span / 2, EPS_X_MAX - span));
  return [x0, x0 + span];
}

export function zoomDomain([a, b]: Domain, center: number, factor: number): Domain {
  return clampDomain([center - (center - a) * factor, center + (b - center) * factor]);
}

export const fmtEps = (v: number) => v.toFixed(3).replace('.', ',');

interface ChartProps {
  width: number;
  height: number;
  domain: Domain;
  onDomain: (d: Domain) => void;
  selected: number | null;
  onSelect: (eps: number) => void;
}

function EpsilonChartInner({ width, height, domain, onDomain, selected, onSelect }: ChartProps) {
  const overlay = useRef<SVGRectElement>(null);
  const drag = useRef<{ px: number; domain: Domain; moved: boolean } | null>(null);
  const [hoverPx, setHoverPx] = useState<number | null>(null);
  const bw = Math.max(0, width - MARGIN.left - MARGIN.right);
  const bh = Math.max(0, height - MARGIN.top - MARGIN.bottom);

  const [x0, x1] = domain;
  const xScale = useMemo(() => scaleLinear().domain([x0, x1]).range([0, bw]), [x0, x1, bw]);
  const yScale = useMemo(() => {
    const hi = epsilon(x0);
    const lo = epsilon(x1);
    const pad = (hi - lo) * 0.08;
    return scaleLinear().domain([Math.max(0, lo - pad), Math.min(1.02, hi + pad)]).range([bh, 0]);
  }, [x0, x1, bh]);

  const path = useMemo(() => {
    const pts = Array.from({ length: 300 }, (_, i) => x0 + ((x1 - x0) * i) / 299);
    return line<number>().x((n) => xScale(n)).y((n) => yScale(epsilon(n)))(pts) ?? '';
  }, [x0, x1, xScale, yScale]);

  // Native wheel listener: React's is passive and can't preventDefault.
  useEffect(() => {
    const el = overlay.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const px = e.clientX - el.getBoundingClientRect().left;
      onDomain(zoomDomain(domain, xScale.invert(px), e.deltaY < 0 ? 0.8 : 1.25));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [domain, onDomain, xScale]);

  if (width === 0 || height === 0) return null;

  const localX = (e: React.PointerEvent) => e.clientX - (overlay.current?.getBoundingClientRect().left ?? 0);
  const xTicks = xScale.ticks(Math.max(2, Math.floor(bw / 90)));
  const xMinor = xScale.ticks(Math.max(4, Math.floor(bw / 18)));
  const yTicks = yScale.ticks(Math.max(2, Math.floor(bh / 40)));
  const yMinor = yScale.ticks(Math.max(4, Math.floor(bh / 12)));
  const yFmt = yScale.tickFormat(Math.max(2, Math.floor(bh / 40)));
  const selN = selected !== null && selected > 0 && selected <= 1 ? Math.log(selected) / Math.log(EPS_DECAY) : null;
  const selVisible = selN !== null && selN >= x0 && selN <= x1;
  const hoverN = hoverPx !== null ? xScale.invert(hoverPx) : null;

  return (
    <svg width={width} height={height} className="eps-chart">
      <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
        {xMinor.map((v) => (
          <line key={`xm${v}`} x1={xScale(v)} x2={xScale(v)} y1={0} y2={bh} className="grid-minor" />
        ))}
        {yMinor.map((v) => (
          <line key={`ym${v}`} y1={yScale(v)} y2={yScale(v)} x1={0} x2={bw} className="grid-minor" />
        ))}
        {xTicks.map((v) => (
          <line key={`xg${v}`} x1={xScale(v)} x2={xScale(v)} y1={0} y2={bh} className="grid-major" />
        ))}
        {yTicks.map((v) => (
          <line key={`yg${v}`} y1={yScale(v)} y2={yScale(v)} x1={0} x2={bw} className="grid-major" />
        ))}

        <path d={path} className="eps-curve" />

        {/* axes */}
        <line x1={0} x2={bw} y1={bh} y2={bh} className="axis" />
        <line x1={0} x2={0} y1={0} y2={bh} className="axis" />
        {xTicks.map((v) => (
          <g key={`xt${v}`} transform={`translate(${xScale(v)}, ${bh})`}>
            <line y2={6} className="axis" />
            <text y={20} textAnchor="middle" className="tick">
              {Math.round(v).toLocaleString('es-AR')}
            </text>
          </g>
        ))}
        {yTicks.map((v) => (
          <g key={`yt${v}`} transform={`translate(0, ${yScale(v)})`}>
            <line x2={-6} className="axis" />
            <text x={-10} dy="0.32em" textAnchor="end" className="tick">
              {yFmt(v).replace('.', ',')}
            </text>
          </g>
        ))}
        <text x={bw / 2} y={bh + 40} textAnchor="middle" className="axis-label">
          Experiencias
        </text>
        <text transform={`translate(${-46}, ${bh / 2}) rotate(-90)`} textAnchor="middle" className="axis-label">
          ε
        </text>

        {hoverN !== null && !drag.current?.moved && (
          <circle cx={hoverPx!} cy={yScale(epsilon(hoverN))} r={5} className="eps-hover" />
        )}

        {selVisible && (
          <g className="eps-marker">
            <line x1={0} x2={xScale(selN!)} y1={yScale(selected!)} y2={yScale(selected!)} className="eps-guide" />
            <circle cx={xScale(selN!)} cy={yScale(selected!)} r={7} />
            <text
              x={xScale(selN!) + (xScale(selN!) > bw - 120 ? -12 : 12)}
              y={yScale(selected!) - 12}
              textAnchor={xScale(selN!) > bw - 120 ? 'end' : 'start'}
              className="eps-marker-label"
            >
              ε = {fmtEps(selected!)}
            </text>
          </g>
        )}

        <rect
          ref={overlay}
          width={bw}
          height={bh}
          className="eps-overlay"
          onPointerDown={(e) => {
            (e.target as Element).setPointerCapture(e.pointerId);
            drag.current = { px: localX(e), domain, moved: false };
          }}
          onPointerMove={(e) => {
            const px = localX(e);
            setHoverPx(px);
            const d = drag.current;
            if (!d) return;
            if (Math.abs(px - d.px) > 4) d.moved = true;
            if (d.moved) {
              const dx = ((px - d.px) / bw) * (d.domain[1] - d.domain[0]);
              onDomain(clampDomain([d.domain[0] - dx, d.domain[1] - dx]));
            }
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            if (d && !d.moved) onSelect(epsilon(xScale.invert(localX(e))));
          }}
          onPointerLeave={() => setHoverPx(null)}
        />
      </g>
    </svg>
  );
}

export function EpsilonChart(props: Omit<ChartProps, 'width' | 'height'>) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useDimensions(ref);
  return (
    <div ref={ref} className="eps-chart-wrap">
      <EpsilonChartInner width={size.width} height={size.height} {...props} />
    </div>
  );
}
