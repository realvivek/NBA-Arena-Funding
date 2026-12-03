-- DuckDB views over the committed data files. Every number on the site is a query against these
-- views (pipeline/stats.yaml, pipeline/datasets.yaml). {root} is replaced with the repository path.
-- build.py adds tables that are not CSVs: cpi, comparison, threat_deals, coords and the *_sources
-- tables that map each row's citations to ids in pipeline/sources.yaml.

-- One row per public-money item: construction, purchase, renovation, yearly payment or new project.
create or replace view items as
select team, item_id, kind, "desc" as description, year, status, in_core = 'Y' as core,
       spending_nominal_m, public_nominal_m, cpi_factor, spending_2026_m, public_2026_m,
       cost_label, public_label, note
from read_csv('{root}/data/ledger/ledger_items.csv', header = true);

-- Public money in each item split by funding stream.
create or replace view buckets as
select item_id, team, bucket, public_nominal_m, public_2026_m
from read_csv('{root}/data/ledger/ledger_buckets.csv', header = true);

-- Funding streams, and who mostly pays each one (README, "Who pays").
create or replace view bucket_groups as
select * from (values
    ('tourist',  'Hotel and car-rental taxes', 'visitors',  1),
    ('meals',    'Restaurant-meal and ticket taxes, alone or pooled with hotel taxes', 'shared', 2),
    ('general',  'General taxes, general-obligation bonds, appropriations, state grants and sales of public assets', 'residents', 3),
    ('sales',    'Dedicated general sales tax', 'residents', 4),
    ('tif',      'Tax increment and other tax capture', 'residents', 5),
    ('leaserev', 'Lease-revenue bonds backed by the general fund or parking', 'residents', 6),
    ('sin',      'Alcohol and tobacco taxes', 'residents', 7),
    ('mixed',    'Public money not split among its funding streams', 'other', 8),
    ('land',     'Land contributed or sold below value', 'other', 9),
    ('infra',    'Infrastructure and site work, funding stream not stated', 'other', 10)
) t(bucket, name, payer, ord);

-- Capital items (everything counted except yearly payments).
create or replace view capital as
select * from items where core and kind <> 'ongoing';

-- The arena ledger: one row per current arena, plus project rows.
create or replace view ledger as
select * from read_csv('{root}/data/ledger/arena_ledger.csv', header = true);

create or replace view arenas as
select * from ledger where row_type = 'current_arena';

create or replace view households as
select * from read_csv('{root}/data/ledger/households.csv', header = true);

create or replace view threats as
select * from read_csv('{root}/data/threats/threat_ledger.csv', header = true);

create or replace view left_behind as
select * from read_csv('{root}/data/threats/left_behind.csv', header = true);

create or replace view leases as
select team, arena, owner, try_cast(term_end_year as integer) as term_end_year, term_and_nonrelocation,
       outs_penalties_notes, summary, label
from read_csv('{root}/data/authorities/lease_clock.csv', header = true, all_varchar = true);

-- Teams: what each controlling owner paid, what the team is worth now, deals since, and what each public arena deal
-- returns to the public. Prices in millions of nominal dollars; values in billions.
create or replace view team_values as
select team, owner, owner_wealth, owner_field, owner_class, control_year, price_year, try_cast(price_m as double) as price_m, price_scope, price_note, price_label,
       try_cast(seller_price_m as double) as seller_price_m, try_cast(seller_year as integer) as seller_year,
       forbes_2025_b, forbes_2026_b, sportico_2026_b, value_label,
       nullif(deal, '') as deal, try_cast(deal_value_b as double) as deal_value_b, nullif(deal_date, '') as deal_date,
       nullif(deal_label, '') as deal_label, note
from read_csv('{root}/data/teams/team_values.csv', header = true, delim = ',', quote = '"', escape = '"', all_varchar = true,
              types = {'control_year': 'INTEGER', 'price_year': 'INTEGER', 'forbes_2025_b': 'DOUBLE', 'forbes_2026_b': 'DOUBLE',
                       'sportico_2026_b': 'DOUBLE'});

create or replace view value_history as
select * from read_csv('{root}/data/teams/value_history.csv', header = true, delim = ',', quote = '"', escape = '"');

