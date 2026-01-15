"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import axios from "axios";
import Link from "next/link";

import {
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  LabelList,
  ReferenceDot,
} from "recharts";

import {
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Activity,
  CloudSun,
  Droplets,
  Wind,
  Ticket,
  CalendarClock,
  Target,
  CalendarDays,
  RotateCcw,
} from "lucide-react";

const API_BASE = "http://172.29.5.3:3001";

const COLORS = {
  bg: "#0a0f1e",
  panel: "rgba(255,255,255,0.05)",
  panel2: "rgba(255,255,255,0.035)",
  border: "rgba(255,255,255,0.10)",
  grid: "rgba(148,163,184,0.15)",

  realBar: "#22c55e",
  projLine: "#a78bfa",
  projArea: "rgba(167,139,250,0.18)",
  avgLine: "#38bdf8",

  weekdayLine: "rgba(148,163,184,0.85)",
  todayDot: "rgba(245,158,11,0.95)",

  textDim: "#94a3b8",
  text: "#e2e8f0",
  title: "#f8fafc",

  chipOk: "rgba(34,197,94,0.16)",
  chipWarn: "rgba(245,158,11,0.18)",
  chipBad: "rgba(239,68,68,0.18)",
};

function pad2(n) {
  return String(n).padStart(2, "0");
}

function ymdLocal(dateObj) {
  const y = dateObj.getFullYear();
  const m = pad2(dateObj.getMonth() + 1);
  const d = pad2(dateObj.getDate());
  return `${y}-${m}-${d}`;
}

// -----------------------------
// Mapa clima -> ícone (emoji)
// -----------------------------
function weatherToIcon(cond) {
  const c = String(cond || "").toLowerCase();

  if (c.includes("tornado")) return "🌪️";
  if (c.includes("thunderstorm")) return "⛈️";
  if (c.includes("squall")) return "💨";
  if (c.includes("rain")) return "🌧️";
  if (c.includes("drizzle")) return "🌦️";
  if (c.includes("snow")) return "❄️";
  if (c.includes("mist") || c.includes("fog") || c.includes("haze")) return "🌫️";
  if (c.includes("cloud")) return "☁️";
  if (c.includes("clear")) return "☀️";

  return "🌡️";
}

function pctColor(pct) {
  const n = Number(pct || 0);
  if (n >= 30) return "rgba(239,68,68,0.95)";
  if (n >= 15) return "rgba(245,158,11,0.95)";
  if (n > 0) return "rgba(56,189,248,0.95)";
  return "rgba(148,163,184,0.95)";
}

// -----------------------------
// Label do ícone em cima do ponto/barra
// -----------------------------
function WeatherIconLabel(props) {
  const { x, y, value } = props;
  if (!value) return null;
  const yy = (y ?? 0) - 18;
  return (
    <text x={x} y={yy} textAnchor="middle" fontSize={18}>
      {value}
    </text>
  );
}

