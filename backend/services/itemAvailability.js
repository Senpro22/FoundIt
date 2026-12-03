const Claim = require('../models/claim');
function buildAvailability(claims) {
  const map = new Map();
  for (const c of claims) {
    if (c.status !== 'diterima') continue;
    const status = c.diserahkan_at ? 'selesai' : 'menunggu_pengambilan';
    if (map.get(c.found_report_id) !== 'selesai') map.set(c.found_report_id, status);
  }
  return map;
}
async function availabilityMap() {
  return buildAvailability(await Claim.findAll({where: {status: 'diterima'}, attributes: ['found_report_id','status','diserahkan_at']}));
}
function withAvailability(report, map) {
  const data = report.toJSON();
  return {...data, ketersediaan: map.get(data.id) || 'tersedia'};
}
module.exports = {buildAvailability, availabilityMap, withAvailability};
