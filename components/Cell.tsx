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

const Cell: React.FC<CellProps> = ({ value, isLastMove, isWinningCell, onClick, disabled }) => {
  return (
    <div 
      className="relative flex items-center justify-center w-full h-full cursor-pointer select-none"
      onClick={!disabled ? onClick : undefined}
      style={{ aspectRatio: '1/1' }}
    >
      {/* Note: Grid lines and star points are now rendered in the parent Board component via SVG for better quality */}

      {/* Stone */}
      {value && (
        <div 
          className={`
            relative z-10 w-[88%] h-[88%] rounded-full shadow-[2px_2px_4px_rgba(0,0,0,0.4)] transition-all duration-300 transform scale-100
            ${value === 'black' 
              ? 'bg-gradient-to-br from-gray-800 to-black ring-0' 
              : 'bg-gradient-to-br from-white to-gray-200 ring-1 ring-black/5'
            }
            ${isLastMove ? 'ring-2 ring-red-500 ring-offset-0' : ''}
            ${isWinningCell ? 'animate-pulse ring-4 ring-green-500 ring-offset-1' : ''}
          `}
        >
          {/* Shiny reflection for realism */}
          <div className={`absolute top-[15%] left-[15%] w-[25%] h-[25%] rounded-full bg-white opacity-${value === 'black' ? '20' : '70'}`} />
        </div>
      )}
      
      {/* Hover effect for empty cells - shows ghost stone */}
      {!value && !disabled && (
        <div className="absolute z-20 w-[60%] h-[60%] rounded-full bg-black/10 opacity-0 hover:opacity-100 transition-opacity duration-200" />
      )}
    </div>
  );
};

export default React.memo(Cell);