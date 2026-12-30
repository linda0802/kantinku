import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatRupiah, formatTanggal, formatWaktu } from './format';
import type { BagiHasilReport } from '../services/bagiHasilService';
import type { LaporanData } from '../services/laporanService';

export function exportLaporanPdf(data: LaporanData, bagiHasil?: BagiHasilReport): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFontSize(14);
  doc.setTextColor(6, 78, 59);
  doc.text('Laporan Penjualan Kantin', 14, 16);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('SDN Kebon Pedes 1 · Kabupaten Bogor', 14, 22);
  doc.text(`Periode: ${data.labelPeriode}`, 14, 27);

  autoTable(doc, {
    startY: 33,
    head: [['Ringkasan Metrik', 'Nilai']],
    body: [
      ['Total Penjualan', formatRupiah(data.totalPenjualan)],
      ['Jumlah Transaksi', String(data.jumlahTransaksi)],
      ['Total Cash', formatRupiah(data.totalCash)],
      ['Total QR', formatRupiah(data.totalQr)],
      ['Produk Kantin Terjual', `${data.qtyKantin} pcs (${formatRupiah(data.omzetKantin)})`],
      ['Produk Titipan Terjual', `${data.qtyTitipan} pcs (${formatRupiah(data.omzetTitipan)})`],
      ['Hak Pemilik Titipan', formatRupiah(data.totalBagianPemilik)],
      ['Bagian Kantin (Titipan)', formatRupiah(data.totalBagianKantin)],
    ],
    headStyles: { fillColor: [5, 150, 105] },
    theme: 'grid',
    styles: { fontSize: 9 },
  });

  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 95;

  autoTable(doc, {
    startY: afterSummaryY + 8,
    head: [['Produk Terlaris', 'Jenis', 'Terjual', 'Omzet']],
    body:
      data.produkTerlaris.length > 0
        ? data.produkTerlaris.map((p) => [p.nama, p.tipe, `${p.qty} pcs`, formatRupiah(p.omzet)])
        : [['Belum ada data', '-', '-', '-']],
    headStyles: { fillColor: [5, 150, 105] },
    styles: { fontSize: 9 },
  });

  const afterProductsY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 150;

  autoTable(doc, {
    startY: afterProductsY + 8,
    head: [['Guru Melayani', 'Transaksi', 'Total Penjualan']],
    body:
      data.perGuru.length > 0
        ? data.perGuru.map((g) => [g.guruNama, String(g.jumlahTransaksi), formatRupiah(g.totalPenjualan)])
        : [['Belum ada data', '-', '-']],
    headStyles: { fillColor: [6, 78, 59] },
    styles: { fontSize: 9 },
  });

  if (bagiHasil) {
    const afterGuruY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 190;
    autoTable(doc, {
      startY: afterGuruY + 8,
      head: [['Bagi Hasil Pemilik', 'Terjual', 'Sisa/Kembali', 'Kantin', 'Hak Pemilik', 'Dibayar', 'Sisa']],
      body:
        bagiHasil.perPemilik.length > 0
          ? bagiHasil.perPemilik.map((p) => [
              p.namaPemilik,
              `${p.qtyTerjual} pcs`,
              `${p.qtyTersisa}/${p.qtyDikembalikan}`,
              formatRupiah(p.bagianKantin),
              formatRupiah(p.hakPemilik),
              formatRupiah(p.sudahDibayar),
              formatRupiah(p.sisaBelumDibayar),
            ])
          : [['Belum ada data', '-', '-', '-', '-', '-', '-']],
      headStyles: { fillColor: [249, 115, 22] },
      styles: { fontSize: 8 },
    });
  }

  doc.save(`laporan-kantin-${data.periode}.pdf`);
}

