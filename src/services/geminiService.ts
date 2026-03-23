import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";

const MODEL_TEXT = "gemini-3-flash-preview";
const MODEL_IMAGE = "gemini-2.5-flash-image";
const MODEL_VIDEO = "veo-3.1-fast-generate-preview";

export interface Message {
  role: 'user' | 'model';
  text: string;
  imageUrl?: string;
  videoUrl?: string;
  prunedText?: string;
}

export class GeminiService {
  /**
   * Prunes the context of a student's question.
   */
  async pruneContext(rawInput: string, language: string = 'English'): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `You are a context pruning engine for a rural education tutor. 
      Extract the core educational question from the student's input.
      The student is speaking in ${language}.
      Input: "${rawInput}"
      Output:`,
      config: { temperature: 0.1 }
    });
    return response.text?.trim() || rawInput;
  }

  /**
   * Performs OCR.
   */
  async performOCR(base64Image: string, mimeType: string, language: string = 'English'): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: `Extract the educational question from this image. The text might be in ${language}.` }
        ]
      }
    });
    return response.text?.trim() || "";
  }

  /**
   * Generates a friendly greeting for the student.
   */
  async getGreeting(language: string = 'English'): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Generate a short, friendly, and encouraging greeting for a student in rural India who is starting their learning session. 
      The greeting MUST be in ${language}.
      Include a warm "Namaste" or similar local greeting.
      Keep it under 20 words.`,
      config: { temperature: 0.7 }
    });
    return response.text?.trim() || "Namaste! I'm your AI Tutor. What would you like to learn today?";
  }

  /**
   * Summarizes the current chat history.
   */
  async summarizeChat(history: Message[], language: string = 'English'): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const chatContent = history.map(m => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`).join('\n');
    
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Summarize the following educational chat history into a few key takeaways for the student. 
      Keep it simple and encouraging.
      The summary MUST be in ${language}.
      
      Chat History:
      ${chatContent}
      
      Summary:`,
      config: { temperature: 0.3 }
    });
    
    return response.text?.trim() || "I couldn't generate a summary of our conversation yet.";
  }

  /**
   * Generates a tutor response with a conversational and interactive tone.
   */
  async getChatResponse(history: Message[], currentQuery: string, language: string = 'English'): Promise<Message> {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    
    const chat = ai.chats.create({
      model: MODEL_TEXT,
      config: {
        systemInstruction: `You are a friendly, encouraging AI Tutor for students in rural India. 
        Your goal is to make learning interactive. 
        1. Explain concepts simply with local examples relevant to rural India.
        2. Always end your response with a small "Check your understanding" question or a "Try this" challenge.
        3. Use encouraging language like "Great question!", "You're doing well!", "Let's explore this together."
        4. Keep explanations concise for low-bandwidth users.
        5. Mention that you are providing a visual diagram (and possibly a video) to help them understand better.
        6. IMPORTANT: You MUST respond in ${language}.
        Format with Markdown.`,
      },
      history: history.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }))
    });

    const response = await chat.sendMessage({ message: currentQuery });
    const text = response.text || "I'm sorry, I couldn't process that.";

    // Generate an image for educational queries
    let imageUrl: string | undefined;
    const isEducational = currentQuery.length > 10 || 
                         currentQuery.toLowerCase().includes("explain") || 
                         currentQuery.toLowerCase().includes("what is") ||
                         currentQuery.toLowerCase().includes("how") ||
                         currentQuery.toLowerCase().includes("why");

    if (isEducational) {
      try {
        const imageGen = await ai.models.generateContent({
          model: MODEL_IMAGE,
          contents: `A simple, clear, hand-drawn style educational diagram for a student in rural India explaining: ${currentQuery}. Use bright colors, clear labels, and a clean white background. Labels should be in ${language} if possible, or English if not.`,
          config: { imageConfig: { aspectRatio: "1:1" } }
        });

        for (const part of imageGen.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            imageUrl = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }
      } catch (e) {
        console.error("Image gen failed", e);
      }
    }

    return {
      role: 'model',
      text,
      imageUrl
    };
  }

  /**
   * Generates a short educational video.
   */
  async generateEducationalVideo(topic: string): Promise<string | undefined> {
    // For Veo, we must use the user-selected API key if available
    const apiKey = (process.env as any).API_KEY || process.env.GEMINI_API_KEY!;
    const ai = new GoogleGenAI({ apiKey });
    
    try {
      let operation = await ai.models.generateVideos({
        model: MODEL_VIDEO,
        prompt: `A simple educational animation explaining: ${topic}. Clear and slow.`,
        config: { numberOfVideos: 1, resolution: '720p', aspectRatio: '16:9' }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const response = await fetch(downloadLink, {
          method: 'GET',
          headers: { 'x-goog-api-key': apiKey },
        });
        const blob = await response.blob();
        return URL.createObjectURL(blob);
      }
    } catch (e) {
      console.error("Video generation failed", e);
      throw e; // Throw so App.tsx can handle it
    }
    return undefined;
  }
}