// -----------------------------
// Tooltip
// -----------------------------
function FancyTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  const real = payload.find((p) => p.dataKey === "entrantes")?.value;
  const proj = payload.find((p) => p.dataKey === "projecao")?.value;
  const weekdayAvg = payload.find((p) => p.dataKey === "weekdayAvg")?.value;

  const extra = payload?.[0]?.payload || {};
  const cond = extra.climaCond;
  const impact = extra.climaImpact;
  const todayForecast = extra.todayForecast;

  return (
    <div
      className="rounded-xl border p-3 shadow-xl"
      style={{
        background: "rgba(2,6,23,0.92)",
        borderColor: "rgba(255,255,255,0.12)",
        color: COLORS.text,
        backdropFilter: "blur(10px)",
        minWidth: 270,
      }}
    >
      <div className="text-sm font-black mb-2" style={{ color: COLORS.title }}>
        {label}
      </div>

      {real != null && (
        <div className="flex items-center justify-between gap-6 text-sm">
          <span className="flex items-center gap-2" style={{ color: COLORS.textDim }}>
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS.realBar }} />
            Real
          </span>
          <span className="font-semibold">{real}</span>
        </div>
      )}

      {todayForecast != null && (
        <div className="mt-1 flex items-center justify-between gap-6 text-sm">
          <span className="flex items-center gap-2" style={{ color: COLORS.textDim }}>
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS.todayDot }} />
            Previsão HOJE
          </span>
          <span className="font-semibold">{todayForecast}</span>
        </div>
      )}

      {proj != null && (
        <div className="mt-1 flex items-center justify-between gap-6 text-sm">
          <span className="flex items-center gap-2" style={{ color: COLORS.textDim }}>
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS.projLine }} />
            Projeção
          </span>
          <span className="font-semibold">{proj}</span>
        </div>
      )}

      {weekdayAvg != null && (
        <div className="mt-1 flex items-center justify-between gap-6 text-sm">
          <span className="flex items-center gap-2" style={{ color: COLORS.textDim }}>
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS.weekdayLine }} />
            Média (weekday)
          </span>
          <span className="font-semibold">{weekdayAvg}</span>
        </div>
      )}

      {(cond || impact != null) && (
        <div className="mt-2 text-xs" style={{ color: COLORS.textDim }}>
          Clima: <span style={{ color: COLORS.text }}>{cond || "—"}</span>{" "}
          {impact != null && (
            <>
              • Impacto{" "}
              <span style={{ color: pctColor(impact), fontWeight: 800 }}>{impact}%</span>
            </>
          )}
          {extra?.climaMissing && (
            <>
              {" "}
              • <span style={{ color: "rgba(148,163,184,0.95)", fontWeight: 800 }}>sem histórico</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// -----------------------------
// Legend estilizada (SEM key duplicada)
// -----------------------------
function FancyLegend({ payload }) {
  if (!payload?.length) return null;
  const items = payload.filter(Boolean);

  return (
    <div className="flex flex-wrap gap-3 mt-2">
      {items.map((it) => (
        <div
          key={it.id || it.value}
          className="flex items-center gap-2 rounded-full px-3 py-1 text-xs border"
          style={{
            borderColor: "rgba(255,255,255,0.10)",
            background: "rgba(255,255,255,0.03)",
            color: COLORS.textDim,
          }}
        >
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: it.color }} />
          <span className="font-semibold">{it.value}</span>
        </div>
      ))}
    </div>
  );
}

function Chip({ label, tone = "ok" }) {
  const bg = tone === "bad" ? COLORS.chipBad : tone === "warn" ? COLORS.chipWarn : COLORS.chipOk;

  return (
    <span
      className="text-xs font-semibold px-3 py-1 rounded-full border"
      style={{
        background: bg,
        borderColor: "rgba(255,255,255,0.10)",
        color: COLORS.text,
      }}
    >
      {label}
    </span>
  );
}

function StatCard({ icon, label, value, sub, tone = "neutral" }) {
  const accent =
    tone === "good"
      ? "rgba(34,197,94,0.95)"
      : tone === "bad"
      ? "rgba(239,68,68,0.95)"
      : tone === "warn"
      ? "rgba(245,158,11,0.95)"
      : "rgba(226,232,240,0.95)";

  return (
    <div className="rounded-2xl p-4 border" style={{ background: COLORS.panel, borderColor: COLORS.border }}>
      <div className="flex items-center justify-between">
        <div className="text-sm" style={{ color: COLORS.textDim }}>
          {label}
        </div>
        <div style={{ color: accent }}>{icon}</div>
      </div>

      <div className="mt-1 text-3xl font-black" style={{ color: COLORS.title }}>
        {value}
      </div>

      {sub && (
        <div className="mt-1 text-xs" style={{ color: COLORS.textDim }}>
          {sub}
        </div>
      )}
    </div>
  );
}

function DateInput({ label, value, onChange }) {
  return (
    <label className="flex flex-col gap-1 text-xs" style={{ color: COLORS.textDim }}>
      {label}
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-xl px-3 py-2 border outline-none"
        style={{
          background: "rgba(0,0,0,0.25)",
          borderColor: "rgba(255,255,255,0.12)",
          color: COLORS.text,
        }}
      />
    </label>
  );
}

export default function CidadeDetalhe() {
  const params = useParams();
  const nome = params?.nome;

  const [cityData, setCityData] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  // ✅ range UI
  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");
  const [appliedRange, setAppliedRange] = useState({ start: "", end: "" });

  function buildUrl() {
    const base = `${API_BASE}/api/city/${nome}`;
    const qs = new URLSearchParams();
    if (appliedRange.start) qs.set("start", appliedRange.start);
    if (appliedRange.end) qs.set("end", appliedRange.end);
    const q = qs.toString();
    return q ? `${base}?${q}` : base;
  }

  useEffect(() => {
    if (!nome) return;

    const fetchCity = async () => {
      setErrorMsg("");
      try {
        const res = await axios.get(buildUrl());
        setCityData(res.data);

        // ✅ sincroniza inputs com o range real que o backend devolveu
        const r = res.data?.range;
        if (r?.start && r?.end) {
          setStartInput(r.start);
          setEndInput(r.end);
          setAppliedRange({ start: r.start, end: r.end });
        } else if (!startInput && !endInput) {
          // fallback: últimos 7 dias
          const today = new Date();
          const end = ymdLocal(today);
          const start = ymdLocal(new Date(today.getTime() - 6 * 86400000));
          setStartInput(start);
          setEndInput(end);
          setAppliedRange({ start, end });
        }
      } catch (err) {
        const msg =
          err?.response?.data?.error ||
          err?.response?.data ||
          err?.message ||
          "Erro desconhecido";
        setErrorMsg(String(msg));
      }
    };

    fetchCity();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nome, appliedRange.start, appliedRange.end]);

  // -----------------------------
  // ✅ Chart data: range histórico + projeção
  // ✅ Clima:
  // - histórico: tickets.historico[i].clima (sempre vem)
  // - projeção: forecast3
  // -----------------------------
  const chartData = useMemo(() => {
    if (!cityData?.tickets) return [];

    const tickets = cityData.tickets;

    // ✅ novo: range
    const hist = tickets.historico || [];

    // ✅ projeções continuam
    const proj = tickets.projection3 || [];
    const forecast3 = cityData.forecast3 || [];

    // média weekday por dia (backend)
    const weekdayAvgLine = tickets.weekdayAvgLine || [];
    const weekdayAvgMap = new Map(
      weekdayAvgLine.map((b) => [b.data_ticket, Number(b.total || 0)])
    );

    const forecastMap = new Map(forecast3.map((f) => [f.data_ticket, f]));

    // histórico sempre tem clima (fallback com missing: true)
    const histWeatherMap = new Map(hist.map((h) => [h.data_ticket, h.clima || null]));

    const histKeys = new Set(hist.map((h) => h.data_ticket));
    const all = [...hist, ...proj];

    const todayKey = ymdLocal(new Date());

    return all.map((d) => {
      const isProjection = !histKeys.has(d.data_ticket);
      const isToday = d.data_ticket === todayKey;

      const label = isToday
        ? "HOJE"
        : new Date(d.data_ticket + "T00:00:00").toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
          });

      const f = forecastMap.get(d.data_ticket);
      const histClima = histWeatherMap.get(d.data_ticket);

      const climaObj = isProjection ? f : histClima;

      const climaCond = climaObj?.condicao || "Clear"; // ✅ sempre algo
      const climaImpact = climaObj?.impact_pct ?? 0;
      const climaMissing = Boolean(!isProjection && histClima?.missing);

      return {
        dia: label,
        data_ticket: d.data_ticket,

        entrantes: isProjection ? null : Number(d.total || 0),
        projecao: isProjection ? Number(d.total || 0) : null,

        weekdayAvg: weekdayAvgMap.has(d.data_ticket)
          ? Number(weekdayAvgMap.get(d.data_ticket))
          : null,

        todayForecast:
          isToday && tickets.todayForecast != null
            ? Number(tickets.todayForecast)
            : null,

        // ✅ ícone SEMPRE (histórico e projeção)
        climaIcon: weatherToIcon(climaCond),
        climaCond,
        climaImpact,
        climaMissing,
      };
    });
  }, [cityData]);

  // -----------------------------
  // KPIs (agora usando range)
  // -----------------------------
  const kpis = useMemo(() => {
    const tickets = cityData?.tickets || {};
    const hist = tickets.historico || [];
    const proj = tickets.projection3 || [];

    const totalPeriodo = Number(tickets.total_periodo ?? 0);
    const avgPeriodo = Number(tickets.avg_periodo ?? 0);

    const todayKey = ymdLocal(new Date());
    const hoje = Number(hist.find((h) => h.data_ticket === todayKey)?.total || 0);

    const amanha = Number(proj?.[0]?.total ?? 0);
    const todayForecast = tickets.todayForecast != null ? Number(tickets.todayForecast) : 0;

    const vals = hist.map((x) => Number(x.total || 0));
    const maxP = vals.length ? Math.max(...vals) : 0;
    const minP = vals.length ? Math.min(...vals) : 0;

    const last = vals.length ? vals[vals.length - 1] : 0;
    const prev = vals.length >= 2 ? vals[vals.length - 2] : 0;

    const delta = last - prev;
    const deltaPct = prev > 0 ? Math.round((delta / prev) * 100) : last > 0 ? 100 : 0;

    const vsAvg = avgPeriodo > 0 ? Math.round(((hoje - avgPeriodo) / avgPeriodo) * 100) : 0;

    return {
      totalPeriodo,
      avgPeriodo,
      hoje,
      amanha,
      maxP,
      minP,
      delta,
      deltaPct,
      vsAvg,
      todayForecast,
      dias: hist.length,
    };
  }, [cityData]);

  const yMax = useMemo(() => {
    const vals = [];
    for (const d of chartData) {
      if (d.entrantes != null) vals.push(d.entrantes);
      if (d.projecao != null) vals.push(d.projecao);
      if (d.weekdayAvg != null) vals.push(d.weekdayAvg);
      if (d.todayForecast != null) vals.push(d.todayForecast);
    }
    const max = vals.length ? Math.max(...vals) : 10;
    return max + Math.max(5, Math.ceil(max * 0.2));
  }, [chartData]);

  const status = useMemo(() => {
    const avg = kpis.avgPeriodo || 0;
    const hoje = kpis.hoje || 0;

    if (avg > 0 && hoje >= avg * 1.35) return { tone: "bad", label: "CRÍTICO" };
    if (avg > 0 && hoje >= avg * 1.15) return { tone: "warn", label: "ATENÇÃO" };
    return { tone: "ok", label: "NORMAL" };
  }, [kpis]);

  const projectionMeta = useMemo(() => cityData?.tickets?.projection_meta || [], [cityData]);

  const climaNow = useMemo(() => {
    const cond = cityData?.condicao || "—";
    const icon = weatherToIcon(cond);
    const temp = cityData?.temp;
    const mm = cityData?.mm_chuva ?? 0;
    const vento = cityData?.vento_speed ?? 0;
    return { cond, icon, temp, mm, vento };
  }, [cityData]);

  // -----------------------------
  // Ações do filtro
  // -----------------------------
  const applyRange = () => {
    // se o user limpar, volta padrão do backend (últimos 7 / end=hoje)
    if (!startInput && !endInput) {
      setAppliedRange({ start: "", end: "" });
      return;
    }
    setAppliedRange({
      start: startInput || "",
      end: endInput || "",
    });
  };

  const setLast7Days = () => {
    const today = new Date();
    const end = ymdLocal(today);
    const start = ymdLocal(new Date(today.getTime() - 6 * 86400000));
    setStartInput(start);
    setEndInput(end);
    setAppliedRange({ start, end });
  };

  if (!nome) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: COLORS.bg, color: COLORS.textDim }}>
        Cidade não informada
      </div>
    );
  }

  if (!cityData && !errorMsg) {
    return (
      <div className="min-h-screen flex items-center justify-center animate-pulse" style={{ background: COLORS.bg, color: COLORS.textDim }}>
        Carregando dados de {decodeURIComponent(nome)}...
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="min-h-screen p-6" style={{ background: COLORS.bg, color: COLORS.text }}>
        <div className="max-w-[900px] mx-auto rounded-2xl p-6 border" style={{ background: COLORS.panel, borderColor: COLORS.border }}>
          <div className="flex items-center justify-between mb-4">
            <Link href="/" className="flex items-center hover:text-white" style={{ color: COLORS.textDim }}>
              <ArrowLeft className="mr-2" size={18} />
              Voltar
            </Link>
            <div className="text-right">
              <div className="text-lg font-black">{decodeURIComponent(nome)}</div>
              <div className="text-sm" style={{ color: COLORS.textDim }}>Erro ao buscar dados</div>
            </div>
          </div>

          <pre className="text-xs whitespace-pre-wrap p-4 rounded-xl border" style={{ background: "rgba(0,0,0,0.35)", borderColor: COLORS.border, color: COLORS.text }}>
            {errorMsg}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6" style={{ background: COLORS.bg, color: COLORS.text }}>
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* TOPBAR */}
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center hover:text-white" style={{ color: COLORS.textDim }}>
            <ArrowLeft className="mr-2" size={18} />
            Voltar
          </Link>

          <div className="flex items-center gap-3">
            <Chip label={status.label} tone={status.tone} />
            <Chip label="REPARO" tone="ok" />
            <Chip label={`PERÍODO (${kpis.dias || 0}d) + 3 PROJEÇÕES`} tone="ok" />
          </div>

          <div className="text-right">
            <h1 className="text-3xl font-black tracking-tight" style={{ color: COLORS.title }}>
              {cityData.nome}
            </h1>
            <p className="text-sm" style={{ color: COLORS.textDim }}>
              Real (range) • Projeção • Média weekday • Previsão HOJE • Clima (range + futuro)
            </p>
          </div>
        </div>

        {/* FILTRO PERÍODO */}
        <div className="rounded-2xl p-4 border" style={{ background: COLORS.panel, borderColor: COLORS.border }}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="flex items-center gap-2" style={{ color: COLORS.title }}>
              <CalendarDays size={18} />
              <span className="font-semibold">Filtrar período</span>
              <span className="text-xs" style={{ color: COLORS.textDim }}>
                (o backend limita pelo MAX_RANGE_DAYS)
              </span>
            </div>

            <div className="flex flex-col md:flex-row gap-3 md:items-end">
              <DateInput label="Início" value={startInput} onChange={setStartInput} />
              <DateInput label="Fim" value={endInput} onChange={setEndInput} />

              <button
                onClick={applyRange}
                className="rounded-xl px-4 py-2 border font-semibold text-sm"
                style={{
                  background: "rgba(34,197,94,0.15)",
                  borderColor: "rgba(34,197,94,0.30)",
                  color: COLORS.title,
                }}
              >
                Aplicar
              </button>

              <button
                onClick={setLast7Days}
                className="rounded-xl px-4 py-2 border font-semibold text-sm flex items-center gap-2"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  borderColor: "rgba(255,255,255,0.12)",
                  color: COLORS.text,
                }}
              >
                <RotateCcw size={16} />
                Últimos 7 dias
              </button>
            </div>
          </div>

          {!!cityData?.range && (
            <div className="mt-3 text-xs" style={{ color: COLORS.textDim }}>
              Range aplicado:{" "}
              <span style={{ color: COLORS.text }}>
                {cityData.range.start} → {cityData.range.end}
              </span>{" "}
              • limite:{" "}
              <span style={{ color: COLORS.text }}>
                {cityData.range.maxDays} dias
              </span>
            </div>
          )}
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-7 gap-4">
          <StatCard icon={<Ticket size={18} />} label="Total (período)" value={kpis.totalPeriodo} sub="Somatório do range" />
          <StatCard icon={<CalendarClock size={18} />} label="Média período" value={kpis.avgPeriodo} sub="Referência do range" />
          <StatCard
            icon={<Activity size={18} />}
            label="Hoje (até agora)"
            value={kpis.hoje}
            sub={`${kpis.vsAvg >= 0 ? "+" : ""}${kpis.vsAvg}% vs média do período`}
            tone={kpis.vsAvg >= 25 ? "bad" : kpis.vsAvg >= 10 ? "warn" : "good"}
          />
          <StatCard icon={<Target size={18} />} label="Previsão HOJE" value={kpis.todayForecast} sub="Forecast do fechamento do dia" tone="good" />
          <StatCard icon={<TrendingUp size={18} />} label="Projeção (amanhã)" value={kpis.amanha} sub="Weekday + clima futuro" />
          <StatCard icon={<TrendingUp size={18} />} label="Pico (período)" value={kpis.maxP} sub="Maior entrante no range" tone="warn" />
          <StatCard icon={<TrendingDown size={18} />} label="Mínimo (período)" value={kpis.minP} sub="Menor entrante no range" />
        </div>

        {/* CHART + CLIMA */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Chart */}
          <div className="lg:col-span-2 rounded-2xl p-4 border" style={{ background: COLORS.panel, borderColor: COLORS.border }}>
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <p className="font-semibold" style={{ color: COLORS.title }}>
                  Entrantes por dia (Real do período vs Projeção)
                </p>
                <p className="text-xs mt-1" style={{ color: COLORS.textDim }}>
                  Barras = real (range) • Linha/área = projeção • Cinza = média weekday • Linha azul = média do período • Ponto laranja = previsão HOJE • Ícones = clima (range + projeção)
                </p>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={420}>
              <ComposedChart data={chartData} margin={{ top: 28, right: 24, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={COLORS.grid} strokeDasharray="2 6" />
                <XAxis
                  dataKey="dia"
                  tick={{ fill: "rgba(148,163,184,0.9)", fontSize: 12 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
                  tickLine={{ stroke: "rgba(255,255,255,0.12)" }}
                />
                <YAxis
                  domain={[0, yMax]}
                  tick={{ fill: "rgba(148,163,184,0.9)", fontSize: 12 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
                  tickLine={{ stroke: "rgba(255,255,255,0.12)" }}
                  allowDecimals={false}
                />

                <Tooltip content={<FancyTooltip />} />

                <Legend
                  content={<FancyLegend />}
                  payload={[
                    { value: "Entrantes (Real)", type: "circle", color: COLORS.realBar, id: "leg-real" },
                    { value: "Projeção", type: "circle", color: COLORS.projLine, id: "leg-proj" },
                    { value: "Média período", type: "circle", color: COLORS.avgLine, id: "leg-avgp" },
                    { value: "Média (weekday)", type: "circle", color: COLORS.weekdayLine, id: "leg-wavg" },
                    { value: "Previsão HOJE", type: "circle", color: COLORS.todayDot, id: "leg-today" },
                  ]}
                />

                {/* Linha média weekday */}
                <Line
                  type="monotone"
                  dataKey="weekdayAvg"
                  name="Média (weekday)"
                  stroke={COLORS.weekdayLine}
                  strokeWidth={2}
                  strokeDasharray="2 6"
                  dot={false}
                  isAnimationActive={false}
                />

                {/* Área projeção */}
                <Area
                  type="monotone"
                  dataKey="projecao"
                  name="Projeção"
                  stroke={COLORS.projLine}
                  fill={COLORS.projArea}
                  strokeWidth={2}
                  dot={false}
                />

                {/* Barras real */}
                <Bar
                  dataKey="entrantes"
                  name="Entrantes (Real)"
                  fill={COLORS.realBar}
                  radius={[10, 10, 2, 2]}
                  barSize={26}
                >
                  <LabelList
                    dataKey="entrantes"
                    position="top"
                    formatter={(v) => (v == null ? "" : v)}
                    fill="rgba(226,232,240,0.95)"
                    fontSize={12}
                    fontWeight={800}
                  />
                  {/* ✅ ícone do clima no histórico */}
                  <LabelList dataKey="climaIcon" content={<WeatherIconLabel />} />
                </Bar>

                {/* Linha projeção (com ícone também) */}
                <Line
                  type="monotone"
                  dataKey="projecao"
                  name="Projeção"
                  stroke={COLORS.projLine}
                  strokeWidth={3}
                  strokeDasharray="6 6"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                >
                  <LabelList
                    dataKey="projecao"
                    position="top"
                    formatter={(v) => (v == null ? "" : v)}
                    fill="rgba(167,139,250,0.95)"
                    fontSize={12}
                    fontWeight={900}
                  />
                  {/* ✅ ícone do clima na projeção */}
                  <LabelList dataKey="climaIcon" content={<WeatherIconLabel />} />
                </Line>

                {/* Média do período */}
                <ReferenceLine
                  y={kpis.avgPeriodo}
                  name="Média período"
                  stroke={COLORS.avgLine}
                  strokeDasharray="4 6"
                  ifOverflow="extendDomain"
                  label={{
                    value: `Média ${kpis.avgPeriodo}`,
                    position: "insideTopRight",
                    fill: COLORS.avgLine,
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                />

                {/* Previsão HOJE (ponto) */}
                {kpis.todayForecast > 0 && (
                  <ReferenceDot
                    x="HOJE"
                    y={kpis.todayForecast}
                    r={7}
                    fill={COLORS.todayDot}
                    stroke="rgba(0,0,0,0.55)"
                    strokeWidth={2}
                    isFront
                    label={{
                      value: `Prev ${kpis.todayForecast}`,
                      position: "top",
                      fill: COLORS.todayDot,
                      fontSize: 12,
                      fontWeight: 900,
                    }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Clima agora */}
          <div className="rounded-2xl p-4 border" style={{ background: COLORS.panel, borderColor: COLORS.border }}>
            <p className="font-semibold mb-3 flex items-center gap-2" style={{ color: COLORS.title }}>
              <CloudSun size={18} />
              Clima (agora)
            </p>

            <div className="rounded-2xl border p-4" style={{ background: COLORS.panel2, borderColor: "rgba(255,255,255,0.10)" }}>
              <div className="flex items-center justify-between">
                <div className="text-sm" style={{ color: COLORS.textDim }}>Condição</div>
                <div className="text-lg font-black" style={{ color: COLORS.title }}>
                  {climaNow.icon} {climaNow.cond}
                </div>
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span style={{ color: COLORS.textDim }}>Temperatura</span>
                  <span className="font-semibold">{climaNow.temp != null ? `${climaNow.temp} °C` : "—"}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2" style={{ color: COLORS.textDim }}>
                    <Droplets size={16} /> Chuva (mm)
                  </span>
                  <span className="font-semibold">{climaNow.mm}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2" style={{ color: COLORS.textDim }}>
                    <Wind size={16} /> Vento
                  </span>
                  <span className="font-semibold">{climaNow.vento}</span>
                </div>
              </div>
            </div>

            <div className="mt-3 text-xs" style={{ color: COLORS.textDim }}>
              Param: <span style={{ color: COLORS.text }}>{cityData.cidade_param}</span>
            </div>
          </div>
        </div>

        {/* BASE DA PROJEÇÃO */}
        {!!projectionMeta?.length && (
          <div className="rounded-2xl p-4 border" style={{ background: COLORS.panel, borderColor: COLORS.border }}>
            <p className="font-semibold" style={{ color: COLORS.title }}>
              Base da projeção (últimas ocorrências por dia da semana)
            </p>

            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
              {projectionMeta.map((m) => {
                const icon = weatherToIcon(m?.condicao);
                const impact = m?.impact_pct ?? null;
                const final = m?.final_projection ?? "—";

                return (
                  <div
                    key={`${m.data_ticket}-${m.weekday}`}
                    className="rounded-2xl border p-4"
                    style={{ borderColor: "rgba(255,255,255,0.10)", background: "rgba(0,0,0,0.22)" }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-xs" style={{ color: COLORS.textDim }}>{m.weekday || "—"}</div>
                      <div className="text-sm font-bold" style={{ color: COLORS.title }}>{m.data_ticket}</div>
                    </div>

                    <div className="mt-2 text-xs" style={{ color: COLORS.textDim }}>
                      Datas base: <span style={{ color: COLORS.text }}>{(m.base_dates || []).join(", ") || "—"}</span>
                    </div>

                    <div className="mt-1 text-xs" style={{ color: COLORS.textDim }}>
                      Valores base: <span style={{ color: COLORS.text }}>{(m.base_vals || []).join(", ") || "—"}</span>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="text-xs" style={{ color: COLORS.textDim }}>Projeção</div>
                      <div className="text-2xl font-black" style={{ color: COLORS.title }}>{final}</div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span style={{ color: COLORS.textDim }}>Clima</span>
                      <span style={{ color: COLORS.text }}>
                        {icon} {m.condicao || "—"}
                        {impact != null && (
                          <>
                            {" "}
                            • <span style={{ color: pctColor(impact), fontWeight: 900 }}>{impact}%</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TABELA */}
        <div className="rounded-2xl p-4 border" style={{ background: COLORS.panel, borderColor: COLORS.border }}>
          <p className="font-semibold mb-3" style={{ color: COLORS.title }}>
            Últimos tickets (amostra)
          </p>

          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead style={{ color: COLORS.textDim }}>
                <tr className="border-b" style={{ borderColor: "rgba(255,255,255,0.10)" }}>
                  <th className="text-left py-2 pr-4">dt_abertura</th>
                  <th className="text-left py-2 pr-4">cidade</th>
                  <th className="text-left py-2 pr-4">tipo_os</th>
                  <th className="text-left py-2 pr-4">executado</th>
                </tr>
              </thead>
              <tbody>
                {(cityData.ticketsUltimos || []).map((t, idx) => (
                  <tr key={`${idx}-${t.dt_abertura}`} className="border-b" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
                    <td className="py-2 pr-4">{String(t.dt_abertura).slice(0, 19)}</td>
                    <td className="py-2 pr-4">{t.cidade}</td>
                    <td className="py-2 pr-4">{t.tipo_os}</td>
                    <td className="py-2 pr-4">{t.executado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!cityData.ticketsUltimos?.length && (
            <div className="text-sm mt-3" style={{ color: COLORS.textDim }}>
              Nenhum ticket encontrado para este filtro.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
