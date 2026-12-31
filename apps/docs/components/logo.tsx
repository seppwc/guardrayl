import React from "react";

interface LogoProps {
  className?: string;
  style?: React.CSSProperties;
}

export function Logo({ className, style }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ minWidth: "160px", height: "40px", ...style }}
      viewBox="6 -4 679 182"
      role="img"
      aria-labelledby="guardrayl-logo-title guardrayl-logo-desc"
    >
      <title id="guardrayl-logo-title">Guardrayl</title>
      <desc id="guardrayl-logo-desc">
        A faceted fuchsia cube inside a white hexagon, next to the wordmark
        Guardrayl.
      </desc>
      <defs>
        <linearGradient
          id="guardrayl-shade"
          x1="0"
          y1="12"
          x2="0"
          y2="162"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#6B0A55" stopOpacity=".3" />
        </linearGradient>
        <path
          id="guardrayl-word"
          d="M244.82 122Q237.02 122 230.47 119.3Q223.92 116.6 219.02 111.7Q214.12 106.8 211.37 100.25Q208.62 93.7 208.62 86Q208.62 78.3 211.37 71.75Q214.12 65.2 219.02 60.3Q223.92 55.4 230.47 52.7Q237.02 50 244.82 50Q250.02 50 254.87 51.25Q259.72 52.5 263.62 54.9Q264.42 55.4 264.82 56.15Q265.22 56.9 265.22 57.7Q265.22 59.2 264.22 60.2Q263.22 61.2 262.02 61.2Q261.42 61.2 260.92 61.05Q260.42 60.9 260.02 60.7Q256.72 58.9 252.87 57.85Q249.02 56.8 244.82 56.8Q236.52 56.8 229.97 60.65Q223.42 64.5 219.72 71.1Q216.02 77.7 216.02 86Q216.02 94.3 219.72 100.95Q223.42 107.6 229.97 111.4Q236.52 115.2 244.82 115.2Q249.02 115.2 253.47 113.95Q257.92 112.7 261.12 110.8L260.52 113V90.8L262.02 92.2H245.52Q244.12 92.2 243.12 91.2Q242.12 90.2 242.12 88.7Q242.12 87.2 243.12 86.25Q244.12 85.3 245.52 85.3H264.32Q265.82 85.3 266.77 86.3Q267.72 87.3 267.72 88.8V112.5Q267.72 113.5 267.22 114.25Q266.72 115 266.02 115.6Q261.52 118.5 256.07 120.25Q250.62 122 244.82 122ZM320.67 69.8Q322.17 69.8 323.12 70.8Q324.07 71.8 324.07 73.3V101.1Q324.07 111.1 318.47 116.4Q312.87 121.7 303.07 121.7Q293.37 121.7 287.82 116.4Q282.27 111.1 282.27 101.1V73.3Q282.27 71.8 283.22 70.8Q284.17 69.8 285.67 69.8Q287.17 69.8 288.12 70.8Q289.07 71.8 289.07 73.3V101.1Q289.07 108.1 292.77 111.75Q296.47 115.4 303.07 115.4Q309.87 115.4 313.57 111.75Q317.27 108.1 317.27 101.1V73.3Q317.27 71.8 318.22 70.8Q319.17 69.8 320.67 69.8ZM382.62 69.5Q384.22 69.5 385.17 70.45Q386.12 71.4 386.12 72.9V117.5Q386.12 119 385.12 120Q384.12 121 382.62 121Q381.12 121 380.17 120Q379.22 119 379.22 117.5V106.6L381.02 106.1Q381.02 108.7 379.52 111.45Q378.02 114.2 375.37 116.6Q372.72 119 369.12 120.5Q365.52 122 361.32 122Q354.52 122 349.17 118.5Q343.82 115 340.72 108.9Q337.62 102.8 337.62 95.1Q337.62 87.3 340.72 81.3Q343.82 75.3 349.17 71.85Q354.52 68.4 361.12 68.4Q365.42 68.4 369.17 69.9Q372.92 71.4 375.67 73.9Q378.42 76.4 379.97 79.55Q381.52 82.7 381.52 86L379.22 84.9V72.9Q379.22 71.5 380.17 70.5Q381.12 69.5 382.62 69.5ZM361.92 115.6Q367.12 115.6 371.12 112.95Q375.12 110.3 377.42 105.6Q379.72 100.9 379.72 95.1Q379.72 89.4 377.42 84.8Q375.12 80.2 371.12 77.5Q367.12 74.8 361.92 74.8Q356.92 74.8 352.87 77.4Q348.82 80 346.52 84.6Q344.22 89.2 344.22 95.1Q344.22 100.9 346.52 105.6Q348.82 110.3 352.82 112.95Q356.82 115.6 361.92 115.6ZM405.87 121Q404.37 121 403.42 120Q402.47 119 402.47 117.5V73.3Q402.47 71.8 403.42 70.8Q404.37 69.8 405.87 69.8Q407.37 69.8 408.32 70.8Q409.27 71.8 409.27 73.3V87.5L407.97 86.8Q408.27 83.4 409.77 80.2Q411.27 77 413.72 74.3Q416.17 71.6 419.52 70Q422.87 68.4 426.87 68.4Q428.87 68.4 430.62 69.3Q432.37 70.2 432.37 71.9Q432.37 73.7 431.42 74.6Q430.47 75.5 429.27 75.5Q428.27 75.5 427.17 74.95Q426.07 74.4 424.27 74.4Q421.57 74.4 418.92 75.95Q416.27 77.5 414.07 80.15Q411.87 82.8 410.57 86.15Q409.27 89.5 409.27 93V117.5Q409.27 119 408.27 120Q407.27 121 405.87 121ZM484.72 47Q486.32 47 487.27 48Q488.22 49 488.22 50.5V117.5Q488.22 119 487.22 120Q486.22 121 484.72 121Q483.22 121 482.27 120Q481.32 119 481.32 117.5V106.6L483.12 105.5Q483.12 108.2 481.62 111.1Q480.12 114 477.47 116.45Q474.82 118.9 471.22 120.45Q467.62 122 463.42 122Q456.72 122 451.32 118.5Q445.92 115 442.82 108.95Q439.72 102.9 439.72 95.2Q439.72 87.5 442.82 81.4Q445.92 75.3 451.27 71.85Q456.62 68.4 463.22 68.4Q467.42 68.4 471.12 69.9Q474.82 71.4 477.62 73.9Q480.42 76.4 482.02 79.55Q483.62 82.7 483.62 86L481.32 84.9V50.5Q481.32 49 482.27 48Q483.22 47 484.72 47ZM464.02 115.6Q469.32 115.6 473.27 112.95Q477.22 110.3 479.52 105.7Q481.82 101.1 481.82 95.2Q481.82 89.3 479.52 84.7Q477.22 80.1 473.22 77.45Q469.22 74.8 464.02 74.8Q459.02 74.8 454.97 77.45Q450.92 80.1 448.62 84.7Q446.32 89.3 446.32 95.2Q446.32 101 448.62 105.65Q450.92 110.3 454.97 112.95Q459.02 115.6 464.02 115.6ZM507.97 121Q506.47 121 505.52 120Q504.57 119 504.57 117.5V73.3Q504.57 71.8 505.52 70.8Q506.47 69.8 507.97 69.8Q509.47 69.8 510.42 70.8Q511.37 71.8 511.37 73.3V87.5L510.07 86.8Q510.37 83.4 511.87 80.2Q513.37 77 515.82 74.3Q518.27 71.6 521.62 70Q524.97 68.4 528.97 68.4Q530.97 68.4 532.72 69.3Q534.47 70.2 534.47 71.9Q534.47 73.7 533.52 74.6Q532.57 75.5 531.37 75.5Q530.37 75.5 529.27 74.95Q528.17 74.4 526.37 74.4Q523.67 74.4 521.02 75.95Q518.37 77.5 516.17 80.15Q513.97 82.8 512.67 86.15Q511.37 89.5 511.37 93V117.5Q511.37 119 510.37 120Q509.37 121 507.97 121ZM586.82 69.5Q588.42 69.5 589.37 70.45Q590.32 71.4 590.32 72.9V117.5Q590.32 119 589.32 120Q588.32 121 586.82 121Q585.32 121 584.37 120Q583.42 119 583.42 117.5V106.6L585.22 106.1Q585.22 108.7 583.72 111.45Q582.22 114.2 579.57 116.6Q576.92 119 573.32 120.5Q569.72 122 565.52 122Q558.72 122 553.37 118.5Q548.02 115 544.92 108.9Q541.82 102.8 541.82 95.1Q541.82 87.3 544.92 81.3Q548.02 75.3 553.37 71.85Q558.72 68.4 565.32 68.4Q569.62 68.4 573.37 69.9Q577.12 71.4 579.87 73.9Q582.62 76.4 584.17 79.55Q585.72 82.7 585.72 86L583.42 84.9V72.9Q583.42 71.5 584.37 70.5Q585.32 69.5 586.82 69.5ZM566.12 115.6Q571.32 115.6 575.32 112.95Q579.32 110.3 581.62 105.6Q583.92 100.9 583.92 95.1Q583.92 89.4 581.62 84.8Q579.32 80.2 575.32 77.5Q571.32 74.8 566.12 74.8Q561.12 74.8 557.07 77.4Q553.02 80 550.72 84.6Q548.42 89.2 548.42 95.1Q548.42 100.9 550.72 105.6Q553.02 110.3 557.02 112.95Q561.02 115.6 566.12 115.6ZM644.97 68.8Q646.47 68.8 647.42 69.8Q648.37 70.8 648.37 72.2V116.1Q648.37 124.3 645.17 129.85Q641.97 135.4 636.47 138.2Q630.97 141 624.07 141Q619.97 141 616.32 140.1Q612.67 139.2 610.37 137.8Q608.87 137.1 608.22 135.95Q607.57 134.8 608.07 133.5Q608.57 131.9 609.77 131.35Q610.97 130.8 612.27 131.4Q613.87 132.2 617.02 133.5Q620.17 134.8 624.17 134.8Q629.57 134.8 633.47 132.6Q637.37 130.4 639.47 126.25Q641.57 122.1 641.57 116.2V109.1L642.47 111.6Q640.97 114.7 638.22 117Q635.47 119.3 631.92 120.65Q628.37 122 624.37 122Q618.47 122 614.52 119.55Q610.57 117.1 608.62 112.8Q606.67 108.5 606.67 102.7V72.2Q606.67 70.8 607.62 69.8Q608.57 68.8 610.07 68.8Q611.57 68.8 612.52 69.8Q613.47 70.8 613.47 72.2V101.5Q613.47 108.3 616.52 111.95Q619.57 115.6 626.17 115.6Q630.37 115.6 633.82 113.7Q637.27 111.8 639.42 108.55Q641.57 105.3 641.57 101.5V72.2Q641.57 70.8 642.52 69.8Q643.47 68.8 644.97 68.8ZM672.32 117.5Q672.32 119 671.32 120Q670.32 121 668.82 121Q667.42 121 666.42 120Q665.42 119 665.42 117.5V50.5Q665.42 49 666.47 48Q667.52 47 668.92 47Q670.42 47 671.37 48Q672.32 49 672.32 50.5Z"
        />
      </defs>
      <path
        fill="#fff"
        d="M84.7178 3.46758c3.9101-2.15824 8.6543-2.15824 12.5644 0L163.09 39.7919c4.145 2.2877 6.718 6.6474 6.718 11.3814v71.6537c0 4.734-2.573 9.093-6.718 11.381l-65.8078 36.324c-3.9101 2.159-8.6543 2.159-12.5644 0l-65.8083-36.324c-4.1445-2.288-6.7178-6.647-6.7178-11.381V51.1733c0-4.734 2.5733-9.0937 6.7178-11.3814L84.7178 3.46758z"
      />
      <g strokeWidth=".8" strokeLinejoin="round">
        <path
          fill="#FF7BEF"
          stroke="#FF7BEF"
          d="M90.125 12l34.063 18.75L90.125 49.5 56.0625 30.75 90.125 12z"
        />
        <path
          fill="#FF55EA"
          stroke="#FF55EA"
          d="M56.0625 30.75L90.125 49.5 56.0625 68.25 22 49.5l34.0625-18.75zM124.187 30.75L158.25 49.5l-34.063 18.75L90.125 49.5l34.062-18.75z"
        />
        <path
          fill="#FF3FE6"
          stroke="#FF3FE6"
          d="M90.125 49.5l34.063 18.75L90.125 87 56.0625 68.25 90.125 49.5zM124.188 68.25L158.25 87V49.5l-34.062 18.75zM56.0625 68.25L22 49.5V87l34.0625-18.75z"
        />
        <path
          fill="#FF2BE6"
          stroke="#FF2BE6"
          d="M124.187 68.25L158.25 87l-34.063 18.75L90.125 87l34.062-18.75zM56.0625 68.25L90.125 87l-34.0625 18.75L22 87l34.0625-18.75z"
        />
        <path
          fill="#F01EDC"
          stroke="#F01EDC"
          d="M90.125 87l34.063 18.75-34.063 18.75-34.0625-18.75L90.125 87zM124.188 105.75l34.062 18.75V87l-34.062 18.75zM56.0625 105.75L22 87v37.5l34.0625-18.75z"
        />
        <path
          fill="#D818C4"
          stroke="#D818C4"
          d="M124.187 105.75l34.063 18.75-34.063 18.75-34.062-18.75 34.062-18.75zM56.0625 105.75L90.125 124.5l-34.0625 18.75L22 124.5l34.0625-18.75z"
        />
        <path
          fill="#B0158F"
          stroke="#B0158F"
          d="M90.125 124.5l34.063 18.75L90.125 162l-34.0625-18.75L90.125 124.5z"
        />
      </g>
      <path
        fill="url(#guardrayl-shade)"
        d="M90.125 12L158.25 49.5V124.5L90.125 162 22 124.5V49.5z"
      />
      <g transform="translate(0 2.5)">
        <g
          className="guardrayl-logo-outline"
          fill="#fff"
          stroke="#fff"
          strokeWidth="6"
          strokeLinejoin="round"
        >
          <use href="#guardrayl-word" />
        </g>
        <use className="guardrayl-logo-word" href="#guardrayl-word" fill="#3A0A33" />
      </g>
    </svg>
  );
}

