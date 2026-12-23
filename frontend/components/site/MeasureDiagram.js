'use client';
import { useId } from 'react';
import s from './ServiceModal.module.css';

// Schematics for the "How to measure and prepare" guide. Plain SVG (no images), drawn with
// an oblique projection: front face, then top and side faces offset up and to the right.
// Dimension lines are amber; the object is navy on pale blue.

function Arrows({ id }) {
  return (
    <defs>
      <marker id={`${id}-a`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 10 5 0 10z" className={s.dArrow} />
      </marker>
    </defs>
  );
}

// Dimension line with arrowheads at both ends and a label.
function Dim({ id, x1, y1, x2, y2, label, lx, ly, rotate }) {
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} className={s.dLine} markerStart={`url(#${id}-a)`} markerEnd={`url(#${id}-a)`} />
      <text x={lx} y={ly} className={s.dLabel} textAnchor="middle" transform={rotate ? `rotate(${rotate} ${lx} ${ly})` : undefined}>{label}</text>
    </g>
  );
}

// A box: front face at (x, y) size w × h, depth offset (dx, -dy).
function Box({ x, y, w, h, dx, dy, tape }) {
  return (
    <g>
      <path d={`M${x} ${y} L${x + dx} ${y - dy} L${x + w + dx} ${y - dy} L${x + w} ${y} Z`} className={s.dTop} />
      <path d={`M${x + w} ${y} L${x + w + dx} ${y - dy} L${x + w + dx} ${y + h - dy} L${x + w} ${y + h} Z`} className={s.dSide} />
      <rect x={x} y={y} width={w} height={h} className={s.dFront} />
      {tape && <path d={`M${x + w / 2 - 8} ${y} L${x + w / 2 - 8 + dx} ${y - dy} L${x + w / 2 + 8 + dx} ${y - dy} L${x + w / 2 + 8} ${y} Z`} className={s.dTape} />}
    </g>
  );
}

function BoxDiagram({ id, unit }) {
  const u = unit === 'cm' ? 'cm / in' : 'in / cm';
  const L = `Length (${u})`;
  const W = `Width (${u})`;
  const H = `Height (${u})`;
  return (
    <svg viewBox="0 0 340 250" role="img" aria-label={`Box with ${L}, ${W} and ${H} marked`}>
      <Arrows id={id} />
      <Box x={80} y={90} w={160} h={100} dx={60} dy={40} tape />
      <Dim id={id} x1={80} y1={212} x2={240} y2={212} label={L} lx={160} ly={234} />
      <Dim id={id} x1={252} y1={200} x2={312} y2={160} label={W} lx={302} ly={198} rotate={-33} />
      <Dim id={id} x1={58} y1={90} x2={58} y2={190} label={H} lx={40} ly={140} rotate={-90} />
      <text x={160} y={145} className={s.dNote} textAnchor="middle">Measure the outside</text>
    </svg>
  );
}

function PalletDiagram({ id }) {
  const x = 70, w = 180, dx = 64, dy = 42;
  return (
    <svg viewBox="0 0 372 270" role="img" aria-label="Loaded pallet with length, width and total height from the floor marked">
      <Arrows id={id} />
      {/* pallet: deck, three blocks, bottom boards; the load sits on the deck with the same footprint */}
      <Box x={x} y={186} w={w} h={10} dx={dx} dy={dy} />
      {[0, 1, 2].map(i => <rect key={i} x={x + i * (w - 26) / 2} y={196} width={26} height={16} className={s.dPallet} />)}
      <rect x={x} y={212} width={w} height={6} className={s.dPallet} />
      <Box x={x} y={66} w={w} h={120} dx={dx} dy={dy} />
      <line x1={x} y1={106} x2={x + w} y2={106} className={s.dWrap} />
      <line x1={x} y1={146} x2={x + w} y2={146} className={s.dWrap} />
      {/* floor */}
      <line x1={30} y1={218} x2={330} y2={218} className={s.dFloor} />
      <Dim id={id} x1={x} y1={238} x2={x + w} y2={238} label="Length 48 in (122 cm)" lx={x + w / 2} ly={260} />
      <Dim id={id} x1={x + w + 12} y1={226} x2={x + w + 12 + dx} y2={226 - dy} label="Width 40 in (102 cm)" lx={x + w + 52} ly={226} rotate={-33} />
      <Dim id={id} x1={48} y1={66} x2={48} y2={218} label="Height from floor (in / cm)" lx={30} ly={142} rotate={-90} />
    </svg>
  );
}

