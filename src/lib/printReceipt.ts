import { formatRupiah, formatTanggal, formatWaktu } from './format';
import type { AppConfig, Transaksi } from '../types';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function printReceipt(trx: Transaksi, config: AppConfig): void {
  const popup = window.open('', '_blank', 'width=380,height=660');
  if (!popup) return;

  const canteenName = escapeHtml(config.receiptCanteenName.trim() || 'Kantin Sehat');
  const schoolName = escapeHtml(config.receiptSchoolName.trim() || 'SDN Kebon Pedes 1');
  const schoolAddress = escapeHtml(config.receiptSchoolAddress.trim());
  const footerText = escapeHtml(config.receiptFooterText.trim());

  const rows = trx.items
    .map(
      (item) => `
      <tr>
        <td style="padding:4px 0;">
          <div>${escapeHtml(item.nama)}</div>
          <div style="font-size:10px;color:#64748b;">${item.tipe} · ${item.qty} × ${formatRupiah(item.hargaSatuan)}</div>
        </td>
        <td style="text-align:right;vertical-align:top;padding:4px 0;">${formatRupiah(item.subtotal)}</td>
      </tr>`,
    )
    .join('');

  const html = `<!doctype html>
  <html lang="id">
    <head>
      <meta charset="utf-8" />
      <title>Struk ${escapeHtml(trx.nomor)}</title>
      <style>
        body { font-family: system-ui, sans-serif; color:#0f172a; padding:16px; max-width:300px; margin:0 auto; font-size:12px; }
        h1 { font-size:15px; margin:0; text-align:center; color:#064e3b; }
        p.school { font-size:12px; font-weight:600; margin:2px 0 0; text-align:center; color:#0f172a; }
        p.sub { font-size:11px; margin:2px 0 12px; text-align:center; color:#64748b; }
        .line { border-top:1px dashed #cbd5e1; margin:10px 0; }
        table { width:100%; border-collapse:collapse; }
        .row { display:flex; justify-content:space-between; margin:3px 0; gap:8px; }
        .total { font-size:14px; font-weight:700; color:#059669; }
      </style>
    </head>
    <body>
      <h1>${canteenName}</h1>
      <p class="school">${schoolName}</p>
      ${schoolAddress ? `<p class="sub">${schoolAddress}</p>` : '<div style="margin-bottom:10px;"></div>'}
      <div class="row"><span>No</span><strong>${escapeHtml(trx.nomor)}</strong></div>
      <div class="row"><span>Tanggal</span><span>${formatTanggal(trx.tanggal)} ${formatWaktu(trx.tanggal)}</span></div>
      <div class="row"><span>Guru</span><span>${escapeHtml(trx.guruNama)}</span></div>
      <div class="row"><span>Metode</span><span>${trx.metode}</span></div>
      ${trx.status === 'DIBATALKAN' ? `<p style="color:#dc2626;font-weight:700;text-align:center;">DIBATALKAN</p>` : ''}
      <div class="line"></div>
      <table>${rows}</table>
      <div class="line"></div>
      <div class="row total"><span>Total</span><span>${formatRupiah(trx.total)}</span></div>
      ${trx.metode === 'CASH' && typeof trx.uangDiterima === 'number'
        ? `<div class="row"><span>Diterima</span><span>${formatRupiah(trx.uangDiterima)}</span></div>
           <div class="row"><span>Kembalian</span><span>${formatRupiah(trx.kembalian ?? 0)}</span></div>`
        : ''}
      ${footerText ? `<div class="line"></div><p class="sub" style="margin:8px 0 0;white-space:pre-line;">${footerText}</p>` : ''}
      <script>window.onload = () => { window.print(); };</script>
    </body>
  </html>`;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
}
