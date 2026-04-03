'use client'

import { useState, useMemo } from 'react'

const fmt = (n) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n)

const fmtPct = (n) => `${n.toFixed(1)}%`

// ─── Reusable Slider ────────────────────────────────────────────────────────
function Slider({ label, hint, value, min, max, step, onChange, format }) {
  return (
    <div className="mb-6">
      <div className="flex justify-between items-start mb-1">
        <div>
          <span className="text-sm font-semibold text-gray-700">{label}</span>
          {hint && <p className="text-xs text-gray-400 mt-0.5">{hint}</p>}
        </div>
        <span className="text-sm font-bold text-blue-600 ml-2 whitespace-nowrap">
          {format(value)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full bg-gray-200 rounded-lg"
        style={{
          background: `linear-gradient(to right, #2563eb ${((value - min) / (max - min)) * 100}%, #e5e7eb ${((value - min) / (max - min)) * 100}%)`,
        }}
      />
      <div className="flex justify-between text-xs text-gray-400 mt-1">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  )
}

// ─── Metric tile ────────────────────────────────────────────────────────────
function Metric({ label, value, sub, accent }) {
  return (
    <div
      className={`rounded-xl p-4 ${
        accent
          ? 'bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200'
          : 'bg-gray-50 border border-gray-100'
      }`}
    >
      <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
        {label}
      </div>
      <div
        className={`text-xl font-bold ${accent ? 'text-blue-700' : 'text-gray-800'}`}
      >
        {value}
      </div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  )
}

// ─── Bar row ────────────────────────────────────────────────────────────────
function BarRow({ label, value, max, color, bold }) {
  const pct = Math.min((value / max) * 100, 100)
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span className={bold ? 'font-semibold text-gray-700' : 'text-gray-500'}>
          {label}
        </span>
        <span className={bold ? 'font-bold text-gray-800' : 'text-gray-500'}>
          {fmt(value)}
        </span>
      </div>
      <div className="h-7 bg-gray-100 rounded-lg overflow-hidden">
        <div
          className={`h-full rounded-lg transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

// ─── Cash flow timeline ──────────────────────────────────────────────────────
function CashFlowTimeline({ monthlyPayment, termYears, dealSize, upfrontReceived }) {
  const months = termYears * 12
  const bars = []
  for (let y = 1; y <= termYears; y++) {
    bars.push({ year: `Y${y}`, amount: monthlyPayment * 12 })
  }
  const maxBar = Math.max(...bars.map((b) => b.amount), upfrontReceived)

  return (
    <div>
      <p className="text-xs text-gray-500 mb-3">
        Annual cash inflows — financing (blue) vs. upfront lump sum (amber)
      </p>
      <div className="flex items-end gap-3 h-28">
        {/* Upfront lump sum */}
        <div className="flex flex-col items-center" style={{ width: 60 }}>
          <div
            className="w-full rounded-t-md bg-amber-400 transition-all duration-500"
            style={{ height: `${(upfrontReceived / maxBar) * 100}%` }}
          />
          <div className="text-[10px] text-gray-500 mt-1 text-center leading-tight">
            Now
          </div>
        </div>

        <div className="w-px h-full bg-gray-200" />

        {bars.map((b) => (
          <div key={b.year} className="flex flex-col items-center flex-1">
            <div
              className="w-full rounded-t-md bg-blue-500 transition-all duration-500"
              style={{ height: `${(b.amount / maxBar) * 100}%` }}
            />
            <div className="text-[10px] text-gray-500 mt-1">{b.year}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main page ───────────────────────────────────────────────────────────────
export default function FinancingCalculator() {
  const [dealSize, setDealSize] = useState(100000)
  const [financingRate, setFinancingRate] = useState(10)
  const [termYears, setTermYears] = useState(3)
  const [upfrontDiscount, setUpfrontDiscount] = useState(20)

  const c = useMemo(() => {
    const n = termYears * 12
    const monthlyPayment = dealSize / n
    const r = financingRate / 100 / 12

    // NPV of equal monthly payments discounted at vendor's financing rate
    const pvFactor = r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r
    const optionANPV = monthlyPayment * pvFactor

    // Effective discount = how much NPV vendor gives up vs. full price
    const optionACostPct = ((dealSize - optionANPV) / dealSize) * 100

    // Option B
    const optionBReceived = dealSize * (1 - upfrontDiscount / 100)
    const optionBCost = dealSize * (upfrontDiscount / 100)

    const isABetter = optionANPV >= optionBReceived
    const diff = Math.abs(optionANPV - optionBReceived)

    return {
      monthlyPayment,
      optionANPV,
      optionACostPct,
      optionACost: dealSize - optionANPV,
      optionBReceived,
      optionBCost,
      isABetter,
      diff,
    }
  }, [dealSize, financingRate, termYears, upfrontDiscount])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 py-10 px-4">
      <div className="max-w-6xl mx-auto">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight mb-2">
            Financing vs. Discount Calculator
          </h1>
          <p className="text-blue-300 text-base max-w-xl mx-auto">
            Should you sponsor the customer&rsquo;s financing, or offer a discount
            for upfront payment? See the net value impact in real time.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* ── Controls panel ──────────────────────────────────────────── */}
          <div className="lg:col-span-4 bg-white rounded-2xl shadow-2xl p-6">
            <h2 className="text-base font-bold text-gray-800 mb-5 pb-3 border-b border-gray-100 flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-blue-500" />
              Deal Parameters
            </h2>

            <Slider
              label="Deal Size"
              hint="Total contract value"
              value={dealSize}
              min={10000}
              max={1000000}
              step={5000}
              onChange={setDealSize}
              format={fmt}
            />
            <Slider
              label="Vendor&apos;s Financing Cost"
              hint="Annual rate vendor pays to offer 0% to customer"
              value={financingRate}
              min={1}
              max={25}
              step={0.5}
              onChange={setFinancingRate}
              format={(v) => `${v}%`}
            />
            <Slider
              label="Financing Term"
              hint="Length of the payment plan"
              value={termYears}
              min={1}
              max={7}
              step={1}
              onChange={setTermYears}
              format={(v) => `${v} yr${v !== 1 ? 's' : ''}`}
            />
            <Slider
              label="Upfront Discount Offered"
              hint="Discount % if customer pays in full today"
              value={upfrontDiscount}
              min={1}
              max={50}
              step={1}
              onChange={setUpfrontDiscount}
              format={(v) => `${v}%`}
            />

            {/* Legend */}
            <div className="mt-2 rounded-xl bg-slate-50 border border-slate-100 p-4 text-xs text-gray-500 space-y-2">
              <p>
                <span className="font-semibold text-gray-700">Option A — Sponsor Financing:</span>{' '}
                Vendor offers the customer 0% APR. Vendor absorbs the financing cost
                at the rate above. Customer pays the full deal value over the term.
              </p>
              <p>
                <span className="font-semibold text-gray-700">Option B — Upfront Discount:</span>{' '}
                Vendor gives the customer a one-time discount in exchange for full
                payment today.
              </p>
            </div>
          </div>

          {/* ── Results panel ───────────────────────────────────────────── */}
          <div className="lg:col-span-8 flex flex-col gap-5">

            {/* Winner banner */}
            <div
              className={`rounded-2xl p-5 shadow-xl flex items-center justify-between
                ${c.isABetter
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500'}`}
            >
              <div>
                <div className="text-white/70 text-xs font-bold uppercase tracking-widest mb-1">
                  Recommended for vendor
                </div>
                <div className="text-white text-2xl font-extrabold">
                  {c.isABetter ? 'Sponsor the Financing' : 'Offer the Discount'}
                </div>
                <div className="text-white/90 text-sm mt-1">
                  Delivers{' '}
                  <span className="font-bold">{fmt(c.diff)}</span> more net value
                  than the alternative
                </div>
              </div>
              <div className="text-white/20 text-7xl select-none hidden sm:block">
                {c.isABetter ? '↗' : '💵'}
              </div>
            </div>

            {/* Side-by-side option cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Option A */}
              <div
                className={`bg-white rounded-2xl shadow-xl p-5 border-2 transition-all
                  ${c.isABetter ? 'border-emerald-400' : 'border-gray-100'}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-800">
                    Option A &mdash; Sponsor Financing
                  </h3>
                  {c.isABetter && (
                    <span className="bg-emerald-100 text-emerald-700 text-[11px] font-bold px-2 py-0.5 rounded-full">
                      BETTER
                    </span>
                  )}
                </div>
                <div className="space-y-3">
                  <Metric
                    label="Vendor NPV Received"
                    value={fmt(c.optionANPV)}
                    sub="Present value of all payments"
                    accent={c.isABetter}
                  />
                  <Metric
                    label="Customer Monthly Payment"
                    value={fmt(c.monthlyPayment)}
                    sub={`${termYears} yr × 12 mo = ${termYears * 12} payments`}
                  />
                  <Metric
                    label="Customer Total Paid"
                    value={fmt(dealSize)}
                    sub="Full deal value, no discount"
                  />
                  <Metric
                    label="Vendor Effective Discount"
                    value={fmtPct(c.optionACostPct)}
                    sub={`${fmt(c.optionACost)} NPV foregone`}
                  />
                </div>
              </div>

              {/* Option B */}
              <div
                className={`bg-white rounded-2xl shadow-xl p-5 border-2 transition-all
                  ${!c.isABetter ? 'border-amber-400' : 'border-gray-100'}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-800">
                    Option B &mdash; Upfront Discount
                  </h3>
                  {!c.isABetter && (
                    <span className="bg-amber-100 text-amber-700 text-[11px] font-bold px-2 py-0.5 rounded-full">
                      BETTER
                    </span>
                  )}
                </div>
                <div className="space-y-3">
                  <Metric
                    label="Vendor Receives Immediately"
                    value={fmt(c.optionBReceived)}
                    sub="Single upfront payment"
                    accent={!c.isABetter}
                  />
                  <Metric
                    label="Discount Given Away"
                    value={fmt(c.optionBCost)}
                    sub={`${upfrontDiscount}% of deal value`}
                  />
                  <Metric
                    label="Customer Total Paid"
                    value={fmt(c.optionBReceived)}
                    sub="One payment, paid today"
                  />
                  <Metric
                    label="Vendor Effective Discount"
                    value={fmtPct(upfrontDiscount)}
                    sub={`${fmt(c.optionBCost)} given away`}
                  />
                </div>
              </div>
            </div>

            {/* Visual comparison */}
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <h3 className="font-bold text-gray-800 mb-5">Net Value to Vendor</h3>

              <BarRow
                label="Full Deal Value (baseline)"
                value={dealSize}
                max={dealSize}
                color="bg-gray-300"
              />
              <BarRow
                label={`Option A — Financing NPV (${financingRate}% cost, ${termYears} yr)`}
                value={c.optionANPV}
                max={dealSize}
                color={c.isABetter ? 'bg-emerald-500' : 'bg-blue-400'}
                bold={c.isABetter}
              />
              <BarRow
                label={`Option B — Upfront at ${upfrontDiscount}% discount`}
                value={c.optionBReceived}
                max={dealSize}
                color={!c.isABetter ? 'bg-amber-500' : 'bg-amber-300'}
                bold={!c.isABetter}
              />

              <div className="border-t border-gray-100 pt-4 mt-4">
                <h4 className="font-bold text-gray-700 mb-3 text-sm">
                  Annual Cash Flows
                </h4>
                <CashFlowTimeline
                  monthlyPayment={c.monthlyPayment}
                  termYears={termYears}
                  dealSize={dealSize}
                  upfrontReceived={c.optionBReceived}
                />
              </div>

              {/* Insight callout */}
              <div
                className={`mt-5 rounded-xl p-4 text-sm leading-relaxed
                  ${c.isABetter
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border border-amber-200 text-amber-800'}`}
              >
                <span className="font-bold">Key insight: </span>
                {c.isABetter
                  ? `Sponsoring ${financingRate}% financing only costs the vendor
                     ${fmtPct(c.optionACostPct)} in NPV terms — substantially less
                     than handing over a ${upfrontDiscount}% upfront discount.
                     By financing the deal, the vendor retains an extra
                     ${fmt(c.diff)} in present value.`
                  : `At a ${financingRate}% financing rate over ${termYears} year${termYears !== 1 ? 's' : ''},
                     the time-value drag (${fmtPct(c.optionACostPct)}) exceeds the
                     ${upfrontDiscount}% upfront discount. Offering the discount
                     puts ${fmt(c.diff)} more in the vendor's pocket today.`}
              </div>
            </div>

          </div>
        </div>

        <p className="text-center text-xs text-blue-900/50 mt-8">
          NPV calculated using standard present-value-of-annuity formula at the vendor&rsquo;s
          stated financing cost. All figures in USD.
        </p>
      </div>
    </div>
  )
}
