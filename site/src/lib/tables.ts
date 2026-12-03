/** "Show the data" tables for each chart: the same rows the chart draws, with their sources. */
import { money, dollars, TEAM_CITY, TEAM_NAME } from './chart';
import type { Table } from './data';
import { sitePath } from './paths';

const STATUS: Record<string, string> = { counted: 'Counted', pending: 'Pending', committed: 'Committed, not open' };
const CATEGORY: Record<string, string> = {
  new: 'New arena',
  existing: 'Existing arena',
  new_unopened: 'New arena, not open',
  district: 'District around an arena',
};
const pct = (v: number | null | undefined, d = 0) => (v == null ? '' : `${v.toFixed(d)}%`);
const m = (v: number | null | undefined) => (v == null ? '' : money(v));

export function billTable(rows: any[]): Table {
  const total = rows.reduce((a, r) => a + r.public_2026_m, 0);
  return {
    columns: [
      { key: 'name', label: 'Public money for' },
      { key: 'public', label: 'Public money (2026 $)', num: true },
      { key: 'share', label: 'Share of the total', num: true },
    ],
    rows: [
      ...rows.map((r) => ({ name: r.name, public: m(r.public_2026_m), share: pct((100 * r.public_2026_m) / total) })),
      { name: 'All of it', public: m(total), share: '100%' },
    ],
  };
}

const SCOPE: Record<string, string> = {
  team: '',
  team_with_assets: 'with the arena or other assets',
  valuation: 'valuation of a controlling stake',
  not_comparable: 'not comparable',
};

export function valuesTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'team', label: 'Team' },
      { key: 'owner', label: 'Controlling owner' },
      { key: 'paid', label: 'Price paid' },
      { key: 'paid26', label: 'In 2026 $', num: true },
      { key: 'value', label: 'Value, 2026', num: true },
      { key: 'public', label: 'Public money in the arena (2026 $)', num: true },
    ],
    rows: rows.map((r) => ({
      team: TEAM_NAME[r.team] ?? r.team,
      owner: r.owner,
      paid: r.price_m == null ? `Not comparable: ${r.price_note}` : `${money(r.price_m)} in ${r.price_year}${SCOPE[r.price_scope] ? ` (${SCOPE[r.price_scope]})` : ''}`,
      paid26: r.price_2026_m == null || r.price_m == null ? '' : m(r.price_2026_m),
      value: money(r.forbes_2026_b * 1000, 2),
      public: m(r.public_2026_m) + (r.tax_breaks_2026_m ? ` + ${m(r.tax_breaks_2026_m)} tax breaks` : ''),
    })),
  };
}

const OWNER_CLASS: Record<string, string> = { private_equity: 'Private equity or hedge funds', other_finance: 'Other finance', other: 'Other' };

export function ownersTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'team', label: 'Team' },
      { key: 'owner', label: 'Controlling owners' },
      { key: 'wealth', label: 'Main source of wealth' },
      { key: 'cls', label: 'Counted as' },
      { key: 'funds', label: 'Funds with a stake' },
    ],
    rows: rows.map((r) => ({
      team: TEAM_NAME[r.team] ?? r.team,
      owner: r.owner,
      wealth: r.owner_wealth,
      cls: OWNER_CLASS[r.owner_class],
      funds: r.funds.map((f: string, i: number) => `${f}: ${r.stakes[i]}`).join('; '),
    })),
  };
}

export function trendTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'year', label: 'Year' },
      { key: 'avg', label: 'Average team value', num: true },
      { key: 'basis', label: 'Basis' },
    ],
    rows: rows.map((r) => ({ year: r.year, avg: money(r.forbes_avg_b * 1000, 2), basis: r.basis })),
  };
}