create or replace view investors as
select fund, fund_type, team, holder, stake, nullif(entered, '') as entered, try_cast(entry_value_b as double) as entry_value_b,
       status, label, note
from read_csv('{root}/data/teams/investors.csv', header = true, delim = ',', quote = '"', escape = '"', all_varchar = true);

create or replace view public_return as
select team, public_deal = 'Y' as public_deal, sale_share, equity_stake = 'Y' as equity_stake, summary, label, note
from read_csv('{root}/data/teams/public_return.csv', header = true, delim = ',', quote = '"', escape = '"', all_varchar = true);

-- United Center: the 1989 valuation formula years, and the bills after it ended.
create or replace view uc_formula as
select * from read_csv('{root}/data/property_tax/united_center_formula_savings.csv', header = true);

create or replace view uc_bills as
select * from read_csv('{root}/data/property_tax/united_center_tax_bills_2017_2024.csv', header = true);

-- Dedicated tax series.
create or replace view slc_monthly as
select month, slc_ccr_final_distribution_usd as usd
from read_csv('{root}/data/dedicated_taxes/slc_ccr_monthly.csv', header = true, all_varchar = true,
              columns = {'month': 'VARCHAR', 'slc_ccr_final_distribution_usd': 'DOUBLE', 'source': 'VARCHAR'});

create or replace view wcd_annual as
select * from read_csv('{root}/data/dedicated_taxes/wcd_expo_tax_annual.csv', header = true, all_varchar = true);

-- Other published estimates of public money for the same arenas (construction only), for the comparison in the method.
create or replace view outside_estimates as
select * from read_csv('{root}/data/inputs/outside_estimates.csv', header = true);

-- Arena locations for the map (Wikipedia article coordinates).
create or replace view coords as
select team, lat, lon from read_csv('{root}/data/inputs/arena_coordinates.csv', header = true);

-- Federal cost of tax-exempt arena bonds, per issue.
create or replace view fed_bond_cost as
select * from read_csv('{root}/data/tax_mechanisms/nba_arena_bond_federal_cost.csv', header = true);

-- A figure converted to 2026 dollars from a documented one is computed from it: add (a) to its label.
create or replace macro conv_label(lbl, fac) as
    case when fac = 1 or contains(lbl, 'a') then lbl else lbl || '/a' end;

-- Arena bond issues, with whether each raised new money (refundings are excluded from the federal cost).
create or replace view arena_bonds as
select * from read_csv('{root}/data/tax_mechanisms/nba_arena_bonds.csv', header = true, all_varchar = true);

-- Who mostly pays each funding stream, per item.
create or replace view item_payers as
select b.item_id, b.team, b.bucket, g.payer, b.public_2026_m
from buckets b join bucket_groups g using (bucket);

-- Who pays by income: ITEP's Who Pays? (7th edition) state and local taxes as a share of family income for seven
-- income groups in each state, and the ITEP line that matches each resident-paid funding stream of each arena.
create or replace view itep as
select state, line, line_name, grp, grp_order, share_of_income
from read_csv('{root}/data/who_pays/itep_who_pays_7.csv', header = true);

create or replace view itep_lines as
select team, bucket, state, line, note
from read_csv('{root}/data/who_pays/itep_tax_lines.csv', header = true);

-- For each arena's resident-paid capital money by funding stream: the share of income its tax line takes from the
-- poorest fifth of households and from the richest 1% in that state, and the ratio of the two.
create or replace view incidence as
with m as (
    select b.team, b.bucket, sum(b.public_2026_m) as public_2026_m
    from buckets b join capital c using (item_id) join bucket_groups g using (bucket)
    where g.payer = 'residents'
    group by b.team, b.bucket)
select m.team, m.bucket, l.state, l.line, any_value(i.line_name) as line_name, m.public_2026_m,
       max(i.share_of_income) filter (where i.grp_order = 1) as poorest_share,
       max(i.share_of_income) filter (where i.grp_order = 7) as top1_share,
       max(i.share_of_income) filter (where i.grp_order = 1) / max(i.share_of_income) filter (where i.grp_order = 7) as ratio
