import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { BlockHistoryEntry } from '../types';
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  Activity,
  Sparkles,
} from 'lucide-react';

interface PerformanceAnalyzerD3Props {
  history: BlockHistoryEntry[];
  currentSpecialty: string | null;
  currentNetScore: number;
  currentTotalQuestions: number;
  currentCompletedCount: number;
  onPracticeSpecialty?: (specialtyName: string) => void;
}

interface NormalizedPoint {
  id: string;
  date: Date;
  dateLabel: string;
  specialty: string;
  shortSpecialty: string;
  netScore: number;
  totalQuestions: number;
  netPercent: number;
  isCurrentLive?: boolean;
}

const PASTEL_SPECIALTY_PALETTE: Record<
  string,
  { stroke: string; fill: string; badgeBg: string; badgeText: string }
> = {
  Cardiología: {
    stroke: '#ec4899',
    fill: '#fbcfe8',
    badgeBg: 'bg-pink-100 border-pink-200',
    badgeText: 'text-pink-900',
  },
  'Digestivo y Cirugía General': {
    stroke: '#8b5cf6',
    fill: '#ddd6fe',
    badgeBg: 'bg-violet-100 border-violet-200',
    badgeText: 'text-violet-900',
  },
  Neurología: {
    stroke: '#0ea5e9',
    fill: '#bae6fd',
    badgeBg: 'bg-sky-100 border-sky-200',
    badgeText: 'text-sky-900',
  },
  Neumología: {
    stroke: '#10b981',
    fill: '#a7f3d0',
    badgeBg: 'bg-emerald-100 border-emerald-200',
    badgeText: 'text-emerald-900',
  },
  Nefrología: {
    stroke: '#f59e0b',
    fill: '#fde68a',
    badgeBg: 'bg-amber-100 border-amber-200',
    badgeText: 'text-amber-900',
  },
  Infecciosas: {
    stroke: '#f43f5e',
    fill: '#fecdd3',
    badgeBg: 'bg-rose-100 border-rose-200',
    badgeText: 'text-rose-900',
  },
};

const FALLBACK_COLORS = [
  { stroke: '#ec4899', fill: '#fbcfe8' },
  { stroke: '#8b5cf6', fill: '#ddd6fe' },
  { stroke: '#0ea5e9', fill: '#bae6fd' },
  { stroke: '#10b981', fill: '#a7f3d0' },
  { stroke: '#f59e0b', fill: '#fde68a' },
  { stroke: '#f43f5e', fill: '#fecdd3' },
];

const getSpecialtyColors = (specialty: string, index = 0) => {
  if (PASTEL_SPECIALTY_PALETTE[specialty]) {
    return PASTEL_SPECIALTY_PALETTE[specialty];
  }
  const fb = FALLBACK_COLORS[index % FALLBACK_COLORS.length];
  return {
    stroke: fb.stroke,
    fill: fb.fill,
    badgeBg: 'bg-pink-50 border-pink-200',
    badgeText: 'text-pink-900',
  };
};

const shortenSpecialty = (spec: string) => {
  if (spec.includes('Digestivo')) return 'Digestivo / Qx';
  if (spec.includes('Cardiología')) return 'Cardio / Neumo';
  if (spec.includes('Medicina Interna')) return 'M. Interna / Inf';
  if (spec.includes('Neurología')) return 'Neurología';
  if (spec.includes('Ginecología') || spec.includes('Obstetricia')) return 'Ginecología';
  if (spec.includes('Familia')) return 'Urgencias / MF';
  return spec.length > 15 ? `${spec.slice(0, 14)}…` : spec;
};

