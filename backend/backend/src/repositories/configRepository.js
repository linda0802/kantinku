'use strict';

const { query } = require('../config/db');

async function getConfig(conn = null) {
  const rows = await query('SELECT * FROM kantin_config WHERE id = 1 LIMIT 1', [], conn);
  return rows[0] || null;
}

async function updateConfig(data, updatedBy, conn = null) {
  const fields = [];
  const params = [];

  const columnMap = {
    namaSekolah: 'nama_sekolah',
    namaUnit: 'nama_unit',
    alamat: 'alamat',
    namaKantin: 'nama_kantin',
    namaPj: 'nama_pj',
    nipPj: 'nip_pj',
    qrisMerchant: 'qris_merchant',
    qrisInfo: 'qris_info',
    persenTitipanDefault: 'persen_titipan_default',
    batasStokMenipis: 'batas_stok_menipis',
    footerStruk: 'footer_struk',
  };

  for (const [key, column] of Object.entries(columnMap)) {
    if (data[key] !== undefined) {
      fields.push(`${column} = ?`);
      params.push(data[key]);
    }
  }

  if (fields.length === 0) {
    return getConfig(conn);
  }

  fields.push('updated_by = ?');
  params.push(updatedBy || null);
  params.push(1);

  await query(`UPDATE kantin_config SET ${fields.join(', ')} WHERE id = ?`, params, conn);
  return getConfig(conn);
}

module.exports = {
  getConfig,
  updateConfig,
};
