import React, { useState, useEffect } from "react";

// Premium pixel art representations for Chess pieces on a 16x16 grid
// '.' = Transparency
// '#' = Deep black border pixel
// 'W' = Primary body fill (White = Light ivory cream, Black = Dark slate/steel)
// 'S' = Shadow / secondary fill (White = Gold shadow / beige, Black = Deep obsidian / navy steel)
// 'A' = Theme Accent Highlight (recolors dynamically per theme!)
// 'G' = Custom Eye/Wand/Staff/Window Glow (Shimmers during animations)

const PIECE_MATRICES: { [key: string]: string[] } = {
  pawn_w: [
    "................",
    "......####......",
    ".....#WWSS#.....", // helmet top
    "....#WWSASS#....", // golden trim/accent shield
    "....#WSSSSS#....",
    ".....#WWSS#.....",
    "....###WW###....", // armor collar
    "...#WW##SSAA#...", // holding squire shield
    "..#WWWW##SSAA#..",
    "..#WSSSW#SSAA#..",
    "..#WSSSW##SS#...",
    "...#WWSW##SS#...",
    "....#WWWWWS#....", // small boots
    "....#WW##SS#....",
    "...######SS##...",
    "................"
  ],
  pawn_b: [
    "................",
    "......####......",
    ".....#WWWW#.....", // dark hood top
    "....#WWGSWW#....", // glowing magical apprentice eye inside hood
    "....#WGGGSW#....",
    "....#WWGSWW#....",
    ".....#WWWW#.....",
    "....##WWWW##....", // robes collar
    "...#WWSSSSWW#...",
    "..#WWSS##SSWW#..",
    "..#WWSS##SSWW#..",
    "...#WSSSSSSW#...",
    "....#WWWWWW#....",
    "....#WW##WW#....",
    "...##########...",
    "................"
  ],
  knight_w: [
    "................",
    ".....#####......",
    "...##WWWWW##....", // flowing visor horse mane
    "..#WWWWWSSSA#...", // mane with golden accent
    ".#WWWWWW##SSA#..",
    ".#WWWW##..#SS#..", // visor slot
    ".#WWWWSS..#WW#..",
    "..#WWWWW##WW#...", // snout
    "...##WWWWWW#....",
    "....#WWWWSS#....",
    "....#WWWWSS#....",
    "....#WWWWWSS#...",
    "....#WWWWWWSS#..",
    "....#WWWWWWSS#..",
    "....##########..",
    "................"
  ],
  knight_b: [
    "................",
    ".....#####......",
    "...##WWSSW##....", // skeletal dark stallion mane
    "..#WWSS#S..G#...", // glowing skull eyes
    ".#WWWW#S...G#...",
    ".#WSS#S....##...", // bone mouth shape
    ".#SS#S..........",
    "..#WWSS####.....",
    "...##WWWWWW#....", // vertebrae neck lines
    "....#WWWWSS#....",
    "....#W##WWSS#...",
    "....#W##WWSS#...",
    "....#WWWWWWSS#..",
    "....#WWWWWWSS#..",
    "....##########..",
    "................"
  ],
  bishop_w: [
    "................",
    "......###.......",
    ".....#GGG#......", // glowing crystal staff tip
    "......#S#.......",
    "......#W#...##..",
    ".....#WSW#.#WW#.", // holding staff with elegant robes
    "....#WWWWW##WW#.",
    "....#WWWWWW##W#.",
    "....#WWSASW##S#.",
    "....#WSSASW##S#.",
    "....#WSSASS##W#.",
    "....#WWSSSW##W#.",
    ".....#WSSW####..",
    ".....#WWWW#.....",
    "....########....",
    "................"
  ],
  bishop_b: [
    "................",
    "......###.......",
    ".....#GGG#......", // cracked amethyst shadow crystal staff tip
    ".....#.G.#......",
    "......#S#...##..",
    ".....#WGW#.#WW#.",
    "....#WGGGW##WW#.", // holding cracked dark rod
    "....#WWSWSW##W#.",
    "....#WSSASW##S#.",
    "....#WSSASW##S#.",
    "....#WSSWSW##S#.",
    "....#WWSSSW##S#.",
    ".....#WSSW####..",
    ".....#WWWW#.....",
    "....########....",
    "................"
  ],
  rook_w: [
    "................",
    "....###..###....", // solid battlements
    "....#W#..#W#....",
    "....######W#....",
    "....#WWSSWW#....",
    "....#WGGGSW#....", // lit cozy stone tower window
    "....#WGGGSW#....",
    "....#WWSSWW#....",
    "....#WWSSWW#....",
    "....#WWSSWW#....",
    "....#WWSSWW#....",
    "...#WWSSSSWW#...",
    "..#WWWWWWWWWW#..",
    ".##############.",
    "................"
  ],
  rook_b: [
    "................",
    "....###..###....", // crumbling dark fort battlements
    "....#W#..#.##...",
    "....##.###.#....",
    "....#WWSSWW#....",
    "....#WGGGSW#....", // purple hellfire belfry flame window
    "....#WG.GSW#....",
    "....#WWSSWW#....",
    "....#WWSSWW#....",
    "....#.WSSWW#....", // crumbling masonry brick crack
    "....#WWSSWW#....",
    "....#WWSSWW#....",
    "...#WWSSSSWW#...",
    "..#WWWWWWWWWW#..",
    ".##############.",
    "................"
  ],
  queen_w: [
    "......###.......", // royal tiara crown
    ".....#AAA#......",
    "......#W#.......",
    "....#######.....",
    "...#WWWWWAA#....", // draped royal golden trim collar
    "...#WWSASWW#....",
    "...#WWSSSWW#....",
    "....#WWSSW#.....",
    "....#WWSWW#.....",
    "....#WWWWWW#....",
    "...#WWSASSSW#...", // shimmering gold-lined white cape robes
    "..#WWSSSSSSSW#..",
    "..#WWSSSSSSSW#..",
    "..#WWWWWWWWWW#..",
    ".##############.",
    "................"
  ],
  queen_b: [
    "....##...##.....", // gothic horned crown
    "....#A#.#A#.....",
    "....#W#.#W#.....",
    "....#######.....",
    "...#WWWWWGG#....", // holding pulsing dark obsidian crystal orb
    "...#WWSASWG#....",
    "...#WWSSSWGG#...",
    "....#WWSSW#G#...",
    "....#WWSWW###...",
    "....#WWWWWW#....",
    "...#WWSASSSW#...", // tattered red-trimmed obsidian robes
    "..#WWSSSSSSSW#..",
    "..#WWSSSSSSSW#..",
    "..#WWWWWWWWWW#..",
    ".##############.",
    "................"
  ],
  king_w: [
    "......###.......", // stout golden state cross
    "......#A#.......",
    "....#######.....", // heavy thick golden crown
    "....#AAAAA#.....",
    "...#WWWWWWW#....",
    "...#WWWSWWWW#...", // stout royal beard highlights
    "...#WWSASWWW#...",
    "....#WWSSWW#....",
    "....#WWSWWW#....",
    "...#WWWSWWWW#...", // holding small active imperial orb
    "..#WWWSWSWWA#...",
    "..#WWSSSSSWA#...",
    "..#WWWWWWWWAA#..",
    "..#WWWWWWWWWW#..",
    ".##############.",
    "................"
  ],
  king_b: [
    "......###.......",
    ".....#A.A#......", // jagged dark iron crown
    "....#######.....",
    "....#WWWWW#.....",
    "...#WWWWWWW#....",
    "...#WWWSWWWW#...", // dark skull face shadows
    "...#WWSGSWWW#...",
    "....#WWSSWW#....",
    "....#WWSWWW#....",
    "...#WWWSWWWW#...", // heavy flared vampire high collar dark robes
    "..#WWWSWSWWWW#..",
    "..#WWSSSSSSSW#..",
    "..#WWWWWWWWWW#..",
    "..#WWWWWWWWWW#..",
    ".##############.",
    "................"
  ]
};