interface CubeCell {
  fill: string;
  /** Half cells from the vertical axis of the cube: negative to the left, positive to the right. */
  column: number;
  /** Half cells from the top of the cube. */
  row: number;
  outline: string;
}

/** The diamonds of the cube, and the half diamonds at its sides, from top to bottom. */
export const CUBE_CELLS: readonly CubeCell[] = [
  {
    fill: "#FF7BEF",
    column: 0,
    row: 0,
    outline: "M90.125 12l34.063 18.75L90.125 49.5 56.0625 30.75 90.125 12z",
  },
  {
    fill: "#FF55EA",
    column: -1,
    row: 1,
    outline: "M56.0625 30.75L90.125 49.5 56.0625 68.25 22 49.5l34.0625-18.75z",
  },
  {
    fill: "#FF55EA",
    column: 1,
    row: 1,
    outline: "M124.187 30.75L158.25 49.5l-34.063 18.75L90.125 49.5l34.062-18.75z",
  },
  {
    fill: "#FF3FE6",
    column: 0,
    row: 2,
    outline: "M90.125 49.5l34.063 18.75L90.125 87 56.0625 68.25 90.125 49.5z",
  },
  {
    fill: "#FF3FE6",
    column: 2,
    row: 2,
    outline: "M124.188 68.25L158.25 87V49.5l-34.062 18.75z",
  },
  {
    fill: "#FF3FE6",
    column: -2,
    row: 2,
    outline: "M56.0625 68.25L22 49.5V87l34.0625-18.75z",
  },
  {
    fill: "#FF2BE6",
    column: 1,
    row: 3,
    outline: "M124.187 68.25L158.25 87l-34.063 18.75L90.125 87l34.062-18.75z",
  },
  {
    fill: "#FF2BE6",
    column: -1,
    row: 3,
    outline: "M56.0625 68.25L90.125 87l-34.0625 18.75L22 87l34.0625-18.75z",
  },
  {
    fill: "#F01EDC",
    column: 0,
    row: 4,
    outline: "M90.125 87l34.063 18.75-34.063 18.75-34.0625-18.75L90.125 87z",
  },
  {
    fill: "#F01EDC",
    column: 2,
    row: 4,
    outline: "M124.188 105.75l34.062 18.75V87l-34.062 18.75z",
  },
  {
    fill: "#F01EDC",
    column: -2,
    row: 4,
    outline: "M56.0625 105.75L22 87v37.5l34.0625-18.75z",
  },
  {
    fill: "#D818C4",
    column: 1,
    row: 5,
    outline: "M124.187 105.75l34.063 18.75-34.063 18.75-34.062-18.75 34.062-18.75z",
  },
  {
    fill: "#D818C4",
    column: -1,
    row: 5,
    outline: "M56.0625 105.75L90.125 124.5l-34.0625 18.75L22 124.5l34.0625-18.75z",
  },
  {
    fill: "#B0158F",
    column: 0,
    row: 6,
    outline: "M90.125 124.5l34.063 18.75L90.125 162l-34.0625-18.75L90.125 124.5z",
  },
];

