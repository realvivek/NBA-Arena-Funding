<script>
  // Public money for team practice facilities and G League arenas, outside the 30-arena totals: one bar per
  // building, in 2026 dollars, grouped by kind and sorted by amount. A building still planned is outlined. Rows
  // without a public amount (land sold or leased for a nominal price) are left to the table.
  import { WIDE, NARROW, FONT, money, moneyTick } from '../../lib/chart';

  let { rows, variant = 'wide', label = '' } = $props();
  const narrow = variant === 'narrow';
  const W = narrow ? NARROW : WIDE;
  const groups = [
    { kind: 'practice', title: 'NBA practice facilities' },
    { kind: 'gleague', title: 'G League arenas' },
  ].map((g) => ({
    ...g,
    rows: rows.filter((r) => r.kind === g.kind && r.public_2026_m > 0).sort((a, b) => b.public_2026_m - a.public_2026_m),
  }));
  const step = 25;
  const vmax = Math.ceil(Math.max(...rows.map((r) => r.public_2026_m || 0)) / step) * step;
  const x0 = 0, x1 = W - (narrow ? 56 : 72);
  const sx = (v) => x0 + ((x1 - x0) * v) / vmax;
  const ticks = Array.from({ length: vmax / step + 1 }, (_, i) => i * step).filter((t) => !narrow || t % 50 === 0);
  const rowH = narrow ? 44 : 40, bh = 11, headH = 30, mt = 24, gap = 10;
  // lay the rows out top to bottom, a header before each group
  let y = mt;
  const placed = [];
  for (const g of groups) {
    placed.push({ head: g.title, y });
    y += headH;
    for (const r of g.rows) {
      placed.push({ r, y });
      y += rowH;
    }
    y += gap;
  }
  const H = y;
  const when = (r) => (r.status === 'planned' ? 'planned' : r.opened);
  // on phones the team's name alone: "Wizards practice arena" -> "Wizards"
  const meta = (r) => (narrow ? `${r.short.split(' ')[0]}, ${when(r)}` : `${r.short}, ${when(r)}`);
  const tip = (r) =>
    `${r.place}: ${r.facility}, ${when(r)}. ${money(r.public_2026_m)} of public money in 2026 dollars (${money(r.public_m)} as paid or committed), from ${r.payer}`;
</script>

<div class="plot" style="aspect-ratio: {W} / {H}">
  <svg viewBox="0 0 {W} {H}" role="img" aria-label={label}>
    {#each ticks as t}
      <line class={t === 0 ? 'baseline' : 'grid'} x1={sx(t)} x2={sx(t)} y1={mt - 6} y2={H - gap} />
      <text class="tick t-muted" x={sx(t)} y={mt - 10} text-anchor={t === 0 ? 'start' : 'middle'} font-size={FONT}>{moneyTick(t)}</text>
    {/each}
    {#each placed as p}
      {#if p.head}
        <text class="t-strong halo" x="0" y={p.y + 19} font-size={FONT}>{p.head}</text>
      {:else}
        {@const r = p.r}
        {@const by = p.y + 20}
        <g data-tip={tip(r)}>
          <text class="t-ink halo" x="0" y={p.y + 14} font-size={FONT}><tspan font-weight="600">{r.place}</tspan><tspan class="t-muted" dx="6">{meta(r)}</tspan></text>
          {#if r.status === 'planned'}
            <rect class="f-pending" x={x0 + 0.75} y={by + 0.75} width={Math.max(1, sx(r.public_2026_m) - x0 - 1.5)} height={bh - 1.5} />
          {:else}
            <rect class="f-public" x={x0} y={by} width={Math.max(1, sx(r.public_2026_m) - x0)} height={bh} />
          {/if}
          <text class="t-ink" x={sx(r.public_2026_m) + 6} y={by + bh - 1} font-size={FONT}>{money(r.public_2026_m)}</text>
          <rect x="0" y={p.y} width={W} height={rowH - 2} fill="transparent" />
        </g>
      {/if}
    {/each}
  </svg>
</div>