from m left join itep_lines l using (team, bucket) left join itep i on i.state = l.state and i.line = l.line
group by m.team, m.bucket, l.state, l.line, m.public_2026_m;

-- Bexar County's November 4, 2025 vote on Proposition B, precinct by precinct, with Census estimates.
create or replace view prop_b as
select * from read_csv('{root}/data/who_pays/bexar_2025_prop_b_precincts.csv', header = true, types = {'precinct': 'VARCHAR'});

-- Precincts with votes in five groups holding equal numbers of households, by estimated median income (1 = lowest).
create or replace view prop_b_fifths as
with p as (
    select *, sum(households_est) over (order by median_income_est, precinct rows between unbounded preceding and current row)
                - households_est / 2.0 as mid,
           sum(households_est) over () as total_hh
    from prop_b where yes_votes + no_votes > 0 and median_income_est is not null)
select *, least(5, 1 + floor(5 * mid / total_hh))::integer as fifth from p;

create or replace view bexar_sites as
select * from read_csv('{root}/data/who_pays/bexar_arena_sites.csv', header = true);

-- ZIP code areas (2020) in each paying government of households.csv, with the share of the area's land inside it.
create or replace view zip_geo as
select * from read_csv('{root}/data/who_pays/zip_jurisdictions.csv', header = true, types = {'zip': 'VARCHAR', 'geo_id': 'VARCHAR'});

-- The county outline drawn under the precinct map (simplified from the precincts), and the households in the United
-- States (ACS 2024 1-year) for the federal bond cost per household.
create or replace view bexar_outline as
select geometry.type as geom_type, geometry.coordinates as coords
from read_json_auto('{root}/data/who_pays/bexar_county_outline.json');

create or replace view us_households as
select data['01000US'].B11001.estimate.B11001001 as households, release.id as release
from read_json_auto('{root}/data/inputs/census/acs2024_B11001_more.json');

-- Property-tax breaks year by year, in 2026 dollars. Madison Square Garden: the Independent Budget Office's bars for
-- fiscal 1984-2023 (read from its chart and scaled to its stated total, in 2023 dollars; see
-- scripts/arena_ledger/msg_exemption_series.py), then the Department of Finance's values for fiscal 2024-2026, each at
-- its year. The United Center's 1989 formula: tax year T is billed in T+1 and counted there, as in the ledger.
create or replace view tax_break_years as
select 'NYK' as team, fiscal_year as year, 'Madison Square Garden property-tax exemption' as description,
       forgone_m * (select factor_2026 from cpi where cpi.year = case when m.dollars = '2023' then 2023 else m.fiscal_year end)
           as public_2026_m
from read_csv('{root}/data/property_tax/msg_exemption_by_year.csv', header = true) m
union all
select 'CHI', tax_year + 1, 'United Center property-tax valuation formula',
       saving_a / 1e6 * (select factor_2026 from cpi where cpi.year = u.tax_year + 1)
from read_csv('{root}/data/property_tax/united_center_formula_savings.csv', header = true) u;

