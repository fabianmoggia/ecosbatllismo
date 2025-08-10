import { ChatMessage } from './types';

export const getBotResponse = async (history: ChatMessage[], systemInstruction: string): Promise<string> => {
  try {
    const response = await fetch('/api/gemini', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ history, systemInstruction }),
    });

    const resBody = await response.json();

    if (!response.ok) {
      throw new Error(resBody.error || `Error del servidor: ${response.status}`);
    }

    if (!resBody.text) {
        throw new Error("El servidor devolvió una respuesta vacía.");
    }
    return resBody.text;
  } catch (error) {
    console.error("Error al obtener la respuesta del bot:", error);
    if (error instanceof Error) {
        throw new Error(error.message);
    }
    throw new Error("Ocurrió un error desconocido al comunicarse con el servidor.");
  }
};
