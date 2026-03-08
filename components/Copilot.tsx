
import React, { useState, useEffect } from 'react';
import { Send, Sparkles, AlertCircle } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { ChatMessage } from '../types';

interface CopilotProps {
  currentContent: string;
  selectedText: string;
  onProposeChanges: (suggestedContent: string) => void;
}

export const Copilot: React.FC<CopilotProps> = ({ currentContent, selectedText, onProposeChanges }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Hi! I\'m your candy-coated editor. What are we fixing?' }
  ]);
  const [loading, setLoading] = useState(false);

  // Reaction to selection
  useEffect(() => {
    if (selectedText) {
      setMessages(prev => [...prev, { role: 'model', text: `Targeting: "${selectedText.substring(0, 20)}..."\nSweet selection! What's the plan?` }]);
    }
  }, [selectedText]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    // Build context with clear separation
    let context = '';
    if (selectedText) {
      context = `TARGET SELECTION:
${selectedText}

FULL DOCUMENT:
${currentContent}

INSTRUCTION: 
The user wants to modify ONLY the "TARGET SELECTION" text. 
1. Identify where this selection fits in the full document.
2. Apply the user's request strictly to that segment.
3. Return the FULL DOCUMENT with the update.
4. Do NOT change any other text outside the selection unless explicitly instructed to.`;
    } else {
      context = `FULL DOCUMENT:
${currentContent}`;
    }

    try {
      const rawResponse = await geminiService.chatWithCopilot(context, userMsg);
      
      let parsed;
      try {
        const cleanJson = rawResponse.replace(/```json/g, '').replace(/```/g, '').trim();
        parsed = JSON.parse(cleanJson);
      } catch (e) {
        console.warn("Failed to parse JSON from Copilot", e);
        parsed = { response: rawResponse, suggested_content: null };
      }

      setMessages(prev => [...prev, { role: 'model', text: parsed.response }]);

      if (parsed.suggested_content) {
        onProposeChanges(parsed.suggested_content);
      }

    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "Brain freeze! (Error)" }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-80 bg-[#f0f9ff] flex flex-col border-l-4 border-black h-full z-20">
      {/* Header */}
      <div className="bg-[#754AFF] p-4 border-b-4 border-black text-white">
        <div className="flex items-center gap-2">
          <Sparkles className="text-[#FFF201]" fill="#FFF201" />
          <h2 className="font-black text-xl italic tracking-wider">COPILOT</h2>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
             <div className={`max-w-[90%] p-3 border-2 border-black brutal-shadow-sm font-medium text-sm whitespace-pre-wrap rounded-2xl ${msg.role === 'user' ? 'bg-black text-white rounded-br-none' : 'bg-white rounded-bl-none text-black'}`}>
               {msg.text}
             </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
             <div className="bg-[#FFF201] p-3 border-2 border-black brutal-shadow-sm animate-pulse rounded-2xl rounded-bl-none">
               Mixing flavors...
             </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t-4 border-black bg-white">
        {selectedText && (
           <div className="mb-2 text-xs font-bold text-[#754AFF] truncate flex items-center gap-1">
             <AlertCircle size={12} />
             Targeting selection
           </div>
        )}
        <div className="flex gap-2">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 border-2 border-black p-2 outline-none font-bold text-sm focus:bg-gray-50 placeholder:font-normal rounded-xl"
            placeholder="Type command..."
          />
          <button 
            onClick={handleSend}
            disabled={loading}
            className="bg-[#BEF705] text-black p-2 border-2 border-black hover:bg-[#a4d604] active:translate-y-1 transition-all rounded-xl shadow-[2px_2px_0px_0px_black] active:shadow-none"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
