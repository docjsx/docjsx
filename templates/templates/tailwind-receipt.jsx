/**
 * React + Tailwind Receipt — DocJSX MIT template
 *
 * A compact payment receipt that shows off print backgrounds without visual
 * noise: a solid ink header band, a tinted details panel, a dashed tear line
 * and a single emerald "paid" accent. `print-color-adjust: exact` keeps every
 * fill in the PDF, and the card is kept on one page with `break-inside-avoid`.
 */

const money = (value, code = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: code })
    .format(Number(value) || 0)
    .replace(/^-/, '\u2212');

const Label = ({ children, className = 'text-zinc-500' }) => (
  <p className={`text-[8px] font-bold uppercase tracking-[0.16em] ${className}`}>{children}</p>
);

export default function TailwindReceipt(props) {
  const {
    merchant = 'Vellum Studio',
    merchantTagline = 'Design documents, typeset properly',
    receiptNumber = 'RCPT-8F42-0117',
    paidOn = 'January 17, 2027 · 09:42 UTC',
    customerEmail = 'ada@northstar.example',
    currency: code = 'USD',
    method = { brand: 'Visa', last4: '4242' },
    plan = 'Vellum Team — monthly',
    periodStart = 'Jan 17, 2027',
    periodEnd = 'Feb 17, 2027',
    lines = [
      { label: 'Team plan', detail: '8 seats × $18.00', amount: 144 },
      { label: 'Extra storage', detail: '200 GB × $0.05', amount: 10 },
      { label: 'Annual loyalty credit', detail: 'THANKYOU10', amount: -14.4 },
    ],
    taxRate = 0.0725,
    footer = 'Questions about this receipt? Write to billing@vellum.example and include the receipt number above.',
  } = props;

  const subtotal = lines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0);
  const tax = subtotal * (Number(taxRate) || 0);
  const total = subtotal + tax;

  return (
    <article className="mx-auto w-full max-w-[4.9in] font-['Helvetica_Neue',Arial,sans-serif] text-[10.5px] text-zinc-900 antialiased [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
      <div className="overflow-hidden rounded-[10px] bg-white ring-[0.5px] ring-zinc-300 break-inside-avoid">
        <header className="bg-zinc-950 px-8 pb-8 pt-7 text-white">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-[5px] bg-white text-[11px] font-bold text-zinc-950">
                {String(merchant).charAt(0)}
              </span>
              <div>
                <p className="text-[12px] font-bold leading-tight tracking-[-0.01em]">{merchant}</p>
                <p className="text-[9px] leading-tight text-zinc-400">{merchantTagline}</p>
              </div>
            </div>
            <Label className="pt-1.5 text-zinc-400">Receipt</Label>
          </div>

          <Label className="mt-12 text-zinc-400">Amount paid</Label>
          <p className="mt-2 text-[40px] leading-none tracking-[-0.035em] tabular-nums">
            {money(total, code)}
          </p>
          <p className="mt-3 flex items-center gap-2 text-[9.5px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.14em] text-emerald-400">
              <span className="block h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Paid
            </span>
            <span className="text-zinc-600">/</span>
            <span className="tabular-nums">{paidOn}</span>
          </p>
        </header>

        <section className="grid grid-cols-2 gap-x-6 gap-y-4 bg-zinc-100 px-8 py-5">
          {[
            ['Billed to', customerEmail, 'break-all'],
            ['Receipt number', receiptNumber, 'font-mono text-[10px]'],
            ['Payment method', `${method.brand} •••• ${method.last4}`, 'tabular-nums'],
            ['Billing period', `${periodStart} – ${periodEnd}`, 'tabular-nums'],
          ].map(([term, value, className]) => (
            <div key={term} className="min-w-0">
              <Label>{term}</Label>
              <p className={`mt-1.5 leading-snug ${className}`}>{value}</p>
            </div>
          ))}
        </section>

        <section className="px-8 pb-7 pt-6">
          <Label>{plan}</Label>
          <ul className="mt-2">
            {lines.map((line, index) => (
              <li
                key={index}
                className="flex items-baseline justify-between gap-6 border-b-[0.5px] border-zinc-200 py-2.5 break-inside-avoid"
              >
                <div>
                  <p className="text-[11px]">{line.label}</p>
                  {line.detail ? (
                    <p className="mt-0.5 text-[9px] tabular-nums text-zinc-500">{line.detail}</p>
                  ) : null}
                </div>
                <p
                  className={`text-[11px] tabular-nums ${
                    Number(line.amount) < 0 ? 'text-emerald-700' : ''
                  }`}
                >
                  {money(line.amount, code)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="ml-auto mt-3 w-[2.3in]">
            <div className="flex justify-between py-1">
              <dt className="text-zinc-500">Subtotal</dt>
              <dd className="tabular-nums">{money(subtotal, code)}</dd>
            </div>
            <div className="flex justify-between py-1">
              <dt className="text-zinc-500">
                Sales tax{' '}
                <span className="tabular-nums">({((Number(taxRate) || 0) * 100).toFixed(2)}%)</span>
              </dt>
              <dd className="tabular-nums">{money(tax, code)}</dd>
            </div>
          </dl>
        </section>

        <div className="mx-4 border-t border-dashed border-zinc-300" />

        <section className="flex items-baseline justify-between bg-zinc-50 px-8 py-4">
          <p className="text-[11px] font-bold">Total paid</p>
          <p className="text-[15px] font-bold tracking-[-0.01em] tabular-nums">
            {money(total, code)}
          </p>
        </section>
      </div>

      {footer ? (
        <p className="mx-auto mt-5 max-w-[3.8in] text-center text-[9px] leading-[1.6] text-zinc-400">
          {footer}
        </p>
      ) : null}
    </article>
  );
}
