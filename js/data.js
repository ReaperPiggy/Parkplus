/* Demo data for the Park+ redesign web app.
   Every time here is a gate event read by the FASTag reader.
   DEMO_NOW fixes "now" so the app always matches the hi-fi screens (Sat 26 Sep, 10:12 pm).
   Set DEMO_NOW = new Date() to run against the real clock. */

const DEMO_NOW = new Date(2026, 8, 26, 22, 12);

const VEHICLE = {
  plate: 'HR26CW9726',
  model: 'Skoda Octavia',
  fastag: 'FASTag active',
};

const SOCIETY = { name: 'Orchid Island' };

/* [exit, entry] as 'YYYY-MM-DD HH:MM'; entry null = still outside */
const TRIP_ROWS = [
  ['2026-09-26 15:17', '2026-09-26 21:57', 'Main gate', 'Main gate'],
  ['2026-09-24 20:12', '2026-09-25 01:47', 'Main gate', 'Gate 2'],
  ['2026-09-24 16:49', '2026-09-24 17:23', 'Main gate', 'Main gate'],
  ['2026-09-24 14:04', '2026-09-24 16:49', 'Gate 2', 'Main gate'],
  ['2026-09-22 09:05', '2026-09-22 18:40', 'Main gate', 'Main gate'],
  ['2026-09-21 19:30', '2026-09-21 22:10', 'Main gate', 'Main gate'],
  ['2026-09-18 08:55', '2026-09-18 19:02', 'Main gate', 'Gate 2'],
  ['2026-09-15 10:20', '2026-09-15 12:05', 'Gate 2', 'Gate 2'],
  ['2026-09-12 17:45', '2026-09-12 23:30', 'Main gate', 'Main gate'],
  ['2026-09-08 07:40', '2026-09-08 09:15', 'Main gate', 'Main gate'],
  ['2026-09-03 18:10', '2026-09-03 21:20', 'Main gate', 'Main gate'],
  ['2026-08-30 11:00', '2026-08-30 16:35', 'Gate 2', 'Main gate'],
  ['2026-08-21 09:30', '2026-08-21 13:10', 'Main gate', 'Main gate'],
];

const parseLocal = (s) => {
  const [d, t] = s.split(' ');
  const [y, m, day] = d.split('-').map(Number);
  const [h, min] = t.split(':').map(Number);
  return new Date(y, m - 1, day, h, min);
};

const TRIPS = TRIP_ROWS.map(([exit, entry, exitGate, entryGate], i) => ({
  id: 't' + (i + 1),
  exit: parseLocal(exit),
  entry: entry ? parseLocal(entry) : null,
  exitGate,
  entryGate,
}));