function CartonsDiagram({ id }) {
  return (
    <svg viewBox="0 0 340 250" role="img" aria-label="Stack of cartons; volume of one carton in metres times the number of cartons gives cubic metres">
      <Arrows id={id} />
      {[[60, 150], [150, 150], [105, 90]].map(([bx, by], i) => <Box key={i} x={bx} y={by} w={88} h={58} dx={36} dy={24} tape />)}
      <Dim id={id} x1={60} y1={226} x2={148} y2={226} label="L (m / ft)" lx={104} ly={246} />
      <Dim id={id} x1={38} y1={150} x2={38} y2={208} label="H (m / ft)" lx={22} ly={180} rotate={-90} />
      <Dim id={id} x1={246} y1={204} x2={282} y2={180} label="W (m / ft)" lx={286} ly={206} rotate={-33} />
      <text x={262} y={70} className={s.dBig} textAnchor="middle">× 3</text>
      <text x={262} y={90} className={s.dNote} textAnchor="middle">cartons</text>
    </svg>
  );
}

function InvoiceDiagram() {
  const rows = [['Description', 'What the goods are'], ['HS code', '6-10 digit tariff number'], ['Country of origin', 'Where they were made'], ['Quantity × unit value', 'Price and currency']];
  return (
    <svg viewBox="0 0 340 250" role="img" aria-label="Commercial invoice with description, HS code, country of origin and value fields highlighted">
      <rect x={70} y={14} width={200} height={222} rx={8} className={s.dPaper} />
      <text x={90} y={42} className={s.dTitle}>Commercial invoice</text>
      <line x1={90} y1={52} x2={250} y2={52} className={s.dRule} />
      <rect x={90} y={60} width={70} height={6} rx={3} className={s.dGhost} />
      <rect x={180} y={60} width={70} height={6} rx={3} className={s.dGhost} />
      {rows.map(([k, v], i) => (
        <g key={k}>
          <rect x={86} y={80 + i * 36} width={168} height={28} rx={5} className={s.dField} />
          <text x={94} y={92 + i * 36} className={s.dKey}>{k}</text>
          <text x={94} y={103 + i * 36} className={s.dVal}>{v}</text>
        </g>
      ))}
      <rect x={180} y={216} width={70} height={6} rx={3} className={s.dGhost} />
    </svg>
  );
}

function ContainerDiagram({ id }) {
  const x = 40, y = 90, w = 220, h = 86, dx = 44, dy = 30;
  return (
    <svg viewBox="0 0 340 250" role="img" aria-label="Shipping container with its number, size and gross weight marked">
      <Arrows id={id} />
      <Box x={x} y={y} w={w} h={h} dx={dx} dy={dy} />
      {Array.from({ length: 17 }, (_, i) => <line key={i} x1={x + 8 + i * 12.5} y1={y + 6} x2={x + 8 + i * 12.5} y2={y + h - 6} className={s.dRib} />)}
      <rect x={x + 12} y={y + 12} width={98} height={22} rx={3} className={s.dPlate} />
      <text x={x + 61} y={y + 27} className={s.dPlateText} textAnchor="middle">ABCU 123456 7</text>
      <text x={x + 128} y={y - 46} className={s.dNote} textAnchor="middle">Container number</text>
      <line x1={x + 61} y1={y + 10} x2={x + 110} y2={y - 40} className={s.dLeader} />
      <Dim id={id} x1={x} y1={y + h + 22} x2={x + w} y2={y + h + 22} label="20 ft (6.1 m) or 40 ft (12.2 m)" lx={x + w / 2} ly={y + h + 44} />
      <text x={x + w / 2} y={y + h + 62} className={s.dNote} textAnchor="middle">Gross weight (lb / kg) = cargo + container</text>
    </svg>
  );
}

const FORMULAS = {
  box: 'Dimensional weight = L × W × H ÷ 139 (in, lb) or ÷ 5,000 (cm, kg)',
  pallet: 'Density = lb ÷ (L × W × H in inches ÷ 1,728) = lb/ft³. 1 lb/ft³ = 16 kg/m³',
  air: 'Volumetric weight = L × W × H ÷ 6,000 (cm, kg) or ÷ 166 (in, lb)',
  cartons: 'CBM = L × W × H (m) × cartons. Cubic feet ÷ 35.3 = CBM',
  invoice: 'One line per product on the commercial invoice',
  container: 'Capacity: 20 ft about 33 CBM (1,165 ft³), 40 ft about 67 CBM (2,366 ft³), 40 ft high-cube about 76 CBM (2,684 ft³)',
};

export default function MeasureDiagram({ kind }) {
  const id = useId().replace(/:/g, '');
  const drawing = {
    box: <BoxDiagram id={id} unit="in" />,
    air: <BoxDiagram id={id} unit="cm" />,
    pallet: <PalletDiagram id={id} />,
    cartons: <CartonsDiagram id={id} />,
    invoice: <InvoiceDiagram />,
    container: <ContainerDiagram id={id} />,
  }[kind];
  if (!drawing) return null;
  return (
    <figure className={s.diagram}>
      {drawing}
      <figcaption>{FORMULAS[kind]}</figcaption>
    </figure>
  );
}
