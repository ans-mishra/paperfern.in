export interface Stage {
  id: string;
  title: string;
  kicker: string;
  body: string;
  /** Short spec-style annotations shown beside the scene. Process facts only. */
  notes: string[];
}

export const STAGES: Stage[] = [
  {
    id: 'raw-material',
    kicker: 'Raw material',
    title: 'It begins as kraft paper.',
    body: 'Jumbo reels of kraft liner and fluting paper are mounted on mill roll stands. As the line runs, each reel unwinds a continuous web toward the corrugator.',
    notes: ['Kraft liner reel', 'Fluting medium reel', 'Continuous paper web'],
  },
  {
    id: 'corrugation',
    kicker: 'Corrugation',
    title: 'Flat paper learns to stand.',
    body: 'Conditioned with heat and steam, the medium passes between meshing corrugating rolls. It leaves as a fluted sheet — rows of arches that give board its strength.',
    notes: ['Meshing fluted rolls', 'Flute profile formed', 'Arches carry the load'],
  },
  {
    id: 'pasting',
    kicker: 'Pasting & layering',
    title: 'Layer by layer, board is built.',
    body: 'Starch adhesive is applied to the flute tips and liners are pressed on. One fluted medium between two liners makes 3-ply; two mediums and three liners make 5-ply.',
    notes: ['Adhesive on flute tips', '3-ply: liner · flute · liner', '5-ply: adds flute · liner'],
  },
  {
    id: 'cutting',
    kicker: 'Cutting, scoring & slotting',
    title: 'Measured, creased, slotted.',
    body: 'Board is cut to the blank size your box needs. Scoring wheels press fold lines and slotting knives open the gaps that become the flaps.',
    notes: ['Cut to blank size', 'Score lines for folding', 'Slots between flaps'],
  },
  {
    id: 'printing',
    kicker: 'Printing',
    title: 'Your brand, in ink.',
    body: 'Blanks feed through flexographic print units. Ink is metered onto a plate cylinder that transfers logos, product details and handling marks onto the board.',
    notes: ['Anilox-metered ink', 'Plate cylinder transfer', 'Logos & handling marks'],
  },
  {
    id: 'die-cutting',
    kicker: 'Punching & die-cutting',
    title: 'Shapes beyond the rectangle.',
    body: 'Where a design calls for it, a die press punches custom profiles — hand-holds, vents, windows and interlocking structures — in a single stroke.',
    notes: ['Steel-rule die', 'Hand-holds & openings', 'Custom structures'],
  },
  {
    id: 'folding',
    kicker: 'Folding & assembly',
    title: 'Flat becomes a box.',
    body: 'Panels fold along their score lines and the manufacturer’s joint is bonded with adhesive or stitching. Flaps close and the box is sealed, ready to protect.',
    notes: ['Panels fold on scores', 'Joint glued or stitched', 'Flaps close & seal'],
  },
  {
    id: 'dispatch',
    kicker: 'Finished products & dispatch',
    title: 'Packed, palletised, on its way.',
    body: 'Finished cartons and flat-packed boxes are counted, bundled and stacked on pallets, then stretch-wrapped for safe delivery to your facility.',
    notes: ['Assembled cartons', 'Flat-packed bundles', 'Palletised & wrapped'],
  },
];