export function rebuildTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'year', label: 'Year' },
      { key: 'arena', label: 'City' },
      { key: 'what', label: 'What' },
      { key: 'category', label: 'Counted as' },
      { key: 'status', label: 'Status' },
      { key: 'public', label: 'Public money (2026 $)', num: true },
    ],
    rows: rows.map((r) => ({
      year: r.year,
      arena: { text: TEAM_CITY[r.team] ?? r.team, href: sitePath(`/arenas/#${r.team.toLowerCase()}`) },
      what: r.description,
      category: CATEGORY[r.category],
      status: r.status === 'committed' ? (r.binding ? 'Binding, not open' : 'Approved, not yet binding') : STATUS[r.status],
      public: m(r.public_2026_m),
    })),
  };
}

export function arenasTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'arena', label: 'Arena' },
      { key: 'opened', label: 'Opened', num: true },
      { key: 'public', label: 'Public (2026 $)', num: true },
      { key: 'breaks', label: 'Tax breaks', num: true },
      { key: 'private', label: 'Private', num: true },
      { key: 'share', label: 'Public share', num: true },
    ],
    rows: rows.map((r) => ({
      arena: { text: `${r.arena}, ${r.city}`, href: sitePath(`/arenas/#${r.team.toLowerCase()}`) },
      opened: r.opened,
      public: m(r.public_2026_m),
      breaks: r.tax_breaks_2026_m ? m(r.tax_breaks_2026_m) : '',
      private: m(r.private_2026_m),
      share: pct(r.public_share_pct),
    })),
  };
}

export function mapTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'arena', label: 'Arena' },
      { key: 'public', label: 'Public money (2026 $)', num: true },
      { key: 'share', label: 'Public share', num: true },
      { key: 'where', label: 'Location', num: true },
      { key: 'sources', label: 'Location source' },
    ],
    rows: rows.map((r) => ({
      arena: { text: `${r.arena}, ${r.city}`, href: sitePath(`/arenas/#${r.team.toLowerCase()}`) },
      public: m(r.public_2026_m),
      share: pct(r.public_share_pct),
      where: `${r.lat.toFixed(3)}, ${r.lon.toFixed(3)}`,
      sources: { sources: r.sources },
    })),
  };
}

export function takeoversTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'city', label: 'City' },
      { key: 'what', label: 'What' },
      { key: 'year', label: 'Year', num: true },
      { key: 'status', label: 'Status' },
      { key: 'public', label: 'Public (2026 $)', num: true },
      { key: 'private', label: 'Private', num: true },
    ],
    rows: rows.map((r) => ({
      city: { text: TEAM_CITY[r.team], href: sitePath(`/arenas/#${r.team.toLowerCase()}`) },
      what: r.description,
      year: r.year,
      status: r.core ? (r.status === 'binding' ? 'Binding' : 'Completed') : 'Pending',
      public: m(r.public_2026_m),
      private: r.kind === 'purchase' ? '' : m(r.private_2026_m),
    })),
  };
}

export function whoPaysTable(rows: any[]): Table {
  const PAYER: Record<string, string> = { visitors: 'Mostly visitors', shared: 'Visitors and residents', residents: 'Mostly residents', other: 'Land, or not split by stream' };
  return {
    columns: [
      { key: 'name', label: 'Funding stream' },
      { key: 'payer', label: 'Who mostly pays' },
      { key: 'public', label: 'Public money (2026 $)', num: true },
      { key: 'share', label: 'Share', num: true },
    ],
    rows: rows.map((r) => ({ name: r.name, payer: PAYER[r.payer], public: m(r.public_2026_m), share: pct(r.share_pct, 1) })),
  };
}

export function payerShiftTable(rows: any[]): Table {
  const PAYER: Record<string, string> = { visitors: 'Mostly visitors', shared: 'Visitors and residents', residents: 'Mostly residents', other: 'Land, or not split by stream' };
  const PERIOD: Record<string, string> = { before: 'Before 2014', since: 'Since 2014' };
  return {
    columns: [
      { key: 'period', label: 'Dated' },
      { key: 'payer', label: 'Who mostly pays' },
      { key: 'public', label: 'Public money (2026 $)', num: true },
      { key: 'share', label: 'Share of the period', num: true },
    ],
    rows: rows.map((r) => ({ period: PERIOD[r.period], payer: PAYER[r.payer], public: m(r.public_2026_m), share: pct(r.share_pct, 1) })),
  };
}

