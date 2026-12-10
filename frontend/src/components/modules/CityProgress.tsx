import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Building2,
  CheckCircle2,
  Globe2,
  HelpCircle,
  Layers,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { TopicItem } from '../../types/beacon';
import { EditorialRevealGroup, EditorialRevealItem } from '../motion/EditorialReveal';
import { City3DViewport, CityTopicSlot } from './City3DViewport';

interface BuildingTheme {
  name: string;
  leftWall: string;
  rightWall: string;
  roofTop: string;
  cornice: string;
  awning: string;
  rooftopFeature: 'watertower' | 'planter' | 'chimney' | 'antenna';
}

const BUILDING_PALETTES: BuildingTheme[] = [
  {
    name: 'Beacon Brick Apts',
    leftWall: '#DC6F5B',
    rightWall: '#BE5644',
    roofTop: '#EAE0CC',
    cornice: '#6D9B74',
    awning: '#5F9368',
    rooftopFeature: 'watertower',
  },
  {
    name: 'Sunny Townhouse',
    leftWall: '#EED190',
    rightWall: '#D7B56E',
    roofTop: '#E28A78',
    cornice: '#FAF2DF',
    awning: '#D47B68',
    rooftopFeature: 'chimney',
  },
  {
    name: 'Palace Corner Loft',
    leftWall: '#E6DEC9',
    rightWall: '#C9BEA4',
    roofTop: '#D4CCB8',
    cornice: '#7BA9A8',
    awning: '#4D8E8C',
    rooftopFeature: 'planter',
  },
  {
    name: 'Sage Bookshop',
    leftWall: '#B5CCA4',
    rightWall: '#94AE82',
    roofTop: '#EFE5D1',
    cornice: '#DC7C68',
    awning: '#D46E59',
    rooftopFeature: 'antenna',
  },
  {
    name: 'Coral Studio',
    leftWall: '#E8A496',
    rightWall: '#CD8475',
    roofTop: '#F3E8D2',
    cornice: '#8EB387',
    awning: '#729B6C',
    rooftopFeature: 'watertower',
  },
  {
    name: 'Amber Library',
    leftWall: '#E5B869',
    rightWall: '#C7994B',
    roofTop: '#E8DEC7',
    cornice: '#6C8E8D',
    awning: '#547877',
    rooftopFeature: 'planter',
  },
];

interface TopicWithDoc extends TopicItem {
  docTitle: string;
  docId: string;
  uniqueKey: string;
}

const FLOOR_H = 34;
const BLDG_W = 104; // isometric X width
const BLDG_D = 92; // isometric Y depth

function iso(x: number, y: number, z = 0): [number, number] {
  const sx = (x - y) * 0.866;
  const sy = (x + y) * 0.45 - z;
  return [sx, sy];
}

