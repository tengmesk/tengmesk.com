/* The tracker panel's contents as HTML. Shared by the build and the browser. */
function trackerView(w, base) {
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var day = function (d) { return +d.slice(8) + ' ' + MONTHS[+d.slice(5, 7) - 1]; };
  var span = function (t) {
    if (t.open || !t.to) return 'from ' + day(t.from);
    return t.from.slice(0, 7) === t.to.slice(0, 7) ? +t.from.slice(8) + ' to ' + day(t.to) : day(t.from) + ' to ' + day(t.to);
  };
  var row = function (city, when) { return '<li><span class="tracker-city">' + esc(city) + '</span> <span class="tracker-when">' + when + '</span></li>'; };
  var list = w.next.map(function (t) { return row(t.city, span(t)); }).join('');
  if (w.home) list = row(w.home.city, 'back at base from ' + day(w.home.from));
  return '<p class="tracker-now">Now in <b>' + esc(w.city) + '</b>' + (w.away && w.until ? ' until ' + day(w.until) : '') + '.<span data-clock></span></p>' +
    '<p class="tracker-label">Coming up</p>' +
    (list ? '<ul>' + list + '</ul>' : '<p class="tracker-none">No trips booked. Catch him in ' + esc(base) + '.</p>') +
    '<p class="tracker-base">Based in ' + esc(base) + ', often in Tbilisi.</p>';
}
