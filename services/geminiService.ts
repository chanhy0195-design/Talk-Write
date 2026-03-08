
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { SYSTEM_INSTRUCTION_PROCESSOR, SYSTEM_INSTRUCTION_CHAT } from "../constants";

export class GeminiService {
  private ai: GoogleGenAI;
  private apiKey: string | undefined;

  constructor() {
    this.apiKey = process.env.API_KEY;
    if (this.apiKey) {
      this.ai = new GoogleGenAI({ apiKey: this.apiKey });
    } else {
      console.error("API_KEY not found in environment variables");
      // Fallback or error handling logic should go here
      this.ai = new GoogleGenAI({ apiKey: '' }); 
    }
  }

  // Generate a title for the content
  async generateTitle(content: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate a title for the provided content.
STRICT RULES:
1. The title MUST be in the SAME language as the content.
2. The title should be natural and attractive (engaging), but NOT overly exaggerated (avoid clickbait style).
3. Do NOT use quotation marks.
4. Output ONLY the title text.

Content:
"""${content.substring(0, 10000)}"""`,
      });
      return (response.text || "").trim().replace(/^"|"$/g, '');
    } catch (error) {
      console.error("Error generating title:", error);
      return "";
    }
  }

  // Process raw text/transcript into a draft
  async processDraft(transcript: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: transcript,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_PROCESSOR,
        }
      });
      return response.text || "";
    } catch (error) {
      console.error("Error processing draft:", error);
      return transcript; // Fallback to original
    }
  }

  // Process uploaded file (Audio/Video)
  async processMedia(base64Data: string, mimeType: string): Promise<string> {
    try {
      // Use standard Flash model for multimodal uploads
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview', 
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            { text: "Generate a full, detailed transcript of this media in its ORIGINAL language (e.g. if Chinese, output Chinese). Strictly follow the system instructions to preserve all details and do not summarize." }
          ]
        },
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_PROCESSOR
        }
      });
      return response.text || "";
    } catch (error) {
      console.error("Error processing media:", error);
      throw error;
    }
  }

  // Chat with the editor
  async chatWithCopilot(currentContext: string, userMessage: string, history: any[] = []): Promise<string> {
    try {
      const chat = this.ai.chats.create({
        model: 'gemini-3-flash-preview',
        config: {
          systemInstruction: `${SYSTEM_INSTRUCTION_CHAT}\nCurrent Document Context:\n"""${currentContext}"""`
        },
        history: history
      });
      
      const response = await chat.sendMessage({ message: userMessage });
      return response.text || "";
    } catch (error) {
      console.error("Error in chat:", error);
      return "Sorry, I'm having a glitch moment.";
    }
  }

  // Live API Connection helper
  async connectLive(
    onOpen: () => void,
    onMessage: (msg: LiveServerMessage) => void,
    onError: (e: ErrorEvent) => void,
    onClose: (e: CloseEvent) => void
  ) {
    return this.ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-12-2025',
      callbacks: {
        onopen: onOpen,
        onmessage: onMessage,
        onerror: onError,
        onclose: onClose,
      },
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {}, // Correctly enable input transcription with empty object
        systemInstruction: "You are a passive listener. Do not speak. Just acknowledge.", // We mainly want input transcription
      }
    });
  }
}

export const geminiService = new GeminiService();