export function exportLaporanExcel(data: LaporanData, bagiHasil?: BagiHasilReport): void {
  const wb = XLSX.utils.book_new();

  const summarySheet = XLSX.utils.json_to_sheet([
    { Metrik: 'Periode', Nilai: data.labelPeriode },
    { Metrik: 'Total Penjualan', Nilai: data.totalPenjualan },
    { Metrik: 'Jumlah Transaksi', Nilai: data.jumlahTransaksi },
    { Metrik: 'Total Cash', Nilai: data.totalCash },
    { Metrik: 'Total QR', Nilai: data.totalQr },
    { Metrik: 'Qty Produk Kantin', Nilai: data.qtyKantin },
    { Metrik: 'Omzet Produk Kantin', Nilai: data.omzetKantin },
    { Metrik: 'Qty Produk Titipan', Nilai: data.qtyTitipan },
    { Metrik: 'Omzet Produk Titipan', Nilai: data.omzetTitipan },
    { Metrik: 'Hak Pemilik Titipan', Nilai: data.totalBagianPemilik },
    { Metrik: 'Bagian Kantin dari Titipan', Nilai: data.totalBagianKantin },
  ]);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Ringkasan');

  const produkSheet = XLSX.utils.json_to_sheet(
    data.produkTerlaris.map((p) => ({
      Produk: p.nama,
      Jenis: p.tipe,
      Terjual: p.qty,
      Omzet: p.omzet,
    })),
  );
  XLSX.utils.book_append_sheet(wb, produkSheet, 'Produk Terlaris');

  const guruSheet = XLSX.utils.json_to_sheet(
    data.perGuru.map((g) => ({
      Guru: g.guruNama,
      JumlahTransaksi: g.jumlahTransaksi,
      TotalPenjualan: g.totalPenjualan,
    })),
  );
  XLSX.utils.book_append_sheet(wb, guruSheet, 'Per Guru');

  const trxSheet = XLSX.utils.json_to_sheet(
    data.transaksi.map((t) => ({
      Nomor: t.nomor,
      Tanggal: formatTanggal(t.tanggal),
      Waktu: formatWaktu(t.tanggal),
      Guru: t.guruNama,
      Metode: t.metode,
      Total: t.total,
      Item: t.items.map((i) => `${i.nama} x${i.qty}`).join(', '),
    })),
  );
  XLSX.utils.book_append_sheet(wb, trxSheet, 'Transaksi');

  if (bagiHasil) {
    const splitSheet = XLSX.utils.json_to_sheet(
      bagiHasil.perProduk.map((p) => ({
        Produk: p.nama,
        Pemilik: p.namaPemilik,
        Terjual: p.qtyTerjual,
        SisaTidakTerjual: p.qtyTersisa,
        Dikembalikan: p.qtyDikembalikan,
        Omzet: p.omzet,
        HakPemilik: p.hakPemilik,
        BagianKantin: p.bagianKantin,
        NilaiTidakTerjual: p.nilaiTidakTerjual,
      })),
    );
    XLSX.utils.book_append_sheet(wb, splitSheet, 'Bagi Hasil Titipan');

    const arusSheet = XLSX.utils.json_to_sheet([
      { Keterangan: 'Penambahan Produk Kantin', Nilai: bagiHasil.arusUang.penambahanKantinSendiri },
      { Keterangan: 'Penambahan Bagian Kantin (Titipan)', Nilai: bagiHasil.arusUang.penambahanBagianTitipan },
      { Keterangan: 'Total Penambahan Bersih Kantin', Nilai: bagiHasil.arusUang.totalPenambahanBersihKantin },
      { Keterangan: 'Pengeluaran Setoran Titipan', Nilai: bagiHasil.arusUang.pengeluaranSetoranTitipan },
      { Keterangan: 'Pengeluaran Kas Operasional', Nilai: bagiHasil.arusUang.pengeluaranKasOperasional },
      { Keterangan: 'Pengambilan Uang', Nilai: bagiHasil.arusUang.pengeluaranPengambilan },
      { Keterangan: 'Total Pengeluaran Kas', Nilai: bagiHasil.arusUang.totalPengeluaranKas },
      { Keterangan: 'Kewajiban Titipan Belum Dibayar', Nilai: bagiHasil.arusUang.kewajibanTitipanBelumDibayar },
      { Keterangan: 'Selisih Bersih Operasional', Nilai: bagiHasil.arusUang.saldoBersihOperasional },
    ]);
    XLSX.utils.book_append_sheet(wb, arusSheet, 'Arus Uang');
  }

  XLSX.writeFile(wb, `laporan-kantin-${data.periode}.xlsx`);
}