export function valueGroupsTable(rows: any[]): Table {
  const ranked = [...rows].sort((a, b) => b.forbes_2026_b - a.forbes_2026_b || a.team.localeCompare(b.team));
  const n = Math.round(ranked.length / 3);
  const GROUP = [`The ${n} most valuable`, `The next ${n}`, `The ${n} least valuable`];
  return {
    columns: [
      { key: 'team', label: 'Team' },
      { key: 'value', label: 'Value, October 2026', num: true },
      { key: 'group', label: 'Group' },
      { key: 'public', label: 'Public money in the arena (2026 $)', num: true },
    ],
    rows: ranked.map((r, i) => ({
      team: TEAM_NAME[r.team] ?? r.team,
      value: money(r.forbes_2026_b * 1000, 2),
      group: GROUP[Math.min(Math.floor(i / n), 2)],
      public: m(r.public_2026_m) + (r.tax_breaks_2026_m ? ` (+ ${m(r.tax_breaks_2026_m)} tax breaks, not shown)` : ''),
    })),
  };
}

export function householdsTable(rows: any[]): Table {
  const out: Table['rows'] = [];
  for (const r of rows)
    for (const p of r.parts)
      out.push({
        deal: { text: r.deal, href: sitePath(`/arenas/#${r.team.toLowerCase()}`) },
        where: p.jurisdiction,
        households: p.households.toLocaleString('en-US'),
        share: pct(100 * p.share),
        per: dollars(p.per_household_2026),
        total: r.parts.length > 1 ? dollars(r.per_household_2026) : '',
      });
  return {
    columns: [
      { key: 'deal', label: 'Deal' },
      { key: 'where', label: 'Paying jurisdiction' },
      { key: 'households', label: 'Households (2024)', num: true },
      { key: 'share', label: 'Share of the money', num: true },
      { key: 'per', label: 'Per household', num: true },
      { key: 'total', label: 'Total for the most local', num: true },
    ],
    rows: out,
  };
}

export function ucTable(rows: any[]): Table {
  const LABEL: Record<string, string> = { b: 'Primary document', c: 'Press or secondary (tax rate)' };
  return {
    columns: [
      { key: 'year', label: 'Tax year', num: true },
      { key: 'paid', label: 'Bill paid', num: true },
      { key: 'without', label: 'Estimated without the formula', num: true },
      { key: 'low', label: 'Low estimate', num: true },
      { key: 'label', label: 'Source of the bill' },
    ],
    rows: rows.map((r) => ({
      year: r.tax_year,
      paid: `$${r.paid_m.toFixed(2)}M`,
      without: r.without_formula_m ? `$${r.without_formula_m.toFixed(2)}M` : '',
      low: r.without_formula_low_m ? `$${r.without_formula_low_m.toFixed(2)}M` : '',
      label: r.period === 'formula' && r.tax_year < 2006 ? 'Computed from value, equalizer and rate' : LABEL[r.label] ?? r.label,
    })),
  };
}

export function ongoingTable(rows: any[]): Table {
  const groups = new Map<string, any[]>();
  for (const r of rows) {
    const k = `${r.team}|${r.description}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  }
  return {
    columns: [
      { key: 'city', label: 'City' },
      { key: 'what', label: 'Payment' },
      { key: 'years', label: 'Years' },
      { key: 'n', label: 'Years paid', num: true },
      { key: 'nominal', label: 'Paid (then-year $)', num: true },
      { key: 'real', label: '2026 $', num: true },
    ],
    rows: [...groups.values()].map((g) => {
      const ys = g.map((r) => r.year);
      return {
        city: { text: TEAM_CITY[g[0].team], href: sitePath(`/arenas/#${g[0].team.toLowerCase()}`) },
        what: g[0].description,
        years: `${Math.min(...ys)}-${Math.max(...ys)}`,
        n: g.length,
        nominal: money(g.reduce((a, r) => a + r.public_nominal_m, 0)),
        real: money(g.reduce((a, r) => a + r.public_2026_m, 0)),
      };
    }),
  };
}

