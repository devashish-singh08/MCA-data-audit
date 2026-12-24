import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceArea,
  LabelList,
} from 'recharts';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileJson,
  Info,
  RotateCcw,
  ShieldAlert,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import defaultFilings from './data/filings.json';
import {
  formatExactINR,
  formatINR,
  formatIndianDate,
  formatRawAmount,
  fromLakhs,
  validateAndAnalyze,
} from './utils/parseFilings.js';

function Badge({ label, tone = 'neutral' }) {
  const styles = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium leading-tight ${
        styles[tone] || styles.neutral
      }`}
    >
      {label}
    </span>
  );
}

function summarizeRecord(rec) {
  const r = rec.raw;
  const form = String(rec.form).toLowerCase();
  if (form === 'incorporation') {
    return `Incorporated with ${formatExactINR(r.capital_inr)} initial capital and directors: ${(r.directors || []).join(', ')}.`;
  }
  if (form === 'accounts') {
    const rev = formatRawAmount(r.revenue, r.unit);
    const prof = formatRawAmount(r.profit, r.unit);
    return `Reported revenue of ${rev} and ${r.profit < 0 ? 'net loss' : 'net profit'} of ${prof}${r.note ? ` (${r.note} filing)` : ''}.`;
  }
  if (form === 'annual return') {
    return `Annual return confirmed ${r.shareholders} shareholder${r.shareholders === 1 ? '' : 's'}.`;
  }
  if (form === 'share allotment') {
    const perShare = r.shares ? Math.round(r.raised_inr / r.shares) : null;
    return `Allotted ${new Intl.NumberFormat('en-IN').format(r.shares)} shares to raise ${formatExactINR(r.raised_inr)}${perShare ? ` (${formatExactINR(perShare)}/share)` : ''}.`;
  }
  if (form === 'loan registered') {
    return `Charge/loan of ${formatExactINR(r.amount_inr)} registered with ${r.lender}.`;
  }
  if (form === 'loan repaid') {
    return `Loan repayment of ${formatExactINR(r.amount_inr)} reported for ${r.lender}.`;
  }
  if (form === 'director left') {
    return `${r.name} ceased to be a director.`;
  }
  if (form === 'director joined') {
    return `${r.name} appointed as a director.`;
  }
  return `Filed ${rec.form}.`;
}

function CustomTooltip({ active, payload, unit, previewCrores }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  if (row.missing) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-xs">
        <p className="font-semibold text-ink-900">{row.label}</p>
        <p className="mt-1 text-slate-500">No Accounts filing present in dataset.</p>
      </div>
    );
  }

  const effectiveRevL = row.suspectedCrores && previewCrores ? row.revenueLakhs * 100 : row.revenueLakhs;
  const effectiveProfL = row.suspectedCrores && previewCrores ? row.profitLakhs * 100 : row.profitLakhs;
  const margin = effectiveRevL > 0 ? (effectiveProfL / effectiveRevL) * 100 : null;

  return (
    <div className="max-w-xs rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-xs">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-ink-900">{row.label}</p>
        <span className="font-mono text-[11px] text-slate-500">{row.id}</span>
      </div>

      <div className="mt-2 space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-600">Revenue</span>
          <span className="font-semibold text-ink-900">{formatINR(effectiveRevL, unit)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-600">Net Profit</span>
          <span
            className={`font-semibold ${
              effectiveProfL < 0 ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {formatINR(effectiveProfL, unit)}
          </span>
        </div>
        {margin !== null && (
          <div className="flex justify-between gap-4 border-t border-slate-100 pt-1">
            <span className="text-slate-500">Net Margin</span>
            <span className="font-medium text-ink-700">{margin.toFixed(1)}%</span>
          </div>
        )}
        <div className="flex justify-between gap-4 pt-1 text-[10px] text-slate-500">
          <span>Raw source</span>
          <span className="font-mono">
            {formatRawAmount(row.rawRevenue, row.unit)} / {formatRawAmount(row.rawProfit, row.unit)}
          </span>
        </div>
      </div>

      {row.originalId && (
        <p className="mt-2 rounded bg-blue-50 px-2 py-1 text-[11px] text-blue-800">
          Revised filing active. vs {row.originalId}: {row.originalRevDeltaL >= 0 ? '+' : ''}
          {row.originalRevDeltaL.toFixed(1)}L rev, {row.originalProfDeltaL >= 0 ? '+' : ''}
          {row.originalProfDeltaL.toFixed(1)}L profit.
        </p>
      )}

      {row.suspectedCrores && (
        <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
          {previewCrores
            ? `Previewing source "${row.rawRevenue} / ${row.rawProfit}" as Crores (raw unit says "${row.unit}").`
            : `Needs verification: raw file labels "${row.rawRevenue} / ${row.rawProfit}" as "${row.unit}", likely meant as Crores.`}
        </p>
      )}
    </div>
  );
}