/** The position in `CUBE_CELLS` of the cell that belongs to the top piece. */
export const TOP_CELL_INDEX = 0;

/** The light from above that shades the whole cube. */
export function CubeShade({ id }: { id: string }) {
  return (
    <linearGradient
      id={id}
      x1="0"
      y1="12"
      x2="0"
      y2="162"
      gradientUnits="userSpaceOnUse"
    >
      <stop offset="0" stopColor="#fff" stopOpacity=".22" />
      <stop offset=".45" stopColor="#fff" stopOpacity="0" />
      <stop offset="1" stopColor="#6B0A55" stopOpacity=".3" />
    </linearGradient>
  );
}

/** One cell with its share of the light, for a cell that is not in its place. */
export function ShadedCell({ cell, shadeId }: { cell: CubeCell; shadeId: string }) {
  return (
    <>
      <path
        fill={cell.fill}
        stroke={cell.fill}
        strokeWidth=".8"
        strokeLinejoin="round"
        d={cell.outline}
      />
      <path fill={`url(#${shadeId})`} d={cell.outline} />
    </>
  );
}

interface DisplacedCell {
  /** The position of the cell in `CUBE_CELLS`. */
  index: number;
  className: string;
  style: React.CSSProperties;
}

/**
 * Leaves 40 units free above the cube for the top piece to move into, and as
 * much below to keep the cube centred. The motion stays inside the view box, so
 * it does not depend on how a browser paints overflow under a CSS filter.
 */