interface PixelPieceProps {
  type: "p" | "r" | "n" | "b" | "q" | "k" | string;
  color: "w" | "b";
  size?: number;
  className?: string;
  accentColor?: string;
  isSelected?: boolean;
}

export const PixelPiece: React.FC<PixelPieceProps> = ({
  type,
  color,
  size = 48,
  className = "",
  accentColor,
  isSelected = false
}) => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    // Organically unique offset so they bob slightly out-of-sync
    const delay = Math.random() * 120;
    let intervalId: any;
    const timeoutId = setTimeout(() => {
      intervalId = setInterval(() => {
        setFrame(f => (f === 0 ? 1 : 0));
      }, 600);
    }, delay);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  const pieceKey = (() => {
    switch (type.toLowerCase()) {
      case "p":
        return "pawn";
      case "r":
        return "rook";
      case "n":
        return "knight";
      case "b":
        return "bishop";
      case "q":
        return "queen";
      case "k":
        return "king";
      default:
        return "pawn";
    }
  })();

  const matrixKey = `${pieceKey}_${color}`;
  const matrix = PIECE_MATRICES[matrixKey] || PIECE_MATRICES["pawn_w"];

  // Color mappings
  const colorsW = {
    "#": "#000000",                  // Outline
    "W": "#fdfbf7",                  // Light ivory cream
    "S": "#d1c9b4",                  // Soft beige / gold shadow
    "A": accentColor || "#F1C40F",   // Custom theme accent
    "G": frame === 1 ? "#fff380" : "#ffd700", // Shimmering magic glow elements
  };

  const colorsB = {
    "#": "#000000",                  // Outline
    "W": "#475569",                  // Slate steel dark
    "S": "#181f29",                  // Deep obsidian shadows
    "A": accentColor || "#38bdf8",   // Custom theme accent
    "G": frame === 1 ? "#ff5c8a" : "#c084fc", // Glowing eyes / curse shimmers
  };

  const colorPalette = color === "w" ? colorsW : colorsB;

  const cells: React.ReactNode[] = [];
  matrix.forEach((row, rIdx) => {
    for (let cIdx = 0; cIdx < row.length; cIdx++) {
      const char = row[cIdx];
      if (char !== ".") {
        const hex = colorPalette[char as keyof typeof colorPalette] || "#000";
        cells.push(
          <rect
            key={`${rIdx}-${cIdx}`}
            x={cIdx}
            y={rIdx}
            width={1}
            height={1}
            fill={hex}
            shapeRendering="crispEdges"
          />
        );
      }
    }
  });

  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      className={`select-none cursor-grab active:cursor-grabbing ${className}`}
      style={{
        imageRendering: "pixelated",
        overflow: "visible"
      }}
    >
      {/* 8-bit Glowing Selector Disk underneath feet */}
      {isSelected && (
        <g className="animate-pulse">
          <rect x={3} y={14} width={10} height={1.2} fill={accentColor || "#F1C40F"} shapeRendering="crispEdges" opacity={0.5} />
          <rect x={4} y={13} width={8} height={1} fill={accentColor || "#F1C40F"} shapeRendering="crispEdges" opacity={0.3} />
          <rect x={5} y={15} width={6} height={1} fill={accentColor || "#F1C40F"} shapeRendering="crispEdges" opacity={0.7} />
        </g>
      )}

      {/* Piece character structure that bobs/lifts dynamically */}
      <g
        style={{
          transform: `translateY(${isSelected ? -3.5 : (frame === 1 ? -1 : 0)}px)`,
          transition: "transform 0.1s ease-out"
        }}
      >
        {cells}
      </g>
    </svg>
  );
};