const CLASS: Record<string, string> = {
  explicit: 'Explicit',
  implied: 'Implied',
  official_cited: 'Cited by an official',
  lure_only: 'Another city luring a team',
  unclear: 'Unclear',
  none: 'None found',
};
export function threatsTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'team', label: 'Team' },
      { key: 'cls', label: 'Threat' },
      { key: 'threat', label: 'Threat date' },
      { key: 'approved', label: 'Money approved' },
      { key: 'lag', label: 'Months', num: true },
      { key: 'money', label: 'Public money (nominal)', num: true },
    ],
    rows: rows.map((r) => ({
      id: { text: r.id, href: sitePath(`/threats/#${r.id.toLowerCase()}`) },
      team: r.team,
      cls: CLASS[r.threat_class] ?? r.threat_class,
      threat: r.threat_date ?? '',
      approved: r.approval_date ?? '',
      lag: r.lag_months != null ? r.lag_months.toFixed(1) : '',
      money: r.money_usd_m != null ? money(r.money_usd_m) : '',
    })),
  };
}

export function leasesTable(rows: any[], full = false): Table {
  return {
    columns: [
      { key: 'arena', label: 'Arena' },
      { key: 'end', label: 'Ends', num: true },
      { key: 'terms', label: 'Term' },
      { key: 'outs', label: 'Exit terms and penalties' },
      { key: 'label', label: 'Label' },
      ...(full ? [{ key: 'sources', label: 'Sources' }] : []),
    ],
    rows: rows.map((r) => ({
      __id: full ? r.team.toLowerCase() : undefined,
      arena: { text: `${r.arena}, ${TEAM_CITY[r.team]}`, href: sitePath(`/arenas/#${r.team.toLowerCase()}`) },
      end: r.term_end_year ?? '',
      terms: r.term_and_nonrelocation ?? '',
      outs: r.outs_penalties_notes ?? '',
      label: r.label ? { label: r.label } : '',
      sources: { sources: r.sources },
    })),
  };
}

export function slcTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'month', label: 'Month' },
      { key: 'usd', label: 'Distribution', num: true },
    ],
    rows: rows.map((r) => ({ month: r.month, usd: dollars(r.usd) })),
  };
}

export function wcdTable(rows: any[]): Table {
  const d = (v: string | null) => (v ? dollars(Number(v)) : '');
  return {
    columns: [
      { key: 'year', label: 'Year' },
      { key: 'basic', label: 'Basic room tax', num: true },
      { key: 'add', label: 'Additional room tax', num: true },
      { key: 'fb', label: 'Food and drink', num: true },
      { key: 'car', label: 'Car rental', num: true },
      { key: 'total', label: 'Total', num: true },
    ],
    rows: rows.map((r) => ({ year: r.year, basic: d(r.basic_room), add: d(r.additional_room), fb: d(r.food_beverage), car: d(r.car_rental), total: d(r.total) })),
  };
}

export function incidenceTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'where', label: 'Arena' },
      { key: 'kind', label: 'Kind of tax' },
      { key: 'money', label: "Residents' money (2026 $)", num: true },
      { key: 'state', label: 'State' },
      { key: 'poor', label: 'Share of income it takes: poorest fifth', num: true },
      { key: 'top', label: 'Richest one percent', num: true },
      { key: 'ratio', label: 'Poorest fifth as a multiple of richest', num: true },
    ],
    rows: rows.map((r) => ({
      where: { text: r.city, href: sitePath(`/arenas/#${r.team.toLowerCase()}`) },
      kind: r.kind,
      money: m(r.public_2026_m),
      state: r.state,
      poor: pct(100 * r.poorest_share, 1),
      top: pct(100 * r.top1_share, 1),
      ratio: `${r.ratio.toFixed(1)}×`,
    })),
  };
}