export const PerformanceAnalyzerD3: React.FC<PerformanceAnalyzerD3Props> = ({
  history,
  currentSpecialty,
  currentNetScore,
  currentTotalQuestions,
  currentCompletedCount,
  onPracticeSpecialty,
}) => {
  const timelineSvgRef = useRef<SVGSVGElement | null>(null);
  const specialtyBarSvgRef = useRef<SVGSVGElement | null>(null);

  const [selectedSpecialtyFilter, setSelectedSpecialtyFilter] =
    useState<string>('ALL');
  const [chartMode, setChartMode] = useState<'timeline' | 'specialties'>(
    'timeline'
  );
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  // Combinar historial cronológico + bloque en curso (si tiene al menos 1 pregunta respondida)
  const allPoints = useMemo<NormalizedPoint[]>(() => {
    const base: NormalizedPoint[] = [...history]
      .sort(
        (a, b) =>
          new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime()
      )
      .map((item) => {
        const d = new Date(item.dateISO);
        const pct =
          item.totalQuestions > 0
            ? Math.max(
                0,
                Math.min(
                  100,
                  Math.round((item.netScore / item.totalQuestions) * 100)
                )
              )
            : 0;
        return {
          id: item.id,
          date: d,
          dateLabel: d.toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
          }),
          specialty: item.specialty,
          shortSpecialty: shortenSpecialty(item.specialty),
          netScore: item.netScore,
          totalQuestions: item.totalQuestions,
          netPercent: pct,
        };
      });

    if (currentCompletedCount > 0 && currentTotalQuestions > 0) {
      const livePct = Math.max(
        0,
        Math.min(
          100,
          Math.round((currentNetScore / currentTotalQuestions) * 100)
        )
      );
      base.push({
        id: 'live-current-block',
        date: new Date(),
        dateLabel: 'Actual',
        specialty: currentSpecialty || 'Digestivo y Cirugía General',
        shortSpecialty: shortenSpecialty(
          currentSpecialty || 'Digestivo y Cirugía General'
        ),
        netScore: Number(currentNetScore.toFixed(2)),
        totalQuestions: currentTotalQuestions,
        netPercent: livePct,
        isCurrentLive: true,
      });
    }

    return base;
  }, [
    history,
    currentSpecialty,
    currentNetScore,
    currentTotalQuestions,
    currentCompletedCount,
  ]);

  const specialtiesList = useMemo<string[]>(() => {
    const set = new Set<string>();
    allPoints.forEach((p) => set.add(p.specialty));
    return Array.from(set);
  }, [allPoints]);

  const filteredTimelinePoints = useMemo(() => {
    if (selectedSpecialtyFilter === 'ALL') return allPoints;
    return allPoints.filter((p) => p.specialty === selectedSpecialtyFilter);
  }, [allPoints, selectedSpecialtyFilter]);

  // Estadísticas agregadas por especialidad para detectar áreas que necesitan refuerzo
  const specialtyStats = useMemo(() => {
    const grouped = d3.group(allPoints, (d) => d.specialty);
    const stats = Array.from(grouped, ([specialty, items], idx) => {
      const avgPct = Math.round(
        d3.mean(items, (i) => i.netPercent) || 0
      );
      const totalNet = Number(
        d3.sum(items, (i) => i.netScore).toFixed(2)
      );
      const totalQ = d3.sum(items, (i) => i.totalQuestions);
      const blocksCount = items.length;
      const needsReinforcement = avgPct < 65;
      return {
        specialty,
        shortSpecialty: shortenSpecialty(specialty),
        avgPct,
        totalNet,
        totalQ,
        blocksCount,
        needsReinforcement,
        colors: getSpecialtyColors(specialty, idx),
      };
    });
    // Ordenar de menor a mayor rendimiento para priorizar áreas de refuerzo
    return stats.sort((a, b) => a.avgPct - b.avgPct);
  }, [allPoints]);

  const weakestSpecialty = specialtyStats[0] || null;
  const strongestSpecialty =
    specialtyStats.length > 1
      ? specialtyStats[specialtyStats.length - 1]
      : specialtyStats[0] || null;

  const activePoint =
    filteredTimelinePoints.find((p) => p.id === selectedPointId) ||
    filteredTimelinePoints[filteredTimelinePoints.length - 1] ||
    null;

  // D3: Gráfico 1 — Progreso de Netas (%) a lo largo del tiempo
  useEffect(() => {
    if (chartMode !== 'timeline' || !timelineSvgRef.current) return;
    const svg = d3.select(timelineSvgRef.current);
    svg.selectAll('*').remove();

    const width = 380;
    const height = 195;
    const margin = { top: 18, right: 18, bottom: 34, left: 36 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    if (filteredTimelinePoints.length === 0) return;

    const xDomain = filteredTimelinePoints.map((_, i) => String(i));
    const xScale = d3
      .scalePoint<string>()
      .domain(xDomain)
      .range([0, innerWidth])
      .padding(0.25);

    const yScale = d3
      .scaleLinear()
      .domain([0, 100])
      .range([innerHeight, 0]);

    // Gradiente pastel bajo la curva
    const defs = svg.append('defs');
    const areaGradient = defs
      .append('linearGradient')
      .attr('id', 'pastelNetasAreaGrad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    areaGradient
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#f472b6')
      .attr('stop-opacity', 0.32);
    areaGradient
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#ede9fe')
      .attr('stop-opacity', 0.04);

    // Líneas guía horizontales
    const yTicks = [0, 35, 65, 100];
    g.selectAll('.grid-line')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', (d) => (d === 65 ? '#f43f5e' : '#fce7f3'))
      .attr('stroke-width', (d) => (d === 65 ? 1.2 : 1))
      .attr('stroke-dasharray', (d) => (d === 65 ? '4,3' : 'none'));

    // Etiqueta de umbral objetivo MIR (65% netas)
    g.append('text')
      .attr('x', innerWidth - 2)
      .attr('y', yScale(65) - 4)
      .attr('text-anchor', 'end')
      .attr('fill', '#e11d48')
      .attr('font-size', '8.5px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .attr('font-weight', '600')
      .text('Meta MIR 65%');

    // Eje Y
    const yAxis = d3
      .axisLeft(yScale)
      .tickValues([0, 35, 65, 100])
      .tickFormat((d) => `${d}%`)
      .tickSize(0);

    g.append('g')
      .call(yAxis)
      .call((axisGroup) => axisGroup.select('.domain').remove())
      .selectAll('text')
      .attr('fill', '#64748b')
      .attr('font-size', '9px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .attr('dx', '-4px');

    // Eje X (Fechas de bloques)
    const xAxis = d3
      .axisBottom(xScale)
      .tickFormat((idxStr) => {
        const pt = filteredTimelinePoints[Number(idxStr)];
        return pt ? pt.dateLabel : '';
      })
      .tickSize(0);

    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .call((axisGroup) => axisGroup.select('.domain').attr('stroke', '#fbcfe8'))
      .selectAll('text')
      .attr('fill', '#475569')
      .attr('font-size', '9px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .attr('dy', '12px');

    // Área sombreada
    if (filteredTimelinePoints.length > 1) {
      const areaGenerator = d3
        .area<NormalizedPoint>()
        .x((_, i) => xScale(String(i)) ?? 0)
        .y0(innerHeight)
        .y1((d) => yScale(d.netPercent))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(filteredTimelinePoints)
        .attr('fill', 'url(#pastelNetasAreaGrad)')
        .attr('d', areaGenerator);

      // Curva principal
      const lineGenerator = d3
        .line<NormalizedPoint>()
        .x((_, i) => xScale(String(i)) ?? 0)
        .y((d) => yScale(d.netPercent))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(filteredTimelinePoints)
        .attr('fill', 'none')
        .attr('stroke', '#ec4899')
        .attr('stroke-width', 2.5)
        .attr('d', lineGenerator);
    }

    // Nodos interactivos por cada bloque completado
    const nodes = g
      .selectAll('.mir-node')
      .data(filteredTimelinePoints)
      .enter()
      .append('g')
      .attr('class', 'mir-node')
      .attr(
        'transform',
        (d, i) => `translate(${xScale(String(i)) ?? 0},${yScale(d.netPercent)})`
      )
      .style('cursor', 'pointer')
      .on('click', (_, d) => {
        setSelectedPointId(d.id);
      });

    // Halo exterior si está activo
    nodes
      .append('circle')
      .attr('r', (d) => (activePoint?.id === d.id ? 9 : 0))
      .attr('fill', (d, i) => getSpecialtyColors(d.specialty, i).fill)
      .attr('opacity', 0.7);

    // Punto principal coloreado por especialidad
    nodes
      .append('circle')
      .attr('r', (d) => (activePoint?.id === d.id ? 5.5 : 4.5))
      .attr('fill', (d, i) => getSpecialtyColors(d.specialty, i).fill)
      .attr('stroke', (d, i) => getSpecialtyColors(d.specialty, i).stroke)
      .attr('stroke-width', 2);

    // Etiqueta numérica sobre el punto
    nodes
      .append('text')
      .attr('y', -9)
      .attr('text-anchor', 'middle')
      .attr('fill', '#334155')
      .attr('font-size', '8.5px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .attr('font-weight', '700')
      .text((d) => `${d.netPercent}%`);
  }, [chartMode, filteredTimelinePoints, activePoint]);

  // D3: Gráfico 2 — Comparativa de Netas por Especialidad (Detección de áreas débiles)
  useEffect(() => {
    if (chartMode !== 'specialties' || !specialtyBarSvgRef.current) return;
    const svg = d3.select(specialtyBarSvgRef.current);
    svg.selectAll('*').remove();

    const barHeight = 32;
    const width = 380;
    const margin = { top: 14, right: 42, bottom: 20, left: 108 };
    const height =
      Math.max(130, specialtyStats.length * barHeight + margin.top + margin.bottom);
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLinear().domain([0, 100]).range([0, innerWidth]);
    const yScale = d3
      .scaleBand<string>()
      .domain(specialtyStats.map((s) => s.shortSpecialty))
      .range([0, innerHeight])
      .padding(0.3);

    // Línea vertical de meta MIR (65%)
    g.append('line')
      .attr('x1', xScale(65))
      .attr('x2', xScale(65))
      .attr('y1', -4)
      .attr('y2', innerHeight)
      .attr('stroke', '#f43f5e')
      .attr('stroke-width', 1.2)
      .attr('stroke-dasharray', '4,3');

    g.append('text')
      .attr('x', xScale(65))
      .attr('y', -6)
      .attr('text-anchor', 'middle')
      .attr('fill', '#e11d48')
      .attr('font-size', '8px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .text('Meta 65%');

    // Fondo de barras
    g.selectAll('.bar-track')
      .data(specialtyStats)
      .enter()
      .append('rect')
      .attr('x', 0)
      .attr('y', (d) => yScale(d.shortSpecialty) ?? 0)
      .attr('width', innerWidth)
      .attr('height', yScale.bandwidth())
      .attr('rx', 6)
      .attr('fill', '#fdf2f8');

    // Barras de rendimiento neto
    g.selectAll('.bar-fill')
      .data(specialtyStats)
      .enter()
      .append('rect')
      .attr('x', 0)
      .attr('y', (d) => yScale(d.shortSpecialty) ?? 0)
      .attr('width', (d) => Math.max(6, xScale(d.avgPct)))
      .attr('height', yScale.bandwidth())
      .attr('rx', 6)
      .attr('fill', (d) => (d.needsReinforcement ? '#fecdd3' : '#a7f3d0'))
      .attr('stroke', (d) => (d.needsReinforcement ? '#fb7185' : '#34d399'))
      .attr('stroke-width', 1.2);

    // Etiquetas de especialidad (Eje Y)
    g.selectAll('.spec-label')
      .data(specialtyStats)
      .enter()
      .append('text')
      .attr('x', -8)
      .attr(
        'y',
        (d) => (yScale(d.shortSpecialty) ?? 0) + yScale.bandwidth() / 2 + 3.5
      )
      .attr('text-anchor', 'end')
      .attr('fill', '#334155')
      .attr('font-size', '9.5px')
      .attr('font-weight', '600')
      .text((d) => d.shortSpecialty);

    // Porcentaje al final de cada barra
    g.selectAll('.pct-label')
      .data(specialtyStats)
      .enter()
      .append('text')
      .attr('x', (d) => xScale(d.avgPct) + 6)
      .attr(
        'y',
        (d) => (yScale(d.shortSpecialty) ?? 0) + yScale.bandwidth() / 2 + 3.5
      )
      .attr('fill', (d) => (d.needsReinforcement ? '#be123c' : '#065f46'))
      .attr('font-size', '9px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .attr('font-weight', '700')
      .text((d) => `${d.avgPct}%`);
  }, [chartMode, specialtyStats]);

  return (
    <div className="bg-white border border-pink-100 rounded-2xl p-3.5 sm:p-4 shadow-2xs space-y-3">
      {/* Cabecera del Analizador de Rendimiento D3 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pink-50 pb-2.5">
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider font-bold text-pink-600 bg-pink-50 px-2 py-0.5 rounded-md border border-pink-100">
            <Activity className="w-3 h-3" />
            Analizador D3 · Curva MIR
          </span>
          <h3 className="text-sm font-bold text-slate-800 mt-1 font-elegant">
            Analizador de Rendimiento por Especialidad
          </h3>
        </div>

        {/* Conmutador entre Evolución Temporal y Mapa de Refuerzo */}
        <div className="flex items-center gap-1 bg-pink-50/80 p-1 rounded-xl border border-pink-100 font-ui">
          <button
            type="button"
            onClick={() => setChartMode('timeline')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              chartMode === 'timeline'
                ? 'bg-white text-pink-900 shadow-2xs border border-pink-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-3 h-3 text-pink-500" />
            Evolución
          </button>
          <button
            type="button"
            onClick={() => setChartMode('specialties')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              chartMode === 'specialties'
                ? 'bg-white text-pink-900 shadow-2xs border border-pink-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3 h-3 text-violet-500" />
            Por Especialidad
          </button>
        </div>
      </div>

      {/* Filtros por especialidad cuando está en modo Evolución Temporal */}
      {chartMode === 'timeline' && specialtiesList.length > 1 && (
        <div className="flex items-center gap-1.5 flex-wrap font-ui">
          <button
            type="button"
            onClick={() => setSelectedSpecialtyFilter('ALL')}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
              selectedSpecialtyFilter === 'ALL'
                ? 'bg-pink-200/80 text-pink-950 border-pink-300'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Todas ({allPoints.length})
          </button>
          {specialtiesList.map((spec, idx) => {
            const isSelected = selectedSpecialtyFilter === spec;
            const c = getSpecialtyColors(spec, idx);
            return (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpecialtyFilter(spec)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                  isSelected
                    ? `${c.badgeBg} ${c.badgeText}`
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: c.stroke }}
                />
                <span>{shortenSpecialty(spec)}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Lienzo SVG renderizado por D3 */}
      <div className="bg-[#fdf8fb] border border-pink-100/90 rounded-xl p-2">
        {chartMode === 'timeline' ? (
          <div>
            <svg
              ref={timelineSvgRef}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="Gráfico D3 de evolución de netas en el tiempo"
            />
            {activePoint && (
              <div className="mt-1.5 px-2.5 py-2 rounded-xl bg-white border border-pink-100 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-800 truncate font-elegant">
                      {activePoint.specialty}
                    </span>
                    {activePoint.isCurrentLive && (
                      <span className="px-1.5 py-0.5 rounded bg-pink-100 text-pink-800 text-[9px] font-mono font-bold">
                        EN CURSO
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">
                    Fecha: {activePoint.dateLabel} · Toca cualquier nodo del gráfico
                  </span>
                </div>
                <div className="text-right shrink-0 font-mono">
                  <span className="text-xs font-bold text-pink-700">
                    {activePoint.netScore} / {activePoint.totalQuestions} netas
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    Rendimiento: {activePoint.netPercent}%
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <svg
              ref={specialtyBarSvgRef}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="Gráfico D3 de barras de rendimiento por especialidad"
            />
          </div>
        )}
      </div>

      {/* Diagnóstico de Áreas de Refuerzo y Puntos Fuertes */}
      {weakestSpecialty && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
          {/* Tarjeta de Área que necesita refuerzo */}
          <div
            className={`p-2.5 rounded-xl border space-y-1 ${
              weakestSpecialty.needsReinforcement
                ? 'bg-rose-50/80 border-rose-200'
                : 'bg-amber-50/70 border-amber-200'
            }`}
          >
            <div className="flex items-center justify-between gap-1 font-ui">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-rose-900">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                Prioridad de Refuerzo
              </span>
              <span className="font-mono text-xs font-bold text-rose-800">
                {weakestSpecialty.avgPct}% netas
              </span>
            </div>
            <p className="text-xs font-bold text-slate-800 font-elegant">
              {weakestSpecialty.specialty}
            </p>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10px] text-slate-600 font-elegant">
                {weakestSpecialty.needsReinforcement
                  ? 'Por debajo del objetivo MIR (65%).'
                  : 'Área con menor margen relativo.'}
              </span>
              {onPracticeSpecialty && (
                <button
                  type="button"
                  onClick={() =>
                    onPracticeSpecialty(weakestSpecialty.specialty)
                  }
                  className="px-2 py-1 rounded-lg bg-white hover:bg-rose-100 text-rose-900 border border-rose-200 text-[10px] font-bold font-ui shrink-0 cursor-pointer transition-colors"
                >
                  Reforzar →
                </button>
              )}
            </div>
          </div>

          {/* Tarjeta de Especialidad más sólida */}
          {strongestSpecialty && (
            <div className="p-2.5 rounded-xl border bg-emerald-50/75 border-emerald-200 space-y-1">
              <div className="flex items-center justify-between gap-1 font-ui">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-900">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Mayor Dominio MIR
                </span>
                <span className="font-mono text-xs font-bold text-emerald-800">
                  {strongestSpecialty.avgPct}% netas
                </span>
              </div>
              <p className="text-xs font-bold text-slate-800 font-elegant">
                {strongestSpecialty.specialty}
              </p>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[10px] text-slate-600 font-elegant">
                  Acumulado: {strongestSpecialty.totalNet}/
                  {strongestSpecialty.totalQ} netas en{' '}
                  {strongestSpecialty.blocksCount} bloque(s).
                </span>
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PerformanceAnalyzerD3;