// 4-Frame pixelated procedural shatter explosion component
export const ShatterExplosion: React.FC<{
  type: string;
  color: "w" | "b";
  size?: number;
  accentColor?: string;
}> = ({ type, color, size = 44, accentColor }) => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrame(f => {
        if (f >= 3) {
          clearInterval(timer);
          return 3;
        }
        return f + 1;
      });
    }, 100);
    return () => clearInterval(timer);
  }, []);

  const pieceKey = (() => {
    switch (type.toLowerCase()) {
      case "p": return "pawn";
      case "r": return "rook";
      case "n": return "knight";
      case "b": return "bishop";
      case "q": return "queen";
      case "k": return "king";
      default: return "pawn";
    }
  })();

  const matrixKey = `${pieceKey}_${color}`;
  const matrix = PIECE_MATRICES[matrixKey] || PIECE_MATRICES["pawn_w"];

  const colorsW = {
    "#": "#000000",
    "W": "#fdfbf7",
    "S": "#d1c9b4",
    "A": accentColor || "#F1C40F",
    "G": "#bee3db",
  };

  const colorsB = {
    "#": "#000000",
    "W": "#475569",
    "S": "#181f29",
    "A": accentColor || "#38bdf8",
    "G": "#e0aaff",
  };

  const colorPalette = color === "w" ? colorsW : colorsB;
  const cells: React.ReactNode[] = [];

  const opacity = Math.max(0, 1 - frame * 0.25);

  matrix.forEach((row, rIdx) => {
    for (let cIdx = 0; cIdx < row.length; cIdx++) {
      const char = row[cIdx];
      if (char !== ".") {
        const hex = colorPalette[char as keyof typeof colorPalette] || "#000";
        
        // calculate center vector
        const dx = cIdx - 7.5;
        const dy = rIdx - 7.5;
        
        // compute scatter multipliers using sinusoids for pixel blast vectors
        const scatterX = dx * frame * 0.5 + (Math.sin(rIdx * 12 + cIdx) * frame * 0.4);
        const scatterY = dy * frame * 0.5 + (Math.cos(cIdx * 12 + rIdx) * frame * 0.4) + (frame * frame * 0.25); // gravity term

        cells.push(
          <rect
            key={`${rIdx}-${cIdx}`}
            x={cIdx + scatterX}
            y={rIdx + scatterY}
            width={1}
            height={1}
            fill={hex}
            opacity={opacity}
            shapeRendering="crispEdges"
          />
        );
      }
    }
  });

  return (
    <svg
      viewBox="-4 -4 24 24"
      width={size}
      height={size}
      className="absolute select-none pointer-events-none z-30 overflow-visible"
      style={{ imageRendering: "pixelated" }}
    >
      {cells}
    </svg>
  );
};