export function propbTable(rows: any[]): Table {
  const usd = (v: number) => dollars(v);
  const range = (r: any) => (r.fifth === 5 ? `${usd(r.income_min)} and up` : r.fifth === 1 ? `Up to ${usd(r.income_max)}` : `${usd(r.income_min)} to ${usd(r.income_max)}`);
  return {
    columns: [
      { key: 'range', label: 'Median household income of the precincts' },
      { key: 'precincts', label: 'Precincts', num: true },
      { key: 'households', label: 'Households (estimated)', num: true },
      { key: 'yes', label: 'Yes', num: true },
      { key: 'no', label: 'No', num: true },
      { key: 'share', label: 'Share yes', num: true },
      { key: 'votes', label: 'Share of all votes', num: true },
      { key: 'turnout', label: 'Votes per registered voter', num: true },
    ],
    rows: [...rows]
      .sort((a, b) => b.fifth - a.fifth)
      .map((r) => ({
        range: range(r),
        precincts: String(r.precincts),
        households: r.households.toLocaleString('en-US'),
        yes: r.yes_votes.toLocaleString('en-US'),
        no: r.no_votes.toLocaleString('en-US'),
        share: pct(100 * r.yes_share, 1),
        votes: pct(100 * r.vote_share, 1),
        turnout: pct(100 * r.turnout, 1),
      })),
  };
}

/** The arenas with public money after opening: by kind, against the public money that built them. */
export function afterRankTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'city', label: 'City' },
      { key: 'reno', label: 'Renovations', num: true },
      { key: 'buy', label: 'Buying it', num: true },
      { key: 'pay', label: 'Yearly payments', num: true },
      { key: 'brk', label: 'Tax breaks', num: true },
      { key: 'after', label: 'After opening', num: true },
      { key: 'build', label: 'To build', num: true },
    ],
    rows: rows.map((r) => ({
      city: { text: TEAM_CITY[r.team], href: sitePath(`/arenas/#${r.team.toLowerCase()}`) },
      reno: r.renovation ? money(r.renovation) : '',
      buy: r.purchase ? money(r.purchase) : '',
      pay: r.ongoing ? money(r.ongoing) : '',
      brk: r.tax_breaks ? money(r.tax_breaks) : '',
      after: money(r.after_2026_m),
      build: r.build_2026_m ? money(r.build_2026_m) : '$0',
    })),
  };
}

/** The money after opening by what it paid for, when it comes due and who approved it. */
export function afterKindsTable(rows: any[]): Table {
  const bar: Record<string, string> = { what: 'What it paid for', due: 'When it comes due', who: 'Who approved it' };
  const name: Record<string, string> = {
    renovation: 'Renovations', purchase: 'Buying arenas', ongoing: 'Yearly payments', break: 'Property-tax breaks',
    owed: 'Owed under deals and laws already in place', deal: 'New renovation and purchase deals',
    officials: 'Councils, legislatures and appointed boards', voters: 'Voters',
  };
  return {
    columns: [
      { key: 'bar', label: 'Measure' },
      { key: 'part', label: 'Part' },
      { key: 'arenas', label: 'Arenas', num: true },
      { key: 'value', label: '2026 $', num: true },
    ],
    rows: rows.map((r) => ({ bar: bar[r.bar], part: name[r.key] ?? r.key, arenas: r.arenas, value: money(r.value_2026_m) })),
  };
}

