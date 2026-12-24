/* Where is Tengo today? One function, used by the build (for the no-JS page) and by the
   visitor's browser (for the truth). `today` is a local YYYY-MM-DD string.

   Rules: the trip that covers today wins, and if two overlap (he lands on the day another
   ends) the later one wins. No trip today means he is at base. Past trips are dropped. */
function whereabouts(data, today) {
  var last = function (y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
  // "2026-12" means the whole month; "tbc" and friends mean unknown
  var edge = function (v, end) {
    var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(v == null ? '' : v));
    if (!m) return null;
    return m[1] + '-' + m[2] + '-' + (m[3] || (end ? String(last(+m[1], +m[2])) : '01'));
  };
  var known = function (t) { return t && t.city && !/^tbc$/i.test(t.city); };
  var trips = [];
  if (known(data.now)) trips.push({ city: data.now.city, country: data.now.country, from: edge(data.updated), to: edge(data.now.until, true) });
  (data.next || []).forEach(function (t) {
    if (known(t) && edge(t.from)) trips.push({ city: t.city, country: t.country, from: edge(t.from), to: edge(t.to, true) });
  });
  trips.sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : 0; });
  // A trip never outlasts the start of the next one. An open-ended trip is only believed for 14 days.
  trips.forEach(function (t, i) {
    var n = trips[i + 1];
    if (n && (!t.to || t.to > n.from)) t.to = n.from;
    if (!t.to) { var d = new Date(t.from + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 14); t.to = d.toISOString().slice(0, 10); t.open = true; }
  });
  var now = null;
  trips.forEach(function (t) { if (t.from <= today && today <= t.to) now = t; });
  var next = trips.filter(function (t) { return t.from > today; }).slice(0, 3);
  var away = !!now && now.city !== data.base;
  return {
    city: now ? now.city : data.base,
    country: now ? now.country : null,
    until: now && !now.open ? now.to : null,
    away: away,
    next: next,
    // nothing booked after this trip: he goes home when it ends
    home: away && !next.length && !now.open ? { city: data.base, from: now.to } : null
  };
}
