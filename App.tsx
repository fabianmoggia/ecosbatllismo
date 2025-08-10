import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CharacterProfile, ChatMessage } from './types';
import { HISTORICAL_CHARACTERS } from './constants';
import { CharacterSelector } from './components/CharacterSelector';
import { ChatWindow } from './components/ChatWindow';
import { ErrorDisplay } from './components/ErrorDisplay';
import { getBotResponse } from './services/geminiService';

const App: React.FC = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterProfile | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectCharacter = useCallback((character: CharacterProfile) => {
    setSelectedCharacter(character);
    setIsLoading(false);
    setError(null);
    setChatMessages([{
      id: Date.now().toString(),
      sender: 'bot',
      text: character.initialGreeting,
      characterId: character.id,
      timestamp: Date.now(),
    }]);
  }, []);

  const handleSendMessage = useCallback(async (messageText: string) => {
    if (!selectedCharacter || !messageText.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: messageText,
      timestamp: Date.now(),
    };
    
    const newMessages = [...chatMessages, userMessage];
    setChatMessages(newMessages);
    setIsLoading(true);
    setError(null);

    try {
      const botResponseText = await getBotResponse(newMessages, selectedCharacter.systemInstruction);
      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: botResponseText,
        characterId: selectedCharacter.id,
        timestamp: Date.now(),
      };
      setChatMessages(prevMessages => [...prevMessages, botMessage]);
    } catch (e) {
      console.error("Error sending message:", e);
      const errorMessageText = e instanceof Error ? e.message : "Error desconocido al comunicarse con el personaje.";
      setError(`Error al enviar el mensaje: ${errorMessageText}.`);
      const systemErrorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'system',
        text: `No se pudo obtener respuesta del personaje. ${errorMessageText}`,
        timestamp: Date.now(),
      };
      setChatMessages(prevMessages => [...prevMessages, systemErrorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedCharacter, chatMessages]);
  
  return (
    <div className="flex flex-col h-screen bg-stone-100 text-stone-800">
      <header className="bg-sky-700 text-white p-4 shadow-md">
        <h1 className="text-2xl font-bold text-center">Ecos del Batllismo: Uruguay 1903-1933</h1>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-1/4 bg-stone-200 p-4 overflow-y-auto custom-scrollbar shadow-lg">
          <h2 className="text-xl font-semibold mb-4 text-sky-800">Elige un Personaje</h2>
          <CharacterSelector
            characters={HISTORICAL_CHARACTERS}
            onSelectCharacter={handleSelectCharacter}
            selectedCharacterId={selectedCharacter?.id}
          />
        </aside>

        <main className="flex-1 flex flex-col p-4 bg-white">
          {selectedCharacter ? (
            <ChatWindow
              messages={chatMessages}
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              currentCharacterName={selectedCharacter.nameForDisplay}
              avatarSeed={selectedCharacter.avatarSeed}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-xl text-stone-500">Selecciona un personaje para comenzar a dialogar.</p>
            </div>
          )}
          {error && <ErrorDisplay message={error} onClose={() => setError(null)} />}
        </main>
      </div>
       <footer className="bg-sky-700 text-white p-2 text-center text-sm">
        <p>&copy; {new Date().getFullYear()} Ecos del Batllismo. Una aplicación educativa.</p>
      </footer>
    </div>
  );
};

export default App;
