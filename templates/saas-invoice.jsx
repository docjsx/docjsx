/**
 * SaaS Invoice — DocJSX MIT template
 *
 * A Letter-size invoice with one disciplined accent, hairline rules and
 * tabular numerals. Props are plain JSON and every value has a fallback, so
 * the template renders even with `{}` as props.
 *
 * Print notes: rows, totals and the footer use `break-inside-avoid`, and the
 * table header repeats if a long invoice spills onto a second page.
 */

const currency = (value, code = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: code })
    .format(Number(value) || 0)
    .replace(/^-/, '\u2212');

const Label = ({ children, className = '' }) => (
  <p className={`text-[8.5px] font-bold uppercase tracking-[0.14em] text-neutral-400 ${className}`}>
    {children}
  </p>
);

const Address = ({ party }) => (
  <>
    <p className="mt-2 text-[11px] font-bold text-neutral-900">{party.name}</p>
    <address className="mt-1 text-[10px] leading-[1.6] text-neutral-500 not-italic">
      {(party.lines || []).map((line) => (
        <div key={line}>{line}</div>
      ))}
    </address>
  </>
);

export default function SaasInvoice(props) {
  const {
    invoiceNumber = 'INV-2027-0042',
    issuedOn = 'January 4, 2027',
    dueOn = 'February 3, 2027',
    currency: code = 'USD',
    status = 'Open',
    from = {
      name: 'Meridian Cloud, Inc.',
      lines: ['500 Howard Street, Suite 300', 'San Francisco, CA 94105', 'billing@meridian.example'],
    },
    billTo = {
      name: 'Northstar Labs, Inc.',
      lines: ['Attn: Accounts Payable', '2200 Westlake Ave, Floor 6', 'Seattle, WA 98121'],
    },
    items = [
      { description: 'Team plan — January 2027', quantity: 1, unitPrice: 480 },
      { description: 'Managed Postgres, db.standard-4', quantity: 2, unitPrice: 186 },
      { description: 'Object storage (TB-month)', quantity: 4, unitPrice: 23 },
      { description: 'Egress bandwidth (100 GB blocks)', quantity: 12, unitPrice: 9 },
      { description: 'Business support', quantity: 1, unitPrice: 250 },
    ],
    taxRate = 0.1035,
    amountPaid = 0,
    notes = 'Payment is due within 30 days by ACH or wire. Remittance details are in your billing portal at meridian.example/billing — please reference the invoice number.',
  } = props;

  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0,
  );
  const tax = subtotal * (Number(taxRate) || 0);
  const total = subtotal + tax;
  const paid = Number(amountPaid) || 0;
  const balance = total - paid;

  return (
    <article className="mx-auto flex min-h-[9.7in] w-full max-w-[7.3in] flex-col bg-white font-['Helvetica_Neue',Arial,sans-serif] text-[10.5px] text-neutral-900 antialiased">
      <header className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span className="block h-3 w-3 rounded-[2px] bg-blue-700" />
          <span className="text-[13px] font-bold tracking-[-0.01em]">{from.name}</span>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em]">Invoice</p>
          <p className="mt-1 font-mono text-[10px] text-neutral-500">{invoiceNumber}</p>
        </div>
      </header>

      <section className="mt-16 flex items-end justify-between break-inside-avoid">
        <div>
          <Label>Amount due</Label>
          <p className="mt-2 text-[46px] leading-none tracking-[-0.035em] tabular-nums">
            {currency(balance, code)}
          </p>
        </div>
        <div className="pb-1 text-right">
          <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-700">
            <span className="block h-1.5 w-1.5 rounded-full bg-blue-700" />
            {status}
          </p>
          <p className="mt-1.5 text-[11px] text-neutral-500">Due {dueOn}</p>
        </div>
      </section>

      <section className="mt-10 grid grid-cols-[1fr_1fr_0.9fr] gap-8 border-t-[0.5px] border-neutral-900 pt-5 break-inside-avoid">
        <div>
          <Label>Billed to</Label>
          <Address party={billTo} />
        </div>
        <div>
          <Label>From</Label>
          <Address party={from} />
        </div>
        <dl className="pt-[3px] text-[10px] leading-[1.6]">
          {[
            ['Issued', issuedOn],
            ['Due', dueOn],
            ['Currency', String(code).toUpperCase()],
          ].map(([term, value], index) => (
            <div
              key={term}
              className={`flex items-baseline justify-between gap-4 ${index ? 'mt-1' : ''}`}
            >
              <dt className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                {term}
              </dt>
              <dd className="text-right tabular-nums text-neutral-900">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <table className="mt-12 w-full border-collapse">
        <thead>
          <tr className="border-b-[0.5px] border-neutral-900 text-[8.5px] uppercase tracking-[0.14em] text-neutral-400">
            <th className="w-8 pb-2 text-left font-bold">#</th>
            <th className="pb-2 text-left font-bold">Description</th>
            <th className="w-16 pb-2 text-right font-bold">Qty</th>
            <th className="w-24 pb-2 text-right font-bold">Unit price</th>
            <th className="w-28 pb-2 text-right font-bold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index} className="border-b-[0.5px] border-neutral-200 break-inside-avoid">
              <td className="py-2.5 align-top font-mono text-[9px] leading-[15px] text-neutral-400">
                {String(index + 1).padStart(2, '0')}
              </td>
              <td className="py-2.5 pr-4 align-top">{item.description}</td>
              <td className="py-2.5 text-right align-top tabular-nums text-neutral-500">
                {item.quantity}
              </td>
              <td className="py-2.5 text-right align-top tabular-nums text-neutral-500">
                {currency(item.unitPrice, code)}
              </td>
              <td className="py-2.5 text-right align-top tabular-nums">
                {currency((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), code)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-5 flex justify-end break-inside-avoid">
        <dl className="w-[2.9in]">
          <div className="flex justify-between py-1">
            <dt className="text-neutral-500">Subtotal</dt>
            <dd className="tabular-nums">{currency(subtotal, code)}</dd>
          </div>
          <div className="flex justify-between py-1">
            <dt className="text-neutral-500">
              Tax <span className="tabular-nums">({((Number(taxRate) || 0) * 100).toFixed(2)}%)</span>
            </dt>
            <dd className="tabular-nums">{currency(tax, code)}</dd>
          </div>
          {paid > 0 ? (
            <div className="flex justify-between py-1">
              <dt className="text-neutral-500">Paid</dt>
              <dd className="tabular-nums">{currency(-paid, code)}</dd>
            </div>
          ) : null}
          <div className="mt-2 flex items-baseline justify-between border-t-[0.5px] border-neutral-900 pt-3">
            <dt className="font-bold">Balance due</dt>
            <dd className="text-[16px] font-bold tracking-[-0.01em] tabular-nums text-blue-700">
              {currency(balance, code)}
            </dd>
          </div>
        </dl>
      </section>

      <footer className="mt-auto grid grid-cols-[1fr_auto] items-end gap-10 border-t-[0.5px] border-neutral-200 pt-4 break-inside-avoid">
        <div className="max-w-[4.6in]">
          {notes ? (
            <>
              <Label>Notes</Label>
              <p className="mt-1.5 text-[9.5px] leading-[1.6] text-neutral-500">{notes}</p>
            </>
          ) : null}
        </div>
        <p className="text-right font-mono text-[9px] text-neutral-400">{invoiceNumber}</p>
      </footer>
    </article>
  );
}
