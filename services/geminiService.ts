import { GoogleGenAI } from "@google/genai";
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
        case 'win': return "Winning Move!";
        case 'blockWin': return "Blocking opponent's win.";
        case 'winNext': return "Creating unstoppable 4.";
        case 'blockOpen4': return "Blocking opponent's Open 4.";
        case 'blockDouble4': return "Blocking dangerous Double 4!";
        case 'block43': return "Blocking opponent's 4-3 threat.";
        case 'blockDouble3': return "Preventing Double 3 attack.";
        case 'strategicDouble3': return "Attacking with Double 3.";
        default: return "Strategic move.";
    }
};

export const getBestMove = async (board: BoardState, currentPlayer: Player): Promise<AIResponse | null> => {
    // 1. Fast Path: Check for critical moves (Win, Block, Tactics) locally
    const critical = findCriticalMove(board, currentPlayer);
    if (critical) {
        return {
            row: critical.move.row,
            col: critical.move.col,
            reasoning: getReasoningForType(critical.type)
        };
    }

    // 2. Slow Path: Ask Gemini for strategic moves
    const ai = getAiClient();
    if (!ai) return null;

    // Create a visual text representation of the board which is token-efficient
    // X = Black, O = White, . = Empty
    const boardStr = board.map(row => 
        row.map(cell => {
            if (cell === 'black') return 'X';
            if (cell === 'white') return 'O';
            return '.';
        }).join('')
    ).join('\n');

    const playerSymbol = currentPlayer === 'black' ? 'X' : 'O';
    const opponentSymbol = currentPlayer === 'black' ? 'O' : 'X';

    const prompt = `
You are a Grandmaster Gomoku (Five-in-a-Row) AI. 
Board Size: 15x15.
Current Board (X=Black, O=White, .=Empty):
${boardStr}

You are playing as '${playerSymbol}'. Opponent is '${opponentSymbol}'.
Objective: Connect 5 stones in a row, column, or diagonal.

Task: Analyze the board and provide the coordinates for your next best move.
Prioritize:
1. Expanding your own potential lines (Open 3s).
2. Blocking opponent's potential growth.
3. Controlling the center.

Respond with valid JSON only: { "row": number, "col": number, "reasoning": "string" }.
Row/Col are 0-indexed (0-14). Reasoning max 5 words.
`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json"
            }
        });

        const text = response.text;
        if (!text) return null;

        // Clean up potential markdown formatting
        const cleanText = text.replace(/```json|```/g, '').trim();
        const result = JSON.parse(cleanText) as AIResponse;
        
        // Client-side validation
        if (result.row < 0 || result.row >= 15 || result.col < 0 || result.col >= 15) {
             console.warn("AI returned out-of-bounds move.");
             return null;
        }
        if (board[result.row][result.col] !== null) {
             console.warn("AI attempted move on occupied cell.");
             return null;
        }

        return result;

    } catch (error) {
        console.error("Error getting AI move:", error);
        return null;
    }
};