export const SPLIT_VIEW_BOX = "6 -40 170 254";

/** The cube symbol without the wordmark. Decorative, so it is hidden from screen readers. */
export function GuardraylCubeMark({
  gradientId,
  className,
  outlined = false,
  hollow = false,
  splitTop = false,
  displacedCells = [],
}: {
  gradientId: string;
  className?: string;
  /** Draws the white hexagon of the full logo behind the cube. */
  outlined?: boolean;
  /** Leaves out the cells, so that only the hexagon of an outlined mark remains. */
  hollow?: boolean;
  /**
   * Draws the top tile and the border around it as a piece of its own, with the
   * class `guardrayl-cube-top-piece`, so that it can move apart from the rest.
   */
  splitTop?: boolean;
  /** Cells to draw on top of the cube with a style that moves them, leaving their places empty. */
  displacedCells?: readonly DisplacedCell[];
}) {
  const cellsInPlace = CUBE_CELLS.filter(
    (_, cellIndex) => !displacedCells.some(({ index }) => index === cellIndex),
  );
  const drawDisplacedCells = (cells: readonly DisplacedCell[]) =>
    cells.map(({ index, className: cellClassName, style }) => (
      <g key={index} className={cellClassName} style={style}>
        <ShadedCell cell={CUBE_CELLS[index]} shadeId={gradientId} />
      </g>
    ));

  const artwork = (
    <>
      {outlined && (
        <path
          fill="#fff"
          d="M84.7178 3.46758c3.9101-2.15824 8.6543-2.15824 12.5644 0L163.09 39.7919c4.145 2.2877 6.718 6.6474 6.718 11.3814v71.6537c0 4.734-2.573 9.093-6.718 11.381l-65.8078 36.324c-3.9101 2.159-8.6543 2.159-12.5644 0l-65.8083-36.324c-4.1445-2.288-6.7178-6.647-6.7178-11.381V51.1733c0-4.734 2.5733-9.0937 6.7178-11.3814L84.7178 3.46758z"
        />
      )}
      {!hollow && (
        <g strokeWidth=".8" strokeLinejoin="round">
          {cellsInPlace.map(({ fill, outline }) => (
            <path key={outline} fill={fill} stroke={fill} d={outline} />
          ))}
        </g>
      )}
      {!hollow && (
        <path
          fill={`url(#${gradientId})`}
          d="M90.125 12L158.25 49.5V124.5L90.125 162 22 124.5V49.5z"
        />
      )}
    </>
  );

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={splitTop ? SPLIT_VIEW_BOX : "6 0 170 174"}
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <CubeShade id={gradientId} />
        {splitTop && (
          <>
            {/* The cut follows the lower edges of the top tile, out past the border. */}
            <clipPath id={`${gradientId}-top`}>
              <path d="M-40 -22.1L90.125 49.5L220.25 -22.1z" />
            </clipPath>
            {/* Overlaps the top piece a little, so that no seam shows when they meet. */}
            <clipPath id={`${gradientId}-body`}>
              <path d="M-40 -22.7L90.125 48.9L220.25 -22.7V220H-40z" />
            </clipPath>
          </>
        )}
      </defs>
      {splitTop ? (
        <>
          <g clipPath={`url(#${gradientId}-body)`}>{artwork}</g>
          {drawDisplacedCells(displacedCells.filter(({ index }) => index !== TOP_CELL_INDEX))}
          <g className="guardrayl-cube-top-piece">
            <g clipPath={`url(#${gradientId}-top)`}>{artwork}</g>
            {drawDisplacedCells(displacedCells.filter(({ index }) => index === TOP_CELL_INDEX))}
          </g>
        </>
      ) : (
        <>
          {artwork}
          {drawDisplacedCells(displacedCells)}
        </>
      )}
    </svg>
  );
}
