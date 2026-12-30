import { formatRupiah } from '../../lib/format';
import type { AppConfig } from '../../types';

interface ReceiptPreviewProps {
  config: Pick<
    AppConfig,
    | 'receiptCanteenName'
    | 'receiptSchoolName'
    | 'receiptSchoolAddress'
    | 'receiptFooterText'
  >;
}

const SAMPLE_ITEMS = [
  { nama: 'Roti Goreng', tipe: 'KANTIN', qty: 2, harga: 3000 },
  { nama: 'Es Teh Ikat', tipe: 'KANTIN', qty: 1, harga: 1000 },
  { nama: 'Bolu Titipan', tipe: 'TITIPAN', qty: 1, harga: 3000 },
];

export function ReceiptPreview({ config }: ReceiptPreviewProps) {
  const total = SAMPLE_ITEMS.reduce((s, i) => s + i.qty * i.harga, 0);

  return (
    <div className="rounded-2xl bg-canvas border border-dashed border-line p-5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-3 text-center">
        Preview Struk (Contoh Transaksi)
      </p>

      <div className="mx-auto max-w-[290px] bg-white rounded-xl border border-line shadow-saas p-4 text-[12px] text-ink">
        <div className="text-center space-y-0.5">
          <p className="text-sm font-extrabold text-primary-dark">
            {config.receiptCanteenName.trim() || 'Kantin Sehat'}
          </p>
          <p className="text-xs font-semibold text-ink">
            {config.receiptSchoolName.trim() || 'SDN Kebon Pedes 1'}
          </p>
          {config.receiptSchoolAddress.trim() && (
            <p className="text-[11px] text-ink-muted">{config.receiptSchoolAddress}</p>
          )}
        </div>

        <div className="my-3 border-t border-dashed border-slate-300" />

        <div className="space-y-1 text-[11px]">
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">No</span>
            <span className="font-bold tabular-nums">TRX-20261223-0001</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Tanggal</span>
            <span>23 Des 2026 09:15 WIB</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Guru</span>
            <span>Pak Budi Santoso</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Metode</span>
            <span className="font-semibold">CASH</span>
          </div>
        </div>

        <div className="my-3 border-t border-dashed border-slate-300" />

        <div className="space-y-2">
          {SAMPLE_ITEMS.map((item) => (
            <div key={item.nama} className="flex justify-between gap-2">
              <div>
                <p className="font-medium leading-tight">{item.nama}</p>
                <p className="text-[10px] text-ink-muted tabular-nums">
                  {item.tipe} · {item.qty} × {formatRupiah(item.harga)}
                </p>
              </div>
              <span className="font-semibold tabular-nums">
                {formatRupiah(item.qty * item.harga)}
              </span>
            </div>
          ))}
        </div>

        <div className="my-3 border-t border-dashed border-slate-300" />

        <div className="space-y-1">
          <div className="flex justify-between text-sm font-extrabold text-primary">
            <span>Total</span>
            <span className="tabular-nums">{formatRupiah(total)}</span>
          </div>
          <div className="flex justify-between text-[11px] text-ink-muted">
            <span>Diterima</span>
            <span className="tabular-nums">{formatRupiah(20000)}</span>
          </div>
          <div className="flex justify-between text-[11px] text-ink-muted">
            <span>Kembalian</span>
            <span className="tabular-nums">{formatRupiah(10000)}</span>
          </div>
        </div>

        {config.receiptFooterText.trim() && (
          <>
            <div className="my-3 border-t border-dashed border-slate-300" />
            <p className="text-[11px] text-center text-ink-muted whitespace-pre-line">
              {config.receiptFooterText}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