/** Yearly payments and property-tax breaks, one row per year. */
export function recurringTable(rows: any[]): Table {
  const years = [...new Set(rows.map((r) => r.year))].sort((a, b) => a - b);
  const sum = (ys: any[]) => ys.reduce((a, r) => a + r.public_2026_m, 0);
  return {
    columns: [
      { key: 'year', label: 'Year' },
      { key: 'breaks', label: 'Property-tax breaks', num: true },
      { key: 'pay', label: 'Yearly payments', num: true },
      { key: 'total', label: 'Total, 2026 $', num: true },
    ],
    rows: years.map((y) => {
      const ys = rows.filter((r) => r.year === y);
      return { year: String(y), breaks: money(sum(ys.filter((r) => r.kind === 'break'))), pay: money(sum(ys.filter((r) => r.kind === 'ongoing'))), total: money(sum(ys)) };
    }),
  };
}

/** Public payments under deals and laws in force, with the years they run. */
export function lasVegasTable(rows: any[]): Table {
  const range = (lo: number, hi: number | null) => (hi == null ? money(lo) : `${money(lo, 0)} to ${money(hi, 0)}`);
  const pub = (v: number | null, basis: string) => (v == null ? 'None asked for' : basis === 'cap' ? `Up to ${money(v)}` : money(v));
  return {
    columns: [
      { key: 'venue', label: 'Venue' },
      { key: 'status', label: 'Status' },
      { key: 'cost', label: 'Cost', num: true },
      { key: 'cost26', label: 'Cost (2026 $)', num: true },
      { key: 'pub', label: 'Public money', num: true },
      { key: 'pub26', label: 'Public money (2026 $)', num: true },
      { key: 'how', label: 'How it was paid' },
      { key: 'label', label: 'Label' },
      { key: 'sources', label: 'Sources' },
    ],
    rows: rows.map((r) => ({
      venue: `${r.venue} (${r.league}, ${r.team})`,
      status: r.status,
      cost: range(r.cost_m, r.cost_max_m),
      cost26: range(r.cost_2026_m, r.cost_max_2026_m),
      pub: pub(r.public_m, r.public_basis),
      pub26: pub(r.public_2026_m, r.public_basis),
      how: r.how,
      label: { label: r.label },
      sources: { sources: r.sources },
    })),
  };
}

export function beyondTable(rows: any[]): Table {
  const amt = (v: number | null) => (v == null ? 'Not priced' : money(v));
  return {
    columns: [
      { key: 'kind', label: 'Kind' },
      { key: 'facility', label: 'Building' },
      { key: 'opened', label: 'Opened' },
      { key: 'payer', label: 'Paid by' },
      { key: 'pub', label: 'Public money', num: true },
      { key: 'pub26', label: 'Public money (2026 $)', num: true },
      { key: 'how', label: 'How' },
      { key: 'label', label: 'Label' },
      { key: 'sources', label: 'Sources' },
    ],
    rows: rows.map((r) => ({
      kind: r.kind === 'practice' ? 'NBA practice facility' : 'G League arena',
      facility: `${r.facility}, ${r.place} (${r.team})`,
      opened: r.status === 'planned' ? 'Planned' : r.opened,
      payer: r.payer,
      pub: amt(r.public_m),
      pub26: amt(r.public_2026_m),
      how: r.how,
      label: { label: r.label },
      sources: { sources: r.sources },
    })),
  };
}

export function commitmentsTable(rows: any[]): Table {
  return {
    columns: [
      { key: 'city', label: 'City' },
      { key: 'what', label: 'Payment' },
      { key: 'years', label: 'Years' },
      { key: 'amount', label: 'Amount' },
      { key: 'decided', label: 'Decided by' },
    ],
    rows: rows.map((r) => ({
      city: { text: r.team === 'NYK' ? 'New York' : TEAM_CITY[r.team], href: sitePath(`/arenas/#${r.team.toLowerCase()}`) },
      what: r.what,
      years: `${r.start}-${r.end ?? 'no end date'}`,
      amount: r.amount,
      decided: r.decided,
    })),
  };
}
