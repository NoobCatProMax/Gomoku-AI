import { GoogleGenAI, Type } from "@google/genai";
import { BoardState, Player, AIResponse } from "../types";
import { findCriticalMove, CriticalMoveType } from "./gameLogic";

const getAiClient = () => {
    if (!process.env.API_KEY) {
        console.error("API_KEY is missing.");
        return null;
    }
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
}

const getReasoningForType = (type: CriticalMoveType): string => {
    switch (type) {
        case 'win': return "Taking the win!";
        case 'blockWin': return "Blocking opponent's winning move.";
        case 'winNext': return "Setting up an unstoppable 4 (Open 4).";
        case 'blockOpen4': return "Blocking opponent's Live 3 (Dangerous!).";
        case 'strategicDouble3': return "Creating a Double-3 attack.";
        case 'blockDouble3': return "Preventing opponent's Double-3 setup.";
        default: return "Strategic move.";
    }
};

export const getBestMove = async (board: BoardState, currentPlayer: Player): Promise<AIResponse | null> => {
    // 1. Fast Path: Check for critical moves (Win, Block, Tactics) locally
    // This logic is now advanced enough to handle Open 4s and Double 3s instantly.
    const critical = findCriticalMove(board, currentPlayer);
    if (critical) {
        return {
            row: critical.move.row,
            col: critical.move.col,
            reasoning: getReasoningForType(critical.type)
        };
    }

    // 2. Slow Path: Ask Gemini for strategic moves in neutral positions
    const ai = getAiClient();
    if (!ai) return null;

    // Convert board to a simplified numeric format for the prompt
    // 0 = empty, 1 = black, 2 = white
    const numericBoard = board.map(row => 
        row.map(cell => {
            if (cell === 'black') return 1;
            if (cell === 'white') return 2;
            return 0;
        })
    );

    const playerNum = currentPlayer === 'black' ? 1 : 2;
    const opponentNum = currentPlayer === 'black' ? 2 : 1;

    const prompt = `
      You are a Grandmaster Gomoku (Five-in-a-Row) AI. 
      Board Size: 15x15.
      Current Board State (JSON array of arrays): 
      ${JSON.stringify(numericBoard)}
      
      You are playing as Player ${playerNum} (${currentPlayer}).
      Opponent is Player ${opponentNum}.
      
      0 represents an empty cell.
      1 represents Black.
      2 represents White.
      
      The local tactical engine has already checked for immediate wins and blocks.
      Your job is positional play:
      1. Expand your territory.
      2. Create 'Live 2' or 'Live 3' shapes that can grow.
      3. Block opponent's developing lines before they become dangerous.
      
      Provide your move coordinates (row index 0-14, column index 0-14).
      Also provide a very short reason for your move (max 10 words).
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        row: { type: Type.INTEGER, description: "Row index (0-14)" },
                        col: { type: Type.INTEGER, description: "Column index (0-14)" },
                        reasoning: { type: Type.STRING, description: "Short strategic reasoning" },
                    },
                    required: ["row", "col", "reasoning"],
                }
            }
        });

        const text = response.text;
        if (!text) return null;

        const result = JSON.parse(text) as AIResponse;
        
        // Basic client-side validation
        if (board[result.row][result.col] !== null) {
             console.warn("AI attempted invalid move.");
        }

        return result;

    } catch (error) {
        console.error("Error getting AI move:", error);
        return null;
    }
};