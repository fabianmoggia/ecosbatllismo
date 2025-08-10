import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, GenerateContentResponse } from '@google/genai';
import type { ChatMessage } from '../types';

interface RequestBody {
    history: ChatMessage[];
    systemInstruction: string;
}

const GEMINI_MODEL_NAME = "gemini-2.5-flash";

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    if (!process.env.API_KEY) {
        console.error("API_KEY environment variable is not set.");
        return res.status(500).json({ error: "Error de configuración del servidor: falta la clave API." });
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    try {
        const { history, systemInstruction } = req.body as RequestBody;

        if (!history || !Array.isArray(history) || !systemInstruction) {
            return res.status(400).json({ error: 'El cuerpo de la solicitud debe contener un historial de mensajes y una instrucción del sistema.' });
        }
        
        // The first message is the bot's static greeting. The actual conversation history for the AI starts after it.
        const conversationHistory = history.length > 0 && history[0].sender === 'bot'
            ? history.slice(1)
            : history;

        // Transform the frontend's message format to the Gemini API's format
        const contents = conversationHistory.map(msg => ({
            role: msg.sender === 'user' ? 'user' : 'model',
            parts: [{ text: msg.text }],
        }));

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: GEMINI_MODEL_NAME,
            contents: contents,
            config: {
                systemInstruction: systemInstruction,
            },
        });
        
        const text = response.text;
        
        return res.status(200).json({ text });

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        const errorMessage = error instanceof Error ? error.message : "Ocurrió un error desconocido";
        return res.status(500).json({ error: `Error interno del servidor: ${errorMessage}` });
    }
}