-- Public money after the arenas opened: renovations, purchases, yearly payments and property-tax breaks, one row per
-- ledger item or tax-break year, with when it comes due and who approved it.
--   timing 'owed': yearly payments, property-tax breaks, and the repairs, reserves and technology money that an
--   operating agreement or lease already requires (named here: Indianapolis's 2014 and 2019 agreements, Phoenix's
--   renewal and replacement account, Cleveland's major capital repairs, New Orleans's capital reimbursements).
--   'deal': renovations and purchases approved as new deals.
--   approved 'voters': money from taxes voters approved (Oklahoma City, March 4, 2008 and Dec. 10, 2019; Bexar County,
--   May 10, 2008) or set by a deal voters approved (Miami-Dade's county payments, Nov. 5, 1996 referendum); everything
--   else was approved by councils, county boards, legislatures or appointed boards (threat ledger, vote column).
create or replace view after_items as
select team, item_id, kind, year, description, public_2026_m,
       case when kind = 'ongoing'
              or item_id in ('IND-renovation-1', 'IND-renovation-3', 'IND-renovation-4', 'PHX-renovation-2',
                             'CLE-renovation-2', 'CLE-renovation-3', 'NOP-renovation-5') then 'owed'
            else 'deal' end as timing,
       case when item_id in ('OKC-renovation-1', 'OKC-renovation-2', 'SAS-renovation-1')
              or (kind = 'ongoing' and team = 'MIA' and description like 'County payments to the arena manager%') then 'voters'
            else 'officials' end as approved
from items
where core and kind in ('renovation', 'purchase', 'ongoing') and public_2026_m > 0
union all
select team, team || '-break-' || year, 'break', year, description, public_2026_m, 'owed', 'officials'
from tax_break_years;

-- Each arena's public money after opening, by kind, against the public money that built it (Barclays Center's PILOT
-- bonds counted as building money, as in the bill).
create or replace view after_by_arena as
with a as (
    select team,
           sum(public_2026_m) filter (where kind = 'renovation') as renovation,
           sum(public_2026_m) filter (where kind = 'purchase') as purchase,
           sum(public_2026_m) filter (where kind = 'ongoing') as ongoing,
           sum(public_2026_m) filter (where kind = 'break') as tax_breaks,
           sum(public_2026_m) as after_2026_m,
           sum(public_2026_m) filter (where timing = 'owed') as owed_2026_m
    from after_items group by team),
b as (
    select a.team, (select coalesce(sum(public_2026_m), 0) from items i where i.team = a.team and i.core and i.kind = 'construction')
                   + coalesce(a.pilot_2026_m, 0) as build_2026_m
    from arenas a)
select a.team, coalesce(renovation, 0) as renovation, coalesce(purchase, 0) as purchase, coalesce(ongoing, 0) as ongoing,
       coalesce(tax_breaks, 0) as tax_breaks, after_2026_m, coalesce(owed_2026_m, 0) as owed_2026_m, b.build_2026_m,
       after_2026_m > b.build_2026_m as more_after
from a join b using (team);

-- Public payments under deals and laws in force: what each is, the years it runs, the amount as the agreement or
-- budget states it, who decided it, and the clause that sets it (hand-entered from the documents named in source).
create or replace view payment_terms as
select * from read_csv('{root}/data/authorities/payment_terms.csv', header = true, all_varchar = true);

-- Stadiums and arenas in Las Vegas: what each cost and what the public put in. Built venues convert at the opening
-- year; work under way and proposals stay at face value (their year is 2026, where the factor is 1).
create or replace view las_vegas_venues as
select v.id, v.venue, v.team, v.league, v.status, cast(v.year as integer) as year,
       cast(v.cost_m as double) as cost_m, try_cast(v.cost_max_m as double) as cost_max_m,
       try_cast(v.public_m as double) as public_m, v.public_basis, v.how, v.decided, v.label, v.source,
       c.factor_2026,
       cast(v.cost_m as double) * c.factor_2026 as cost_2026_m,
       try_cast(v.cost_max_m as double) * c.factor_2026 as cost_max_2026_m,
       try_cast(v.public_m as double) * c.factor_2026 as public_2026_m
from read_csv('{root}/data/authorities/las_vegas_venues.csv', header = true, delim = ',', quote = '"', escape = '"', all_varchar = true) v
join cpi c on c.year = cast(v.year as integer);

-- Public money for team practice facilities and G League arenas, outside the 30-arena totals. Money paid out over
-- time (tax credits, abatements, tax-increment reimbursements) and money for buildings still planned stay at face
-- value (dollars_year 2026); building money converts at the opening year.
create or replace view beyond_arenas as
select v.id, v.kind, v.team, v.facility, v.short, v.place, v.opened, v.status, cast(v.dollars_year as integer) as dollars_year,
       try_cast(v.cost_m as double) as cost_m, try_cast(v.public_m as double) as public_m, v.payer, v.how, v.label, v.source,
       c.factor_2026,
       try_cast(v.public_m as double) * c.factor_2026 as public_2026_m
from read_csv('{root}/data/authorities/beyond_arenas.csv', header = true, delim = ',', quote = '"', escape = '"', all_varchar = true) v
join cpi c on c.year = cast(v.dollars_year as integer);
