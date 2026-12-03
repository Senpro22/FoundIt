const test = require('node:test');
const assert = require('node:assert/strict');
const {buildAvailability} = require('../services/itemAvailability');
test('pending/rejected claims do not reserve an item', () => {
  assert.equal(buildAvailability([{found_report_id: 1,status:'menunggu'},{found_report_id:2,status:'ditolak'}]).size,0);
});
test('accepted claims reserve items; handover completes them', () => {
  const map = buildAvailability([{found_report_id:1,status:'diterima',diserahkan_at:null},{found_report_id:2,status:'diterima',diserahkan_at:new Date()}]);
  assert.equal(map.get(1),'menunggu_pengambilan');
  assert.equal(map.get(2),'selesai');
});
