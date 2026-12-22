/*
 * Mortgage.tsx — BostonHomeGuide.com
 * Full interactive mortgage calculator with amortization schedule
 */
import { useState, useMemo, useEffect } from "react";
import { Link } from "wouter";
import { DollarSign, Percent, Calendar, Home, TrendingDown, ChevronDown, ChevronUp } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import FloatingCTA from "@/components/FloatingCTA";
import { toast } from "sonner";
import { useSEO } from "@/lib/seo";
import { trackLead } from "@/lib/analytics";
import { submitToFub, isValidEmail, isValidPhone } from "@/lib/fub";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

function formatCurrency(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

function calcMortgage(homePrice: number, downPayment: number, rate: number, termYears: number, tax: number, hoa: number, insurance: number) {
  const principal = homePrice - downPayment;
  const monthlyRate = rate / 100 / 12;
  const n = termYears * 12;
  let monthlyPI = 0;
  if (monthlyRate === 0) {
    monthlyPI = principal / n;
  } else {
    monthlyPI = (principal * monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1);
  }
  const monthlyTax = tax / 12;
  const monthlyInsurance = insurance / 12;
  const monthlyHOA = hoa;
  const total = monthlyPI + monthlyTax + monthlyInsurance + monthlyHOA;
  const totalInterest = monthlyPI * n - principal;
  return { monthlyPI, monthlyTax, monthlyInsurance, monthlyHOA, total, totalInterest, principal };
}

function buildAmortization(principal: number, rate: number, termYears: number) {
  const monthlyRate = rate / 100 / 12;
  const n = termYears * 12;
  let balance = principal;
  const rows: { year: number; payment: number; principal: number; interest: number; balance: number }[] = [];
  let monthlyPI = 0;
  if (monthlyRate === 0) {
    monthlyPI = principal / n;
  } else {
    monthlyPI = (principal * monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1);
  }

  for (let year = 1; year <= termYears; year++) {
    let yearPrincipal = 0;
    let yearInterest = 0;
    for (let m = 0; m < 12; m++) {
      const interestPayment = balance * monthlyRate;
      const principalPayment = monthlyPI - interestPayment;
      yearInterest += interestPayment;
      yearPrincipal += principalPayment;
      balance -= principalPayment;
    }
    rows.push({
      year,
      payment: monthlyPI * 12,
      principal: yearPrincipal,
      interest: yearInterest,
      balance: Math.max(0, balance),
    });
  }
  return rows;
}

const SLIDER_CSS = `
  input[type=range].calc-slider {
    -webkit-appearance: none;
    appearance: none;
    height: 6px;
    border-radius: 3px;
    outline: none;
    cursor: pointer;
    width: 100%;
  }
  input[type=range].calc-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #C89B3C;
    cursor: pointer;
    border: 3px solid white;
    box-shadow: 0 1px 4px rgba(0,0,0,0.25);
    margin-top: -8px;
  }
  input[type=range].calc-slider::-moz-range-thumb {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #C89B3C;
    cursor: pointer;
    border: 3px solid white;
    box-shadow: 0 1px 4px rgba(0,0,0,0.25);
  }
  input[type=range].calc-slider::-webkit-slider-runnable-track {
    height: 6px;
    border-radius: 3px;
  }
  input[type=range].calc-slider::-moz-range-track {
    height: 6px;
    border-radius: 3px;
    background: #E5E7EB;
  }
`;

function SliderInput({
  label, value, min, max, step, onChange, format, icon,
}: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; format: (v: number) => string; icon: React.ReactNode;
}) {
  const [text, setText] = useState(String(value));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setText(String(value));
  }, [value, editing]);

  const pct = ((value - min) / (max - min)) * 100;
  const trackBg = `linear-gradient(to right, #C89B3C 0%, #C89B3C ${pct}%, #E5E7EB ${pct}%, #E5E7EB 100%)`;

  const commit = (raw: string) => {
    const n = parseFloat(raw);
    if (!isNaN(n)) {
      const clamped = Math.min(max, Math.max(min, n));
      onChange(clamped);
      setText(String(clamped));
    } else {
      setText(String(value));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="flex items-center gap-2 text-sm font-semibold text-[#0D2137] font-body uppercase tracking-wide">
          {icon}{label}
        </label>
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={editing ? text : value}
          onFocus={() => { setEditing(true); setText(String(value)); }}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => { setEditing(false); commit(text); }}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
          className="w-32 text-right text-sm font-bold text-[#0D2137] font-body border border-gray-200 rounded-xl px-2 py-1 focus:outline-none focus:border-[#0D2137]"
        />
      </div>
      <div className="text-sm text-[#0D2137] font-body text-right mb-2">{format(value)}</div>
      <input
        type="range"
        className="calc-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ background: trackBg }}
      />
      <div className="flex justify-between text-sm text-gray-400 font-body mt-1">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}

