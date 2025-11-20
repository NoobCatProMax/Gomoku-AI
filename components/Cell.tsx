import React from 'react';
import { Player } from '../types';

interface CellProps {
  row: number;
  col: number;
  value: Player | null;
  isLastMove: boolean;
  isWinningCell: boolean;
  onClick: () => void;
  disabled: boolean;
}

const Cell: React.FC<CellProps> = ({ row, col, value, isLastMove, isWinningCell, onClick, disabled }) => {
  
  // Determine grid line visibility based on position
  const isTop = row === 0;
  const isBottom = row === 14;
  const isLeft = col === 0;
  const isRight = col === 14;

  // Center dot positions (standard Gomoku board points)
  const isStarPoint = 
    (row === 3 && col === 3) || (row === 3 && col === 11) ||
    (row === 7 && col === 7) ||
    (row === 11 && col === 3) || (row === 11 && col === 11);

  return (
    <div 
      className="relative flex items-center justify-center w-full h-full cursor-pointer select-none"
      onClick={!disabled ? onClick : undefined}
      style={{ aspectRatio: '1/1' }}
    >
      {/* Grid Lines - Using absolute divs to create the intersection look perfectly */}
      {/* Horizontal Line */}
      <div className={`absolute bg-stone-800 h-[1px] w-full ${isLeft ? 'left-1/2 w-1/2' : ''} ${isRight ? 'right-1/2 w-1/2' : ''} z-0`} />
      {/* Vertical Line */}
      <div className={`absolute bg-stone-800 w-[1px] h-full ${isTop ? 'top-1/2 h-1/2' : ''} ${isBottom ? 'bottom-1/2 h-1/2' : ''} z-0`} />

      {/* Star Point Dot */}
      {isStarPoint && (
        <div className="absolute w-[15%] h-[15%] bg-stone-800 rounded-full z-0" />
      )}

      {/* Stone */}
      {value && (
        <div 
          className={`
            relative z-10 w-[90%] h-[90%] rounded-full shadow-md transition-all duration-300 transform scale-100
            ${value === 'black' 
              ? 'bg-gradient-to-br from-gray-800 to-black ring-1 ring-black/20' 
              : 'bg-gradient-to-br from-white to-gray-200 ring-1 ring-black/10'
            }
            ${isLastMove ? 'ring-2 ring-red-500 ring-offset-1' : ''}
            ${isWinningCell ? 'animate-pulse ring-4 ring-green-500 ring-offset-2' : ''}
          `}
        >
          {/* Shiny reflection for realism */}
          <div className={`absolute top-[15%] left-[15%] w-[25%] h-[25%] rounded-full bg-white opacity-${value === 'black' ? '20' : '60'}`} />
        </div>
      )}
      
      {/* Hover effect for empty cells */}
      {!value && !disabled && (
        <div className="absolute z-20 w-[40%] h-[40%] rounded-full bg-black/20 opacity-0 hover:opacity-100 transition-opacity" />
      )}
    </div>
  );
};

export default React.memo(Cell);