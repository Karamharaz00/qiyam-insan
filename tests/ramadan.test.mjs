import test from 'node:test';
import assert from 'node:assert/strict';
import {ramadanBanner} from '../ramadan.js';

const copy=date=>ramadanBanner(date).replace(/<[^>]+>/g,'').trim();

test('counts Cairo calendar days across the new year and midnight',t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-25T21:59:59Z')});
  assert.equal(copy(),'باقي على رمضان ٤٥ يوم تقريبًا');
  t.mock.timers.tick(1000);
  assert.equal(copy(),'باقي على رمضان ٤٤ يوم تقريبًا');
  assert.match(copy('2027-01-01'),/٣٨ يوم/);
});

test('the last few days use the right Arabic unit, then switch to a greeting',()=>{
  assert.match(copy('2027-01-28'),/١١ يوم/);
  assert.match(copy('2027-01-29'),/١٠ أيام/);
  assert.match(copy('2027-02-05'),/٣ أيام/);
  assert.match(copy('2027-02-06'),/يومين/);
  assert.match(copy('2027-02-07'),/يوم واحد/);
  assert.match(copy('2027-02-08'),/^رمضان كريم/);
  assert.match(copy('2027-03-08'),/^رمضان كريم/);
  assert.equal(ramadanBanner('2027-03-09'),'');
});