function polyStr(pts: [number, number][]): string {
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

export const CityProgress: React.FC = () => {
  const {
    documents,
    activeDocId,
    theme,
    cityState,
    addCityFloor,
    addCityBuilding,
    toggleTopicMastered,
    setActiveDoc,
    setSelectedTopicId,
    setActiveModule,
  } = useBeaconStore();

  const [scope, setScope] = useState<'all' | 'active'>('all');
  const [cityView, setCityView] = useState<'3d' | '2d'>('3d');
  const [inspectedTopicKey, setInspectedTopicKey] = useState<string | null>(null);
  const isNight = theme === 'night';

  const allTopics: TopicWithDoc[] = useMemo(() => {
    const docsToUse =
      scope === 'active'
        ? documents.filter((d) => d.id === activeDocId)
        : documents;

    const list: TopicWithDoc[] = [];
    docsToUse.forEach((doc) => {
      doc.topics.forEach((t) => {
        list.push({
          ...t,
          docTitle: doc.title,
          docId: doc.id,
          uniqueKey: `${doc.id}::${t.id}`,
        });
      });
    });
    return list;
  }, [documents, activeDocId, scope]);

  // Base city: 3 buildings, 3 floors each, 4 windows per floor = 36 windows?
  // Let's make base 3 buildings * 2 floors * 2 front-facing windows = 12 windows,
  // so adding topics lights them up fast AND users hit capacity & use "+ Add Floor" / "+ Add Building" naturally!
  const baseBuildings = 116;
  const baseFloors = 2;
  const windowsPerFloor = 4; // 2 on left facade, 2 on right facade

  const totalBuildings = baseBuildings + cityState.extraBuildings;
  const floorsPerBuilding = baseFloors + cityState.extraFloors;
  const windowsPerBuilding = floorsPerBuilding * windowsPerFloor;
  const totalCapacity = totalBuildings * windowsPerBuilding;

  const isFull = allTopics.length >= totalCapacity;
  const litCount = Math.min(allTopics.length, totalCapacity);
  const overflowCount = Math.max(0, allTopics.length - totalCapacity);
  const masteredCount = allTopics.filter((t) =>
    cityState.masteredTopicIds.includes(t.uniqueKey)
  ).length;

  const cityTopicSlots: CityTopicSlot[] = useMemo(
    () =>
      allTopics.map((t) => ({
        uniqueKey: t.uniqueKey,
        name: t.name,
        docTitle: t.docTitle,
        mastered: cityState.masteredTopicIds.includes(t.uniqueKey),
      })),
    [allTopics, cityState.masteredTopicIds]
  );

  const inspectedTopic =
    allTopics.find((t) => t.uniqueKey === inspectedTopicKey) || null;

  // Compute SVG viewBox dynamically based on number of buildings & floors
  const cols = Math.min(3, totalBuildings);
  const rows = Math.ceil(totalBuildings / 3);
  const blockStepX = 162;
  const blockStepY = 158;

  // Estimate bounding box for viewBox
  const maxHeightZ = floorsPerBuilding * FLOOR_H + 85;
  const vbMinX = -rows * blockStepY * 0.88 - 110;
  const vbMaxX = cols * blockStepX * 0.88 + 135;
  const vbMinY = -maxHeightZ - 40;
  const vbMaxY = (cols * blockStepX + rows * blockStepY) * 0.48 + 90;
  const vbWidth = vbMaxX - vbMinX;
  const vbHeight = vbMaxY - vbMinY;

  const inkStroke = isNight ? '#15110E' : '#241E1B';

  return (
    <EditorialRevealGroup className="space-y-4 pb-24">
      {/* Header & Controls */}
      <EditorialRevealItem className="sketch-card flex flex-wrap items-center justify-between gap-3 border border-border-subtle bg-surface-elevated p-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-beacon-accent" />
            <h3 className="font-serif text-lg font-medium text-ink">
              Study City — 3D Miniature Progress
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Every extracted topic lights up an apartment window. Click any lit window to inspect or mark mastered, and expand floors or buildings anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-border-subtle bg-surface p-0.5">
            <button
              onClick={() => setCityView('3d')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                cityView === '3d'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              3D Comic
            </button>
            <button
              onClick={() => setCityView('2d')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                cityView === '2d'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              2D Sketch
            </button>
          </div>

          <div className="flex rounded-xl border border-border-subtle bg-surface p-0.5">
            <button
              onClick={() => setScope('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                scope === 'all'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              All Notes ({documents.length})
            </button>
            <button
              onClick={() => setScope('active')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                scope === 'active'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Current Note
            </button>
          </div>

          <button
            onClick={addCityFloor}
            className="sketch-btn inline-flex items-center gap-1.5 border border-border-subtle bg-pastel-yellow/50 px-3 py-1.5 text-xs font-semibold text-ink"
          >
            <Layers className="h-3.5 w-3.5 text-beacon-accent" />
            <span>+ Add Floor</span>
          </button>

          <button
            onClick={addCityBuilding}
            className="sketch-btn inline-flex items-center gap-1.5 border border-border-subtle bg-pastel-green/50 px-3 py-1.5 text-xs font-semibold text-ink"
          >
            <Plus className="h-3.5 w-3.5 text-ink" />
            <span>+ Add Building</span>
          </button>
        </div>
      </EditorialRevealItem>

      {/* City Stats Strip */}
      <EditorialRevealItem className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="sketch-card border border-border-subtle bg-pastel-yellow/25 px-3.5 py-2.5">
          <span className="font-mono text-[10px] uppercase text-ink-muted">
            Lit Windows
          </span>
          <p className="mt-0.5 font-serif text-lg font-semibold text-ink">
            {litCount}{' '}
            <span className="font-mono text-xs font-normal text-ink-muted">
              / {totalCapacity}
            </span>
          </p>
        </div>
        <div className="sketch-card border border-border-subtle bg-pastel-green/25 px-3.5 py-2.5">
          <span className="font-mono text-[10px] uppercase text-ink-muted">
            Mastered Topics
          </span>
          <p className="mt-0.5 font-serif text-lg font-semibold text-ink">
            {masteredCount}
          </p>
        </div>
        <div className="sketch-card border border-border-subtle bg-pastel-red/20 px-3.5 py-2.5">
          <span className="font-mono text-[10px] uppercase text-ink-muted">
            Buildings
          </span>
          <p className="mt-0.5 font-serif text-lg font-semibold text-ink">
            {totalBuildings}
          </p>
        </div>
        <div className="sketch-card border border-border-subtle bg-pastel-beige/60 px-3.5 py-2.5">
          <span className="font-mono text-[10px] uppercase text-ink-muted">
            Floors / Bldg
          </span>
          <p className="mt-0.5 font-serif text-lg font-semibold text-ink">
            {floorsPerBuilding}
          </p>
        </div>
      </EditorialRevealItem>

      {/* Capacity Full Banner */}
      {isFull && (
        <EditorialRevealItem className="sketch-card flex flex-wrap items-center justify-between gap-3 border border-beacon-accent bg-pastel-yellow/35 px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-ink">
            <Sparkles className="h-4 w-4 shrink-0 text-beacon-accent" />
            <span>
              <strong>Your city is glowing at full capacity!</strong>{' '}
              {overflowCount > 0
                ? `${overflowCount} more topic(s) are waiting for new apartments.`
                : 'Add another floor or a brand-new building to keep expanding.'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={addCityFloor}
              className="sketch-btn border border-ink/20 bg-surface-elevated px-3 py-1 text-xs font-semibold text-ink"
            >
              + Add Floor
            </button>
            <button
              onClick={addCityBuilding}
              className="sketch-btn border border-ink/20 bg-beacon-accent px-3 py-1 text-xs font-semibold text-surface-elevated"
            >
              + Add Building
            </button>
          </div>
        </EditorialRevealItem>
      )}

      {/* 3D Interactive Toon City OR 2D Isometric Comic Miniature City */}
      {cityView === '3d' ? (
        <EditorialRevealItem className="sketch-card overflow-hidden border border-border-subtle bg-surface-elevated p-3">
          <City3DViewport
            totalBuildings={totalBuildings}
            floorsPerBuilding={floorsPerBuilding}
            topics={cityTopicSlots}
            selectedTopicKey={inspectedTopicKey}
            onSelectTopic={setInspectedTopicKey}
            isNight={isNight}
          />
        </EditorialRevealItem>
      ) : (
        <EditorialRevealItem className="sketch-card overflow-hidden border border-border-subtle bg-surface-elevated p-3">
        <div
          className="perspective-stage relative overflow-hidden rounded-xl border border-border-subtle transition-colors duration-500"
          style={{
            background: isNight
              ? 'linear-gradient(180deg, #161321 0%, #241D28 62%, #2B221C 100%)'
              : 'linear-gradient(180deg, #DCEAF0 0%, #F3EAD9 62%, #E8DEC8 100%)',
          }}
        >
          {/* Twinkling Night Stars or Soft Day Clouds */}
          {isNight && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {[
                { top: '10%', left: '14%', d: 0 },
                { top: '16%', left: '38%', d: 0.7 },
                { top: '8%', left: '66%', d: 1.3 },
                { top: '20%', left: '84%', d: 0.4 },
                { top: '28%', left: '22%', d: 1.1 },
              ].map((star, idx) => (
                <motion.span
                  key={idx}
                  animate={{ opacity: [0.35, 1, 0.35], scale: [0.9, 1.25, 0.9] }}
                  transition={{ duration: 2.6, repeat: Infinity, delay: star.d }}
                  style={{ top: star.top, left: star.left }}
                  className="absolute h-1.5 w-1.5 rounded-full bg-pastel-yellow"
                />
              ))}
            </div>
          )}

          <motion.svg
            viewBox={`${vbMinX} ${vbMinY} ${vbWidth} ${vbHeight}`}
            className="mx-auto block h-[460px] w-full select-none"
            initial={{ rotateX: 4 }}
            whileHover={{ rotateX: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 24 }}
          >
            <defs>
              <filter id="windowGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Isometric Ground / Road Base */}
            {(() => {
              const gW = cols * blockStepX + 60;
              const gD = rows * blockStepY + 60;
              const roadPts = [
                iso(-38, -38, -2),
                iso(gW, -38, -2),
                iso(gW, gD, -2),
                iso(-38, gD, -2),
              ];
              return (
                <g>
                  <polygon
                    points={polyStr(roadPts)}
                    fill={isNight ? '#2D2724' : '#C8C0B2'}
                    stroke={inkStroke}
                    strokeWidth="2"
                  />
                  {/* Crosswalk stripes along front avenue */}
                  {[0, 1, 2, 3, 4].map((s) => {
                    const cx = 30 + s * 22;
                    const cy = gD - 26;
                    const stripe = [
                      iso(cx, cy, -1.5),
                      iso(cx + 12, cy, -1.5),
                      iso(cx + 12, cy + 16, -1.5),
                      iso(cx, cy + 16, -1.5),
                    ];
                    return (
                      <polygon
                        key={s}
                        points={polyStr(stripe)}
                        fill={isNight ? '#877B6E' : '#FAF6EE'}
                        opacity={0.75}
                      />
                    );
                  })}
                </g>
              );
            })()}

            {/* Animated Little Comic Cars on the Street */}
            {[
              { yOffset: rows * blockStepY + 4, color: '#F3D88E', dur: 9, delay: 0 },
              { yOffset: rows * blockStepY + 18, color: '#E89B8B', dur: 11, delay: 3 },
            ].map((car, idx) => {
              const [sx, sy] = iso(0, car.yOffset, 0);
              const [ex, ey] = iso(cols * blockStepX, car.yOffset, 0);
              return (
                <motion.g
                  key={idx}
                  initial={{ x: sx, y: sy }}
                  animate={{ x: [sx, ex], y: [sy, ey] }}
                  transition={{
                    duration: car.dur,
                    repeat: Infinity,
                    ease: 'linear',
                    delay: car.delay,
                  }}
                >
                  <polygon
                    points="0,0 16,-7 26,-2 10,5"
                    fill={car.color}
                    stroke={inkStroke}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="4,-3 13,-7 19,-4 10,0"
                    fill="#DCEAF0"
                    stroke={inkStroke}
                    strokeWidth="1.2"
                  />
                </motion.g>
              );
            })}

            {/* Render Isometric Buildings (back-to-front painter's order: row asc, col asc) */}
            {Array.from({ length: totalBuildings }).map((_, bIdx) => {
              const row = Math.floor(bIdx / 3);
              const col = bIdx % 3;
              const bx = col * blockStepX;
              const by = row * blockStepY;
              const palette = BUILDING_PALETTES[bIdx % BUILDING_PALETTES.length];
              const totalZ = floorsPerBuilding * FLOOR_H;

              // Sidewalk plinth
              const plinth = [
                iso(bx - 12, by - 12, 0),
                iso(bx + BLDG_W + 14, by - 12, 0),
                iso(bx + BLDG_W + 14, by + BLDG_D + 14, 0),
                iso(bx - 12, by + BLDG_D + 14, 0),
              ];

              // Front-left & Front-right building walls
              const leftWallPts = [
                iso(bx, by + BLDG_D, 0),
                iso(bx + BLDG_W, by + BLDG_D, 0),
                iso(bx + BLDG_W, by + BLDG_D, totalZ),
                iso(bx, by + BLDG_D, totalZ),
              ];
              const rightWallPts = [
                iso(bx + BLDG_W, by + BLDG_D, 0),
                iso(bx + BLDG_W, by, 0),
                iso(bx + BLDG_W, by, totalZ),
                iso(bx + BLDG_W, by + BLDG_D, totalZ),
              ];

              // Roof & Cornice
              const roofPts = [
                iso(bx - 3, by - 3, totalZ),
                iso(bx + BLDG_W + 3, by - 3, totalZ),
                iso(bx + BLDG_W + 3, by + BLDG_D + 3, totalZ),
                iso(bx - 3, by + BLDG_D + 3, totalZ),
              ];
              const corniceLeft = [
                iso(bx - 3, by + BLDG_D + 3, totalZ),
                iso(bx + BLDG_W + 3, by + BLDG_D + 3, totalZ),
                iso(bx + BLDG_W + 3, by + BLDG_D + 3, totalZ - 7),
                iso(bx - 3, by + BLDG_D + 3, totalZ - 7),
              ];
              const corniceRight = [
                iso(bx + BLDG_W + 3, by + BLDG_D + 3, totalZ),
                iso(bx + BLDG_W + 3, by - 3, totalZ),
                iso(bx + BLDG_W + 3, by - 3, totalZ - 7),
                iso(bx + BLDG_W + 3, by + BLDG_D + 3, totalZ - 7),
              ];

              // Awning on ground floor left facade
              const awningPts = [
                iso(bx + 14, by + BLDG_D, 16),
                iso(bx + 44, by + BLDG_D, 16),
                iso(bx + 44, by + BLDG_D + 11, 10),
                iso(bx + 14, by + BLDG_D + 11, 10),
              ];

              // Cozy tree next to building
              const [treeX, treeY] = iso(bx - 8, by + BLDG_D + 6, 0);

              return (
                <g key={bIdx}>
                  {/* Sidewalk */}
                  <polygon
                    points={polyStr(plinth)}
                    fill={isNight ? '#3A322C' : '#EDE4D1'}
                    stroke={inkStroke}
                    strokeWidth="1.6"
                  />

                  {/* Main Building Walls */}
                  <motion.polygon
                    layout
                    points={polyStr(leftWallPts)}
                    fill={palette.leftWall}
                    stroke={inkStroke}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <motion.polygon
                    layout
                    points={polyStr(rightWallPts)}
                    fill={palette.rightWall}
                    stroke={inkStroke}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />

                  {/* Floor Divider Lines & Windows */}
                  {Array.from({ length: floorsPerBuilding }).map((_, fIdx) => {
                    const zBase = fIdx * FLOOR_H;
                    const divL1 = iso(bx, by + BLDG_D, zBase);
                    const divL2 = iso(bx + BLDG_W, by + BLDG_D, zBase);
                    const divR2 = iso(bx + BLDG_W, by, zBase);

                    // 4 windows per floor: 2 on left facade, 2 on right facade
                    const windowSpecs = [
                      { side: 'L' as const, offset: 18, wIdxInFloor: 0 },
                      { side: 'L' as const, offset: 60, wIdxInFloor: 1 },
                      { side: 'R' as const, offset: 18, wIdxInFloor: 2 },
                      { side: 'R' as const, offset: 54, wIdxInFloor: 3 },
                    ];

                    return (
                      <g key={fIdx}>
                        {fIdx > 0 && (
                          <polyline
                            points={polyStr([divL1, divL2, divR2])}
                            fill="none"
                            stroke={inkStroke}
                            strokeWidth="1.2"
                            opacity={0.45}
                          />
                        )}

                        {windowSpecs.map((ws) => {
                          const globalWinIdx =
                            bIdx * windowsPerBuilding + fIdx * windowsPerFloor + ws.wIdxInFloor;
                          const topic = allTopics[globalWinIdx];
                          const isLit = Boolean(topic);
                          const isMastered =
                            topic && cityState.masteredTopicIds.includes(topic.uniqueKey);
                          const isSelected =
                            topic && inspectedTopicKey === topic.uniqueKey;

                          const wz0 = zBase + 8;
                          const wz1 = zBase + 25;
                          const pts =
                            ws.side === 'L'
                              ? [
                                  iso(bx + ws.offset, by + BLDG_D + 0.5, wz0),
                                  iso(bx + ws.offset + 22, by + BLDG_D + 0.5, wz0),
                                  iso(bx + ws.offset + 22, by + BLDG_D + 0.5, wz1),
                                  iso(bx + ws.offset, by + BLDG_D + 0.5, wz1),
                                ]
                              : [
                                  iso(bx + BLDG_W + 0.5, by + ws.offset, wz0),
                                  iso(bx + BLDG_W + 0.5, by + ws.offset + 20, wz0),
                                  iso(bx + BLDG_W + 0.5, by + ws.offset + 20, wz1),
                                  iso(bx + BLDG_W + 0.5, by + ws.offset, wz1),
                                ];

                          const fillColor = isMastered
                            ? '#FFCA4B'
                            : isLit
                              ? '#FFE48F'
                              : isNight
                                ? '#3B3F4C'
                                : '#DCE4E8';

                          return (
                            <g
                              key={ws.wIdxInFloor}
                              onClick={() => {
                                if (topic) {
                                  setInspectedTopicKey(
                                    isSelected ? null : topic.uniqueKey
                                  );
                                }
                              }}
                              className={topic ? 'cursor-pointer' : 'cursor-default'}
                            >
                              <title>
                                {topic
                                  ? `${topic.name} (${topic.docTitle}) — Click to inspect`
                                  : 'Empty apartment — add more topics to light up!'}
                              </title>
                              <motion.polygon
                                points={polyStr(pts)}
                                fill={fillColor}
                                stroke={isSelected ? '#C47347' : inkStroke}
                                strokeWidth={isSelected ? '2.4' : '1.5'}
                                filter={isLit ? 'url(#windowGlow)' : undefined}
                                animate={
                                  isMastered
                                    ? { opacity: [0.85, 1, 0.85] }
                                    : { opacity: 1 }
                                }
                                transition={
                                  isMastered
                                    ? { duration: 2.2, repeat: Infinity }
                                    : undefined
                                }
                              />
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}

                  {/* Ground-floor shop/entry awning */}
                  <polygon
                    points={polyStr(awningPts)}
                    fill={palette.awning}
                    stroke={inkStroke}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />

                  {/* Roof + Cornice */}
                  <polygon
                    points={polyStr(roofPts)}
                    fill={palette.roofTop}
                    stroke={inkStroke}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={polyStr(corniceLeft)}
                    fill={palette.cornice}
                    stroke={inkStroke}
                    strokeWidth="1.6"
                  />
                  <polygon
                    points={polyStr(corniceRight)}
                    fill={palette.cornice}
                    stroke={inkStroke}
                    strokeWidth="1.6"
                  />

                  {/* Rooftop Details (Water tower, Planter, Chimney, Antenna) */}
                  {palette.rooftopFeature === 'watertower' && (() => {
                    const [tx, ty] = iso(bx + 26, by + 26, totalZ);
                    return (
                      <g transform={`translate(${tx}, ${ty})`}>
                        <line x1="-8" y1="0" x2="-5" y2="-12" stroke={inkStroke} strokeWidth="1.8" />
                        <line x1="8" y1="0" x2="5" y2="-12" stroke={inkStroke} strokeWidth="1.8" />
                        <rect
                          x="-10"
                          y="-28"
                          width="20"
                          height="16"
                          rx="3"
                          fill="#C6B9A4"
                          stroke={inkStroke}
                          strokeWidth="1.6"
                        />
                        <polygon
                          points="-12,-28 0,-36 12,-28"
                          fill="#7BA9A8"
                          stroke={inkStroke}
                          strokeWidth="1.6"
                        />
                      </g>
                    );
                  })()}

                  {palette.rooftopFeature === 'planter' && (() => {
                    const [px, py] = iso(bx + 42, by + 38, totalZ);
                    return (
                      <g transform={`translate(${px}, ${py})`}>
                        <rect
                          x="-14"
                          y="-9"
                          width="28"
                          height="9"
                          rx="2"
                          fill="#C47347"
                          stroke={inkStroke}
                          strokeWidth="1.5"
                        />
                        <circle cx="-7" cy="-13" r="6" fill="#8FB97D" stroke={inkStroke} strokeWidth="1.4" />
                        <circle cx="3" cy="-15" r="7" fill="#A5CD92" stroke={inkStroke} strokeWidth="1.4" />
                        <circle cx="10" cy="-12" r="5" fill="#8FB97D" stroke={inkStroke} strokeWidth="1.4" />
                      </g>
                    );
                  })()}

                  {palette.rooftopFeature === 'chimney' && (() => {
                    const [cx, cy] = iso(bx + 25, by + 25, totalZ);
                    return (
                      <g transform={`translate(${cx}, ${cy})`}>
                        <rect
                          x="-6"
                          y="-16"
                          width="12"
                          height="16"
                          fill="#D66B56"
                          stroke={inkStroke}
                          strokeWidth="1.5"
                        />
                      </g>
                    );
                  })()}

                  {palette.rooftopFeature === 'antenna' && (() => {
                    const [ax, ay] = iso(bx + 30, by + 30, totalZ);
                    return (
                      <g transform={`translate(${ax}, ${ay})`}>
                        <line x1="0" y1="0" x2="0" y2="-28" stroke={inkStroke} strokeWidth="1.8" />
                        <circle cx="0" cy="-30" r="3" fill="#F3D88E" stroke={inkStroke} strokeWidth="1.3" />
                      </g>
                    );
                  })()}

                  {/* Sidewalk Pastel Tree */}
                  <g transform={`translate(${treeX}, ${treeY})`}>
                    <line x1="0" y1="0" x2="0" y2="-16" stroke="#7A4F3A" strokeWidth="3" />
                    <circle cx="-5" cy="-21" r="8" fill="#9BC688" stroke={inkStroke} strokeWidth="1.5" />
                    <circle cx="5" cy="-21" r="8" fill="#8BB977" stroke={inkStroke} strokeWidth="1.5" />
                    <circle cx="0" cy="-27" r="9" fill="#AED59B" stroke={inkStroke} strokeWidth="1.5" />
                  </g>
                </g>
              );
            })}
          </motion.svg>
        </div>
      </EditorialRevealItem>
      )}

      {/* Window / Topic Inspector Card */}
      {inspectedTopic && (
        <EditorialRevealItem className="sketch-card border border-beacon-accent/60 bg-surface-elevated p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-pastel-yellow/60 px-2 py-0.5 font-mono text-[10px] font-medium text-ink">
                  {inspectedTopic.docTitle}
                </span>
                <span className="font-mono text-[11px] text-ink-muted">
                  Score {inspectedTopic.importance_score}/10
                </span>
              </div>
              <h4 className="mt-1 font-serif text-lg font-medium text-ink">
                {inspectedTopic.name}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {inspectedTopic.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => toggleTopicMastered(inspectedTopic.uniqueKey)}
                className={`sketch-btn inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold ${
                  cityState.masteredTopicIds.includes(inspectedTopic.uniqueKey)
                    ? 'border-ink/20 bg-pastel-green text-ink'
                    : 'border-border-subtle bg-canvas text-ink'
                }`}
              >
                {cityState.masteredTopicIds.includes(inspectedTopic.uniqueKey) ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Mastered</span>
                  </>
                ) : (
                  <>
                    <Award className="h-3.5 w-3.5 text-beacon-accent" />
                    <span>Mark Mastered</span>
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  setActiveDoc(inspectedTopic.docId);
                  setSelectedTopicId(inspectedTopic.id);
                  setActiveModule('quiz');
                }}
                className="sketch-btn inline-flex items-center gap-1.5 border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink"
              >
                <HelpCircle className="h-3.5 w-3.5 text-beacon-accent" />
                <span>Quiz</span>
              </button>

              <button
                onClick={() => {
                  setActiveDoc(inspectedTopic.docId);
                  setSelectedTopicId(inspectedTopic.id);
                  setActiveModule('web');
                }}
                className="sketch-btn inline-flex items-center gap-1.5 border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink"
              >
                <Globe2 className="h-3.5 w-3.5 text-beacon-accent" />
                <span>PYQs</span>
              </button>
            </div>
          </div>
        </EditorialRevealItem>
      )}
    </EditorialRevealGroup>
  );
};
