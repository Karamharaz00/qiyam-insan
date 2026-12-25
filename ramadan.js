import {today} from './family-age.js';

// Egypt's astronomical forecast for 1448 AH. Adjust here after the moon sighting.
const firstFast = '2027-02-08';
const eid = '2027-03-09';

export function ramadanBanner(date = today()){
  if(date >= eid) return '';
  // ISO dates represent Cairo calendar days. Elapsed hours until midnight don't count.
  const days = (Date.parse(firstFast) - Date.parse(date)) / 86400000;
  let copy = '<strong>رمضان كريم</strong> تقبّل الله منّا ومنكم';
  if(days > 0){
    const count = days === 1 ? 'يوم واحد' : days === 2 ? 'يومين' :
      '<bdi>' + days.toLocaleString('ar-EG-u-nu-arab') + '</bdi> ' + (days <= 10 ? 'أيام' : 'يوم');
    copy = 'باقي على رمضان <strong>' + count + ' <small>تقريبًا</small></strong>';
  }
  return `<section class="ramadan-banner" data-day="${date}" aria-label="رمضان">
    <p>${copy}</p>
    <img class="dashboard-art" src="./dashboard-ramadan.webp?v=69" alt="" width="540" height="360">
  </section>`;
}
