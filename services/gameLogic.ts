import { BoardState, Move, Player } from '../types';

export const BOARD_SIZE = 15;

export const createEmptyBoard = (): BoardState => {
  return Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null));
};

export const isValidMove = (board: BoardState, row: number, col: number): boolean => {
  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return false;
  return board[row][col] === null;
};

export const checkWinner = (board: BoardState, lastMove: Move, player: Player): { winner: Player | null; line: Move[] | null } => {
  const { row, col } = lastMove;
  const directions = [
    [0, 1],  // Horizontal
    [1, 0],  // Vertical
    [1, 1],  // Diagonal \
    [1, -1], // Diagonal /
  ];

  for (const [dr, dc] of directions) {
    let count = 1;
    const line: Move[] = [{ row, col }];

    // Check forward
    for (let i = 1; i < 5; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === player) {
        count++;
        line.push({ row: r, col: c });
      } else {
        break;
      }
    }

    // Check backward
    for (let i = 1; i < 5; i++) {
      const r = row - dr * i;
      const c = col - dc * i;
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === player) {
        count++;
        line.push({ row: r, col: c });
      } else {
        break;
      }
    }

    if (count >= 5) {
      return { winner: player, line };
    }
  }

  return { winner: null, line: null };
};

export const checkDraw = (board: BoardState): boolean => {
  return board.every(row => row.every(cell => cell !== null));
};

// Move Analysis Result
interface MoveImpact {
  isWin: boolean;         // Creates 5
  createsOpen4: boolean;  // Creates 4 with 2 open ends (Guaranteed win next)
  createsDouble3: boolean;// Creates two simultaneous Open 3s
}

// Analyze a specific move for a specific player
const evaluateMove = (board: BoardState, row: number, col: number, player: Player): MoveImpact => {
  // Temporarily place stone
  board[row][col] = player;

  let isWin = false;
  let open4Count = 0;
  let open3Count = 0;

  const directions = [
    [0, 1], [1, 0], [1, 1], [1, -1]
  ];

  for (const [dr, dc] of directions) {
    let count = 1;
    
    // Scan forward
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === player) {
      count++;
      r += dr;
      c += dc;
    }
    const end1Open = r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === null;

    // Scan backward
    r = row - dr;
    c = col - dc;
    while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === player) {
      count++;
      r -= dr;
      c -= dc;
    }
    const end2Open = r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === null;

    if (count >= 5) {
      isWin = true;
    } else if (count === 4) {
      if (end1Open && end2Open) open4Count++;
    } else if (count === 3) {
      if (end1Open && end2Open) open3Count++;
    }
  }

  // Revert stone
  board[row][col] = null;

  return {
    isWin,
    createsOpen4: open4Count > 0,
    createsDouble3: open3Count >= 2
  };
};

export type CriticalMoveType = 'win' | 'blockWin' | 'winNext' | 'blockOpen4' | 'strategicDouble3' | 'blockDouble3';

export const findCriticalMove = (board: BoardState, player: Player): { move: Move, type: CriticalMoveType } | null => {
  const opponent: Player = player === 'black' ? 'white' : 'black';
  
  let winMove: Move | null = null;
  let blockWinMove: Move | null = null;
  let createOpen4Move: Move | null = null;
  let blockOpen4Move: Move | null = null;
  let createDouble3Move: Move | null = null;
  let blockDouble3Move: Move | null = null;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === null) {
        // 1. Analyze SELF moves
        const myStats = evaluateMove(board, r, c, player);
        if (myStats.isWin) return { move: { row: r, col: c }, type: 'win' };
        if (myStats.createsOpen4 && !createOpen4Move) createOpen4Move = { row: r, col: c };
        if (myStats.createsDouble3 && !createDouble3Move) createDouble3Move = { row: r, col: c };

        // 2. Analyze OPPONENT moves (to block)
        const oppStats = evaluateMove(board, r, c, opponent);
        if (oppStats.isWin && !blockWinMove) blockWinMove = { row: r, col: c };
        if (oppStats.createsOpen4 && !blockOpen4Move) blockOpen4Move = { row: r, col: c };
        if (oppStats.createsDouble3 && !blockDouble3Move) blockDouble3Move = { row: r, col: c };
      }
    }
  }

  // Priority Hierarchy:
  
  // 1. Win immediately
  if (winMove) return { move: winMove, type: 'win' };
  
  // 2. Block opponent winning immediately (Block 4)
  if (blockWinMove) return { move: blockWinMove, type: 'blockWin' };

  // 3. Create Open 4 (Guaranteed win next turn)
  if (createOpen4Move) return { move: createOpen4Move, type: 'winNext' };

  // 4. Block opponent Open 4 (Block Live 3) -> User Requested Priority
  // This prevents the opponent from creating an unstoppable Open 4.
  if (blockOpen4Move) return { move: blockOpen4Move, type: 'blockOpen4' };

  // 5. Create Double 3 (Strategic Win)
  if (createDouble3Move) return { move: createDouble3Move, type: 'strategicDouble3' };

  // 6. Block Double 3 (Prevent opponent from setting up a multi-threat)
  if (blockDouble3Move) return { move: blockDouble3Move, type: 'blockDouble3' };

  return null;
};