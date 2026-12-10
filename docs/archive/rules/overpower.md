# OVER POWER calculation and reconciliation

The **玩家 OP** and profile calculate across all ordinary difficulties,
selecting the highest earned OP per song. The **总体 OP** option sums selected
charts. WORLD’S END is excluded from these OP calculations.

For a chart constant `c` and integer score `s`, from S upward:

| Score range | Score contribution, before combo bonus |
| --- | --- |
| 975000–999999 | `5c + (s - 975000) × 0.0002` |
| 1000000–1004999 | `5(c + 1) + (s - 1000000) × 0.0005` |
| 1005000–1007499 | `5(c + 1.5) + (s - 1005000) × 0.001` |
| 1007500–1010000 | `5(c + 2) + (s - 1007500) × 0.0015` |

The non-stacking combo bonus is 0.5 for FC, 1 for AJ, and 1.25 for AJC.
A score of 1010000 establishes AJC and yields `5(c + 3)`.
Below S, the available experimental research indicates truncating the play
rating to two decimal places before multiplying by five.

Apply the supplied `calc_op2.mjs` rule **to each chart before winner selection**:

```text
chartOP = floor(rawOP / 0.005) * 0.005
```

The current implementation computes raw S-and-above contributions in integer
ten-thousandths, then quantizes via `floor(units / 50) / 200`. Each resulting
chart contribution is a multiple of 0.005 OP. Select the highest quantized
contribution per song, sum those values, and truncate the displayed total to
two decimal places. Keep the final half-cent if present until display.
Quantizing the aggregate instead of the charts gives a different result.
Rounding with `toFixed(2)` alone can also disagree with NET at a half-cent.
Do not sum chart values already formatted to two decimals.

For the deduplicated subset, earned OP and theoretical OP have independent
winners. A lower-constant chart may earn more actual OP than the chart that
establishes the theoretical maximum. An explicitly locked chart contributes
to neither winner. A missing score is not an unlock state; a ticket or
multiplayer play is not proof of permanent unlock either. Manual exclusions
belong to the individual data source and persist across synchronization.
They can apply to a single chart or to all regular charts of an entire song.
The edit dialog previews the recalculated numerator and denominator.

### Percentage check

Truncate the ratio to two decimal places only for display. Do not assume
every player has the catalog's full theoretical maximum. For example, in the
CN constant table, `luna blu` ULTIMA would contribute a theoretical 91.50 OP and its
MASTER contributes 87.50 OP. ULTIMA has not launched on CN, so CN availability
excludes it before applying the selected constant table. The CN X-VERSE-X
catalog maximum is now 117483.00 rather than 117487.00. JP availability is
unchanged. That CN denominator explains ten reported NET
percentages under truncation. The 89308.38 / 76.07% example requires a different
denominator (approximately 117387.46–117402.89), but the displayed numbers do
not identify which chart or song is locked.

Unknown constants exclude both numerator and denominator and produce a
partial-result indicator. A known unlocked but unplayed chart contributes
zero earned OP and its full theoretical maximum. Retired and unreleased
charts remain excluded by the active catalog.

## Evidence and limits

- [SEGA's LUMINOUS PLUS system announcement](https://info-chunithm.sega.jp/7435/)
  confirms per-song highest-OP selection for general folders and whole-player
  totals. **That announcement includes all ordinary difficulties**, so the
  app's explicitly selected purple/black subset is not universally equivalent
  to the NET whole-player total. LEVEL and ULTIMA folders have different scopes.
- [RKS's constant research and formulas](https://chunithmfanclub.hatenablog.com/entry/2022/04/05/160813)
  describe the score curve and FC/AJ/AJC bonuses.
- [MAX_eipi's first-hand precision experiment](https://max-eipi-chunithm-rating.hatenablog.com/entry/2019/03/05/011159)
  investigates expanded play-rating precision in an older game version. That
  experiment alone did not establish the 0.005 chart quantization step. The
  supplied rule plus independent decimal reconciliation now establish that
  step for the checked NET reference. Do not treat the older inference as
  evidence to skip chart quantization.
- [LXNS's API contract](https://maimai.lxns.net/docs/api/chunithm) provides
  separate per-score and player-total OP fields. Agreement with calculated
  per-score API values does not establish agreement with the game's counter.

Do not hardcode an account-specific adjustment or infer a new rounding rule
merely because it fits one total. Additional NET breakdowns or score-level
observations are needed to identify exclusions when the records disagree.