export default function App() {
  const [rawJsonObj, setRawJsonObj] = useState(defaultFilings);
  const [unit, setUnit] = useState('lakhs'); // 'lakhs' | 'crores'
  const [previewCrores, setPreviewCrores] = useState(false);
  const [expandedUIDs, setExpandedUIDs] = useState({});
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [loadError, setLoadError] = useState(null);
  const [isCustomData, setIsCustomData] = useState(false);
  const [showAllFYs, setShowAllFYs] = useState(false);

  const analysis = useMemo(() => validateAndAnalyze(rawJsonObj), [rawJsonObj]);

  const toggleExpanded = (uid) => {
    setExpandedUIDs((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

  const handleLoadFromText = () => {
    setLoadError(null);
    const trimmed = pasteText.trim();
    if (!trimmed) {
      setLoadError('Please paste JSON text or choose a .json file.');
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      setLoadError(`Invalid JSON syntax: ${err.message}`);
      return;
    }
    const check = validateAndAnalyze(parsed);
    if (!check.ok) {
      setLoadError(check.error);
      return;
    }
    setRawJsonObj(parsed);
    setIsCustomData(true);
    setShowLoadModal(false);
    setPasteText('');
    setExpandedUIDs({});
    setShowAllFYs(false);
  };

  const handleFileUpload = (e) => {
    setLoadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const check = validateAndAnalyze(parsed);
        if (!check.ok) {
          setLoadError(check.error);
          return;
        }
        setRawJsonObj(parsed);
        setIsCustomData(true);
        setShowLoadModal(false);
        setPasteText('');
        setExpandedUIDs({});
        setShowAllFYs(false);
      } catch (err) {
        setLoadError(`Could not parse "${file.name}": ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setRawJsonObj(defaultFilings);
    setIsCustomData(false);
    setPreviewCrores(false);
    setExpandedUIDs({});
    setLoadError(null);
    setShowAllFYs(false);
  };

  if (!analysis.ok) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl border border-red-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-red-700 font-semibold">
            <ShieldAlert className="h-5 w-5" />
            <span>Unable to display filings</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">{analysis.error}</p>
          <button
            onClick={handleReset}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ink-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to sample data
          </button>
        </div>
      </div>
    );
  }

  const d = analysis.data;
  const latest = d.latestAccounts;
  const latestMargin =
    latest && latest.revenueLakhs > 0 ? (latest.profitLakhs / latest.revenueLakhs) * 100 : null;
  const hasSuspectedUnitError = d.chartRows.some((r) => r.suspectedCrores);

  const chartData = d.chartRows.map((row) => {
    if (row.missing) {
      return { ...row, displayRev: null, displayProfit: null };
    }
    const revL = row.suspectedCrores && previewCrores ? row.revenueLakhs * 100 : row.revenueLakhs;
    const profL = row.suspectedCrores && previewCrores ? row.profitLakhs * 100 : row.profitLakhs;
    return {
      ...row,
      displayRev: Number(fromLakhs(revL, unit).toFixed(2)),
      displayProfit: Number(fromLakhs(profL, unit).toFixed(2)),
    };
  });

  const criticalCount = d.issues.filter((i) => i.severity === 'critical').length;
  const warningCount = d.issues.filter((i) => i.severity === 'warning').length;
  const visibleTimeline = showAllFYs ? d.timelineByFY : d.timelineByFY.slice(0, 12);

  // Custom bar label to highlight suspected unit mislabel clearly above the baseline
  const renderAnomalyBarLabel = (props) => {
    const { x, y, width, index } = props;
    const entry = chartData[index];
    if (!entry || !entry.suspectedCrores || previewCrores) return null;
    const cx = x + width / 2;
    return (
      <g>
        <rect
          x={cx - 32}
          y={y - 34}
          width={64}
          height={26}
          rx={4}
          fill="#FFFBEB"
          stroke="#D97706"
          strokeDasharray="3 2"
          strokeWidth={1}
        />
        <text
          x={cx}
          y={y - 23}
          textAnchor="middle"
          fill="#92400E"
          fontSize={9}
          fontWeight={700}
        >
          ₹{entry.rawRevenue} L?
        </text>
        <text
          x={cx}
          y={y - 12}
          textAnchor="middle"
          fill="#B45309"
          fontSize={8}
          fontWeight={500}
        >
          Check unit
        </text>
      </g>
    );
  };

  return (
    <div className="min-h-screen bg-surface-50 text-ink-900 overflow-x-hidden">
      {/* 1. Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-white">
                  <Building2 className="h-4 w-4" />
                </span>
                <h1 className="text-xl font-bold tracking-tight text-ink-900 sm:text-2xl truncate">
                  {d.companyName}
                </h1>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-500">
                {d.incRecord && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Incorporated {formatIndianDate(d.incRecord.isoDate)}
                  </span>
                )}
                <span>•</span>
                <span>
                  {d.cleanCount} active filings ({d.rawCount} raw)
                </span>
                {d.disclaimerNote && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                    <Info className="h-3 w-3 shrink-0" />
                    {d.disclaimerNote}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-surface-100 p-0.5 text-xs font-medium"
                role="group"
                aria-label="Currency unit toggle"
              >
                <button
                  onClick={() => setUnit('lakhs')}
                  className={`rounded-md px-3 py-1.5 transition ${
                    unit === 'lakhs'
                      ? 'bg-white text-ink-900 shadow-sm'
                      : 'text-ink-500 hover:text-ink-900'
                  }`}
                >
                  ₹ Lakhs
                </button>
                <button
                  onClick={() => setUnit('crores')}
                  className={`rounded-md px-3 py-1.5 transition ${
                    unit === 'crores'
                      ? 'bg-white text-ink-900 shadow-sm'
                      : 'text-ink-500 hover:text-ink-900'
                  }`}
                >
                  ₹ Crores
                </button>
              </div>

              <button
                onClick={() => {
                  setLoadError(null);
                  setShowLoadModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-900 shadow-sm hover:bg-slate-50"
              >
                <FileJson className="h-3.5 w-3.5" />
                Load JSON
              </button>

              {isCustomData && (
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-100 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to sample
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* 2. 60-Second Story & KPI Cards */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
            60-Second Story
          </p>
          <p className="mt-2 max-w-4xl text-sm leading-relaxed text-ink-700 sm:text-[15px]">
            {d.incRecord
              ? `Founded in ${d.incRecord.isoDate?.slice(0, 4)} with ${formatExactINR(d.incRecord.raw.capital_inr)} in initial capital, `
              : ''}
            <strong className="font-semibold text-ink-900">{d.companyName}</strong> scaled from early losses to{' '}
            {latest ? (
              <strong className="font-semibold text-ink-900 tabular-nums">
                {formatINR(latest.revenueLakhs, unit)}
              </strong>
            ) : (
              'strong revenue'
            )}{' '}
            in revenue and{' '}
            {latest ? (
              <strong className="font-semibold text-ink-900 tabular-nums">
                {formatINR(latest.profitLakhs, unit)}
              </strong>
            ) : (
              'positive profit'
            )}{' '}
            in {latest ? latest.label : 'its latest filing'}.{' '}
            {d.totalEquityRaisedINR > 0
              ? `It raised ${formatExactINR(d.totalEquityRaisedINR)} via share allotment`
              : ''}
            {d.earliestShareholders !== null && d.latestShareholders !== null
              ? ` and grew from ${d.earliestShareholders} to ${d.latestShareholders} shareholders.`
              : '.'}{' '}
            Before relying on these numbers for diligence, note the{' '}
            <strong className="font-semibold text-ink-900">{d.issues.length} data quality items</strong>{' '}
            flagged below—including a missing FY 2020–21 Accounts filing, a suspected unit mislabel in FY 2023–24, and a loan date conflict.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-medium text-ink-500">
                Latest Revenue {latest ? `(${latest.shortLabel})` : ''}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900 tabular-nums">
                {latest ? formatINR(latest.revenueLakhs, unit) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-ink-500">
                {latest ? `Source filing ${latest.id}` : 'No accounts'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-medium text-ink-500">Latest Profit & Margin</p>
              <p
                className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${
                  latest && latest.profitLakhs < 0 ? 'text-red-600' : 'text-ink-900'
                }`}
              >
                {latest ? formatINR(latest.profitLakhs, unit) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-ink-500 tabular-nums">
                {latestMargin !== null ? `${latestMargin.toFixed(1)}% net margin` : '—'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-medium text-ink-500">Equity Raised & Holders</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900 tabular-nums">
                {formatINR(d.totalEquityRaisedINR / 100000, unit)}
              </p>
              <p className="mt-1 text-[11px] text-ink-500">
                {d.earliestShareholders !== null && d.latestShareholders !== null
                  ? `Shareholders: ${d.earliestShareholders} → ${d.latestShareholders}`
                  : 'Shareholder count unavailable'}
              </p>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
              <p className="text-xs font-medium text-amber-900">Data Issues Flagged</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-amber-950 tabular-nums">
                {d.issues.length}
              </p>
              <p className="mt-1 text-[11px] text-amber-800">
                {criticalCount} critical · {warningCount} warning · {d.missingAnnualReturnCount} missing ARs
              </p>
            </div>
          </div>
        </section>

        {/* 3. Interactive Revenue & Profit Chart */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink-900">
                Revenue & Net Profit ({unit === 'crores' ? '₹ Crores' : '₹ Lakhs'})
              </h2>
              <p className="mt-0.5 text-xs text-ink-500">
                FY 2020–21 is intentionally left blank (no filing). FY 2021–22 uses the revised filing (S1171).
              </p>
            </div>

            {hasSuspectedUnitError && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
                <input
                  type="checkbox"
                  checked={previewCrores}
                  onChange={(e) => setPreviewCrores(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-amber-400 text-amber-700 focus:ring-amber-500"
                />
                Preview FY 2023–24 as ₹ Crores
              </label>
            )}
          </div>

          <div className="mt-5 h-72 w-full sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 28, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}`}
                  width={52}
                />
                <Tooltip content={<CustomTooltip unit={unit} previewCrores={previewCrores} />} />

                {/* Highlight missing FY gap with subtle centered label */}
                {chartData
                  .filter((r) => r.missing)
                  .map((r) => (
                    <ReferenceArea
                      key={r.fy}
                      x1={r.shortLabel}
                      x2={r.shortLabel}
                      fill="#F1F5F9"
                      stroke="#CBD5E1"
                      strokeDasharray="3 3"
                      fillOpacity={0.95}
                      label={({ viewBox }) => {
                        const cx = viewBox.x + viewBox.width / 2;
                        const cy = viewBox.y + viewBox.height / 2;
                        return (
                          <text
                            x={cx}
                            y={cy}
                            fill="#64748B"
                            fontSize={10}
                            fontWeight={500}
                            textAnchor="middle"
                            transform={`rotate(-90 ${cx} ${cy})`}
                          >
                            No accounts filed
                          </text>
                        );
                      }}
                    />
                  ))}

                <Bar dataKey="displayRev" name="Revenue" radius={[4, 4, 0, 0]} maxBarSize={44}>
                  {chartData.map((entry) => {
                    if (entry.suspectedCrores && !previewCrores) {
                      return (
                        <Cell
                          key={entry.fy}
                          fill="#FEF3C7"
                          stroke="#D97706"
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                        />
                      );
                    }
                    if (entry.suspectedCrores && previewCrores) {
                      return (
                        <Cell
                          key={entry.fy}
                          fill="#3B82F6"
                          stroke="#1D4ED8"
                          strokeDasharray="4 3"
                          strokeWidth={1.5}
                        />
                      );
                    }
                    return <Cell key={entry.fy} fill="#1E293B" />;
                  })}
                  <LabelList content={renderAnomalyBarLabel} />
                </Bar>

                <Line
                  type="monotone"
                  dataKey="displayProfit"
                  name="Net Profit"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  connectNulls={false}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (cx == null || cy == null || payload.missing) return null;
                    const color = payload.displayProfit < 0 ? '#DC2626' : '#059669';
                    return (
                      <circle
                        key={`dot-${payload.fy}`}
                        cx={cx}
                        cy={cy}
                        r={payload.suspectedCrores ? 5 : 4}
                        fill={payload.suspectedCrores ? '#FEF3C7' : color}
                        stroke={payload.suspectedCrores ? '#D97706' : '#FFFFFF'}
                        strokeWidth={2}
                      />
                    );
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-ink-900" /> Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Net Profit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Net Loss
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-amber-600 bg-amber-100" /> Needs Verification (FY 2023–24)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-slate-400 bg-slate-100" /> No Accounts Filed (FY 2020–21)
            </span>
          </div>
        </section>

        {/* 4. Year-by-Year Story Timeline */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink-900">Year-by-Year Filing Timeline</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Sorted chronologically by parsed filing date (ISO + DD/MM/YYYY safe). Click any filing to inspect its raw JSON record.
          </p>

          <div className="mt-5 space-y-5">
            {visibleTimeline.map((group) => (
              <div key={group.fy} className="grid grid-cols-1 gap-3 md:grid-cols-[120px_1fr]">
                <div className="flex flex-row items-center justify-between md:flex-col md:items-start md:justify-start">
                  <span className="text-sm font-bold text-ink-900 tabular-nums">{group.label}</span>
                  <div className="mt-0 flex gap-1 md:mt-1 md:flex-col">
                    {!group.hasAccounts && <Badge label="No Accounts" tone="red" />}
                    {!group.hasAnnualReturn && <Badge label="No AR" tone="neutral" />}
                  </div>
                </div>

                <div className="space-y-2 border-l-2 border-slate-200 pl-4">
                  {group.items.length === 0 ? (
                    <p className="py-1 text-xs italic text-slate-400">No filings recorded in this FY.</p>
                  ) : (
                    group.items.map((rec) => {
                      const isOpen = !!expandedUIDs[rec.uid];
                      return (
                        <div
                          key={rec.uid}
                          className={`rounded-lg border p-3 transition ${
                            rec.superseded
                              ? 'border-slate-200 bg-slate-50/70 opacity-80'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <button
                            onClick={() => toggleExpanded(rec.uid)}
                            className="flex w-full items-start justify-between gap-3 text-left"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-semibold text-ink-900">{rec.form}</span>
                                <span className="font-mono text-[11px] text-slate-500">{rec.id}</span>
                                <span className="text-[11px] text-slate-400">·</span>
                                <span className="text-[11px] text-slate-500">
                                  {formatIndianDate(rec.isoDate)}
                                </span>
                                {rec.badges.map((b, idx) => (
                                  <Badge key={idx} label={b.label} tone={b.tone} />
                                ))}
                              </div>
                              <p className="mt-1 text-xs text-ink-700 leading-relaxed tabular-nums">
                                {summarizeRecord(rec)}
                              </p>
                            </div>
                            <span className="mt-0.5 shrink-0 text-slate-400">
                              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </span>
                          </button>

                          {isOpen && (
                            <div className="mt-3 rounded-md border border-slate-200 bg-slate-950 p-3 text-[11px] text-slate-100 overflow-x-auto">
                              {rec.duplicateCollapsed && (
                                <p className="mb-2 text-amber-300">
                                  Collapsed duplicate raw dates: {rec.duplicateRawDates.join(' , ')}
                                </p>
                              )}
                              <pre className="font-mono leading-relaxed">
                                {JSON.stringify(rec.raw, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>

          {d.timelineByFY.length > 12 && (
            <div className="mt-4 text-center">
              <button
                onClick={() => setShowAllFYs((v) => !v)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
              >
                {showAllFYs
                  ? 'Show first 12 FYs'
                  : `Show all ${d.timelineByFY.length} FYs`}
              </button>
            </div>
          )}
        </section>

        {/* 5. Data Quality & Annual Return Compliance */}
        <section className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-ink-900">
                Annual Return Compliance ({d.fyRange.length} FYs)
              </h2>
              <span className="text-xs font-medium text-ink-500">
                {d.fyRange.length - d.missingAnnualReturnCount} filed · {d.missingAnnualReturnCount} missing
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
              {d.annualReturnCompliance.map((item) => (
                <div
                  key={item.fy}
                  className={`flex flex-col items-center rounded-lg border p-2.5 text-center ${
                    item.filed
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-surface-100 text-slate-500'
                  }`}
                >
                  {item.filed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-slate-400" />
                  )}
                  <span className="mt-1 text-[11px] font-semibold tabular-nums">{item.label}</span>
                  <span className="text-[10px]">{item.filed ? item.id : 'Missing'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-ink-900">
              Data Quality & How We Handled It
            </h2>
            <p className="mt-0.5 text-xs text-ink-500">
              Nothing is silently dropped or rewritten. Every inconsistency found in the JSON is surfaced below.
            </p>

            {/* Mobile stacked cards (375px safe, zero horizontal overflow) */}
            <div className="mt-4 space-y-3 sm:hidden">
              {d.issues.map((issue, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-surface-50 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink-900">
                      {issue.severity === 'critical' ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                      ) : issue.severity === 'warning' ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      ) : (
                        <Info className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      )}
                      {issue.category}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">{issue.ids}</span>
                  </div>
                  <p className="mt-2 text-ink-700 leading-relaxed">{issue.summary}</p>
                  <p className="mt-1.5 border-t border-slate-200 pt-1.5 text-[11px] text-ink-500">
                    <strong className="text-ink-700">Handled:</strong> {issue.handling}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="mt-4 hidden overflow-x-auto sm:block">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead>
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                    <th className="py-2.5 pr-4">Issue</th>
                    <th className="py-2.5 pr-4">Filing ID(s)</th>
                    <th className="py-2.5 pr-4">What We Found</th>
                    <th className="py-2.5">How the App Handled It</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {d.issues.map((issue, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-medium text-ink-900">
                          {issue.severity === 'critical' ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                          ) : issue.severity === 'warning' ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                          ) : (
                            <Info className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                          )}
                          {issue.category}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {issue.ids}
                      </td>
                      <td className="py-3 pr-4 text-ink-700 leading-relaxed min-w-[200px]">
                        {issue.summary}
                      </td>
                      <td className="py-3 text-ink-700 leading-relaxed min-w-[200px]">
                        {issue.handling}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* Load JSON Modal */}
      {showLoadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ink-900">Load MCA Filings JSON</h3>
              <button
                onClick={() => setShowLoadModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-ink-500">
              Upload a <code className="rounded bg-slate-100 px-1 py-0.5">.json</code> file or paste raw JSON matching the <code className="rounded bg-slate-100 px-1 py-0.5">{`{ company, filings }`}</code> structure.
            </p>

            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-surface-50 px-4 py-5 text-center hover:bg-slate-100">
              <Upload className="h-5 w-5 text-ink-500" />
              <span className="mt-1.5 text-xs font-medium text-ink-700">
                Click to upload a JSON file
              </span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={6}
              placeholder='{ "company": "Acme Pvt Ltd", "filings": [ ... ] }'
              className="mt-3 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-1 focus:ring-brand-600"
            />

            {loadError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{loadError}</span>
              </div>
            )}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                onClick={() => setShowLoadModal(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleLoadFromText}
                className="rounded-lg bg-ink-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Visualize JSON
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}