const MORTGAGE_FAQS = [
  {
    q: "How do I estimate property tax for a home in Massachusetts?",
    a: "Divide the home's assessed value by 1,000 and multiply by the town's residential tax rate. A home assessed at $800,000 in a town with a $12 rate owes $9,600 a year. The listing or the town assessor's website will show the current bill.",
  },
  {
    q: "What interest rate should I use?",
    a: "Use the rate a lender has quoted you, if you have one. If not, start with the current national average and try half a point higher and lower to see how much the payment moves.",
  },
  {
    q: "How much house can I afford in the Boston area?",
    a: "Lenders look at your total monthly debts compared with your income, along with your credit and savings. Start from a monthly payment you're comfortable with and adjust the home price until the calculator matches it. A lender can then confirm what you qualify for.",
  },
  {
    q: "How much do I need for a down payment in Massachusetts?",
    a: "Some first-time buyer loans start at 3% down, FHA loans at 3.5%, and VA loans at 0% for eligible veterans. Putting 20% down on a conventional loan avoids private mortgage insurance.",
  },
];

export default function MortgagePage() {
  useSEO({
    title: "Massachusetts Mortgage Calculator with Taxes & Insurance",
    description: "Free Massachusetts mortgage calculator. Estimate the full monthly payment on a Boston-area home, including property tax, insurance and condo fees.",
    canonical: "https://bostonhomeguide.com/mortgage",
  });
  const [homePrice, setHomePrice] = useState(875000);
  const [downPct, setDownPct] = useState(20);
  const [rate, setRate] = useState(7.125);
  const [term, setTerm] = useState(30);
  const [tax, setTax] = useState(8750);
  const [hoa, setHoa] = useState(0);
  const [insurance, setInsurance] = useState(1500);
  const [showAmort, setShowAmort] = useState(false);
  const [leadForm, setLeadForm] = useState({ name: "", email: "", phone: "" });
  const [submitting, setSubmitting] = useState(false);

  const downPayment = (homePrice * downPct) / 100;
  const result = useMemo(
    () => calcMortgage(homePrice, downPayment, rate, term, tax, hoa, insurance),
    [homePrice, downPayment, rate, term, tax, hoa, insurance]
  );

  const amortRows = useMemo(
    () => buildAmortization(result.principal, rate, term),
    [result.principal, rate, term]
  );

  const pieData = [
    { name: "Principal & Interest", value: Math.round(result.monthlyPI) },
    { name: "Property Tax", value: Math.round(result.monthlyTax) },
    { name: "Insurance", value: Math.round(result.monthlyInsurance) },
    { name: "HOA", value: Math.round(result.monthlyHOA) },
  ].filter((d) => d.value > 0);

  const COLORS = ["#0D2137", "#C89B3C", "#1976A8", "#1A3A5C"];

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const [firstName, ...rest] = leadForm.name.trim().split(/\s+/);
    if (!firstName || !isValidEmail(leadForm.email)) {
      toast.error("Please enter your name and a valid email address.");
      return;
    }
    if (leadForm.phone && !isValidPhone(leadForm.phone)) {
      toast.error("Please enter a valid phone number.");
      return;
    }
    setSubmitting(true);
    try {
      await submitToFub({
        source: "Website — Mortgage Calculator",
        firstName,
        lastName: rest.join(" "),
        email: leadForm.email,
        phone: leadForm.phone,
        interest: "buying",
        extraNote: `Wants to be connected with a lender. Calculator: ${formatCurrency(homePrice)} home, ${downPct}% down, ${rate}% rate, ${term}-year loan, about ${formatCurrency(result.total)}/month`,
      });
      toast.success("Great! Will will connect you with a trusted local lender within 1 business day.");
      trackLead("mortgage-lender-connect");
      setLeadForm({ name: "", email: "", phone: "" });
    } catch {
      toast.error("Something went wrong. Please call (781) 456-3541 directly.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <style>{SLIDER_CSS}</style>
      <Navigation />
      <FloatingCTA />

      {/* Hero */}
      <section className="bg-[#0D2137] pt-32 pb-16">
        <div className="container text-center">
          <p className="text-sm font-semibold text-[#C89B3C] mb-3">Planning Tools</p>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Massachusetts Mortgage Calculator
          </h1>
          <p className="text-white/70 font-body text-lg max-w-xl mx-auto">
            Estimate your monthly payment, total interest, and amortization schedule for any
            Greater Boston home.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Calculator inputs */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h2 className="text-lg font-bold text-[#0D2137] mb-6">
                  Loan Details
                </h2>
                <div className="space-y-6">
                  <SliderInput
                    label="Home Price"
                    value={homePrice}
                    min={200000}
                    max={10000000}
                    step={25000}
                    onChange={setHomePrice}
                    format={(v) => formatCurrency(v)}
                    icon={<Home className="w-3.5 h-3.5 text-[#0D2137]" />}
                  />
                  <SliderInput
                    label="Down Payment"
                    value={downPct}
                    min={3}
                    max={100}
                    step={1}
                    onChange={setDownPct}
                    format={(v) => `${v}% (${formatCurrency((homePrice * v) / 100)})`}
                    icon={<DollarSign className="w-3.5 h-3.5 text-[#0D2137]" />}
                  />
                  <SliderInput
                    label="Interest Rate"
                    value={rate}
                    min={2}
                    max={20}
                    step={0.125}
                    onChange={setRate}
                    format={(v) => `${v.toFixed(3)}%`}
                    icon={<Percent className="w-3.5 h-3.5 text-[#0D2137]" />}
                  />
                  <div>
                    <label className="block text-sm font-semibold text-[#0D2137] mb-2 font-body uppercase tracking-wide">
                      Loan Term
                    </label>
                    <div className="flex gap-3">
                      {[10, 15, 20, 30].map((t) => (
                        <button
                          key={t}
                          onClick={() => setTerm(t)}
                          className={`flex-1 py-2 rounded-xl text-sm font-body font-medium transition-colors ${
                            term === t
                              ? "bg-[#0D2137] text-white"
                              : "bg-[#F4F6F8] text-[#0D2137] hover:bg-gray-100"
                          }`}
                        >
                          {t} yr
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h2 className="text-lg font-bold text-[#0D2137] mb-6">
                  Monthly Costs
                </h2>
                <div className="space-y-5">
                  <SliderInput
                    label="Annual Property Tax"
                    value={tax}
                    min={0}
                    max={300000}
                    step={500}
                    onChange={setTax}
                    format={(v) => formatCurrency(v)}
                    icon={<Calendar className="w-3.5 h-3.5 text-[#0D2137]" />}
                  />
                  <SliderInput
                    label="Annual Home Insurance"
                    value={insurance}
                    min={0}
                    max={100000}
                    step={100}
                    onChange={setInsurance}
                    format={(v) => formatCurrency(v)}
                    icon={<Home className="w-3.5 h-3.5 text-[#0D2137]" />}
                  />
                  <SliderInput
                    label="Monthly HOA"
                    value={hoa}
                    min={0}
                    max={20000}
                    step={50}
                    onChange={setHoa}
                    format={(v) => formatCurrency(v)}
                    icon={<DollarSign className="w-3.5 h-3.5 text-[#0D2137]" />}
                  />
                </div>
              </div>

              {/* Amortization table */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <button
                  className="w-full flex items-center justify-between p-6 text-left hover:bg-[#F4F6F8] transition-colors"
                  onClick={() => setShowAmort(!showAmort)}
                >
                  <h2 className="text-lg font-bold text-[#0D2137]">
                    Amortization Schedule
                  </h2>
                  {showAmort ? <ChevronUp className="w-5 h-5 text-[#0D2137]" /> : <ChevronDown className="w-5 h-5 text-[#0D2137]" />}
                </button>
                {showAmort && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm font-body">
                      <thead>
                        <tr className="bg-[#F4F6F8] border-y border-gray-100">
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-500 uppercase tracking-wide">Year</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-500 uppercase tracking-wide">Principal</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-500 uppercase tracking-wide">Interest</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-500 uppercase tracking-wide">Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {amortRows.map((row, i) => (
                          <tr key={row.year} className={`border-b border-gray-50 ${i % 2 === 0 ? "" : "bg-[#F4F6F8]"}`}>
                            <td className="py-2.5 px-4 text-[#0D2137] font-medium">{row.year}</td>
                            <td className="py-2.5 px-4 text-right text-green-600">{formatCurrency(row.principal)}</td>
                            <td className="py-2.5 px-4 text-right text-red-500">{formatCurrency(row.interest)}</td>
                            <td className="py-2.5 px-4 text-right text-[#0D2137]">{formatCurrency(row.balance)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Results sidebar */}
            <div className="space-y-5">
              {/* Monthly payment */}
              <div className="bg-[#0D2137] rounded-2xl p-6 text-center">
                <p className="text-white/60 font-body text-sm uppercase tracking-wider mb-2">
                  Estimated Monthly Payment
                </p>
                <p className="text-4xl font-bold text-white mb-1">
                  {formatCurrency(result.total)}
                </p>
                <p className="text-white/50 text-sm font-body">/month</p>

                <div className="mt-5 pt-5 border-t border-white/10 space-y-2.5">
                  {[
                    { label: "Principal & Interest", value: result.monthlyPI },
                    { label: "Property Tax", value: result.monthlyTax },
                    { label: "Insurance", value: result.monthlyInsurance },
                    ...(result.monthlyHOA > 0 ? [{ label: "HOA", value: result.monthlyHOA }] : []),
                  ].map((item) => (
                    <div key={item.label} className="flex justify-between text-sm">
                      <span className="text-white/60 font-body">{item.label}</span>
                      <span className="text-white font-semibold font-body">{formatCurrency(item.value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Loan summary */}
              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-3">
                {[
                  { label: "Loan Amount", value: formatCurrency(result.principal) },
                  { label: "Down Payment", value: `${formatCurrency(downPayment)} (${downPct}%)` },
                  { label: "Total Interest", value: formatCurrency(result.totalInterest) },
                  { label: "Total Cost", value: formatCurrency(result.principal + result.totalInterest) },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between text-sm">
                    <span className="text-gray-500 font-body">{item.label}</span>
                    <span className="font-semibold text-[#0D2137] font-body">{item.value}</span>
                  </div>
                ))}
              </div>

              {/* Pie chart */}
              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                <p className="text-sm font-bold text-[#0D2137] mb-3 font-body">Payment Breakdown</p>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value">
                      {pieData.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ fontFamily: "DM Sans", fontSize: 11 }} />
                    <Legend iconSize={10} wrapperStyle={{ fontSize: 11, fontFamily: "DM Sans" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Pre-approval CTA */}
              <div className="bg-[#F4F6F8] rounded-2xl p-5 border border-gray-100">
                <TrendingDown className="w-6 h-6 text-[#0D2137] mb-3" />
                <h3 className="font-bold text-[#0D2137] text-base mb-2">
                  Get Pre-Approved
                </h3>
                <p className="text-sm text-gray-500 font-body mb-4">
                  Will works with trusted local lenders who offer competitive rates for Greater
                  Boston buyers. Get connected today.
                </p>
                <form onSubmit={handleLeadSubmit} className="space-y-3">
                  {[
                    { key: "name", placeholder: "Your name", type: "text" },
                    { key: "email", placeholder: "Email address", type: "email" },
                    { key: "phone", placeholder: "Phone (optional)", type: "tel" },
                  ].map((f) => (
                    <input
                      key={f.key}
                      type={f.type}
                      placeholder={f.placeholder}
                      value={leadForm[f.key as keyof typeof leadForm]}
                      onChange={(e) => setLeadForm({ ...leadForm, [f.key]: e.target.value })}
                      required={f.key !== "phone"}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-body text-[#0D2137] focus:outline-none focus:border-[#0D2137]"
                    />
                  ))}
                  <button type="submit" disabled={submitting} className="btn-gold w-full text-sm text-center py-2.5 disabled:opacity-60">
                    {submitting ? "Sending..." : "Connect Me with a Lender"}
                  </button>
                  <p className="text-xs text-gray-400 font-body text-center leading-relaxed">
                    By submitting this form, you agree to be contacted by Firefly Real Estate, Inc., d/b/a Will Shao at REMAX Executive Realty, by phone, text message, and email regarding your real estate inquiry. Msg &amp; data rates may apply. Message frequency varies. Reply STOP to unsubscribe, HELP for help. Your information will never be sold or shared with third parties for promotional purposes. See our{" "}
                    <Link href="/privacy-policy" className="underline hover:text-[#1A3A5C]">Privacy Policy</Link>{" "}
                    and{" "}
                    <Link href="/terms" className="underline hover:text-[#1A3A5C]">Terms &amp; Conditions</Link>.
                  </p>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How to use the calculator */}
      <section className="pb-16">
        <div className="container">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-bold text-[#0D2137] mb-4">What Goes Into a Massachusetts Mortgage Payment</h2>
            <p className="text-gray-600 font-body leading-relaxed mb-4">
              Your monthly payment is usually four things: loan principal, interest, property tax and
              homeowner's insurance. Condos add a monthly fee. If you put down less than 20% on a
              conventional loan, you'll likely pay private mortgage insurance (PMI) too, which this
              calculator doesn't include.
            </p>
            <p className="text-gray-600 font-body leading-relaxed mb-8">
              For example, an $800,000 home with 20% down is a $640,000 loan. At a 7% rate over 30 years,
              principal and interest come to about $4,258 a month. A $9,600 yearly tax bill adds $800, and
              $1,800 of insurance adds $150, for a total of about $5,208.
            </p>
            <h2 className="text-2xl font-bold text-[#0D2137] mb-4">Common Questions</h2>
            <dl>
              {MORTGAGE_FAQS.map((faq) => (
                <div key={faq.q} className="py-4 border-t border-gray-100">
                  <dt className="font-bold text-[#0D2137] font-body mb-1.5">{faq.q}</dt>
                  <dd className="text-gray-600 font-body leading-relaxed">{faq.a}</dd>
                </div>
              ))}
            </dl>
            <p className="text-gray-600 font-body leading-relaxed mt-6">
              Next, see{" "}
              <Link href="/blog/how-much-to-buy-home-massachusetts" className="text-[#1D5C9E] font-semibold hover:underline">how much you need to buy a home in Massachusetts</Link>,{" "}
              <Link href="/blog/first-time-buyer-programs-massachusetts" className="text-[#1D5C9E] font-semibold hover:underline">first-time buyer programs</Link>, or current prices in our{" "}
              <Link href="/market" className="text-[#1D5C9E] font-semibold hover:underline">market report</Link>.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
