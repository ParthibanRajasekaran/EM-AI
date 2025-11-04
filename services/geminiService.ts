// Fix: Added full content for the Gemini service file, implementing all required AI functionalities.
import { GoogleGenAI, Type, Chat, Tool } from '@google/genai';
import type { OKR, Task } from '../types';
import { TaskStatus } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const planDayWithAI = async (rawText: string, okrs: OKR[]): Promise<Task[]> => {
    const okrContext = okrs.length > 0
        ? `Consider these Objectives and Key Results (OKRs) when planning: ${JSON.stringify(okrs.map(o => ({ objective: o.objective, keyResults: o.keyResults.map(kr => kr.text) })))}`
        : "There are no OKRs defined yet.";

    const prompt = `
        Based on the following brain dump, create a structured list of tasks for the day.
        Prioritize them, estimate effort (S, M, L), and link them to relevant OKRs if possible.
        Today is ${new Date().toDateString()}.
        ${okrContext}

        Brain dump:
        ---
        ${rawText}
        ---
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        text: { type: Type.STRING, description: 'The specific, actionable task description.' },
                        priority: { type: Type.INTEGER, description: 'A number from 1 (high) to 3 (low).' },
                        effort: { type: Type.STRING, description: 'An effort estimation: "S", "M", or "L".' },
                        linkedOkrId: { type: Type.STRING, description: 'The ID of the linked OKR, if any. Otherwise, null.' },
                    },
                    required: ['text', 'priority', 'effort']
                }
            },
        },
    });

    const parsedTasks = JSON.parse(response.text.trim());

    return parsedTasks.map((task: any, index: number) => ({
        ...task,
        id: `task-${Date.now()}-${index}`,
        status: TaskStatus.TODO,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    }));
};

export const startChat = (tools: Tool[]): Chat => {
    return ai.chats.create({
        model: 'gemini-2.5-pro',
        config: {
            tools: tools,
            systemInstruction: `You are EM-AI, an expert Engineering Manager assistant.
            You help users manage their daily tasks and long-term OKRs.
            Be concise and helpful. When asked to perform an action (like adding a task), confirm what you've done.`
        },
    });
};

export const generateWeeklySummary = async (
    tasks: Task[], 
    okrs: OKR[]
): Promise<string> => {
    const prompt = `
        Analyze the past week's performance based on the provided tasks and OKRs.
        Provide a concise summary covering:
        1.  Key accomplishments (completed tasks).
        2.  Progress towards OKRs (based on linked tasks).
        3.  Areas for improvement or focus for next week.
        4.  Productivity insights (e.g., effort distribution).

        Data:
        ---
        Tasks: ${JSON.stringify(tasks)}
        ---
        OKRs: ${JSON.stringify(okrs)}
        ---
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
    });
    
    return response.text;
};

// Fix: Added generateImage function for the ImageGenerator component.
export const generateImage = async (prompt: string, aspectRatio: '1:1' | '16:9' | '9:16' | '4:3' | '3:4'): Promise<string> => {
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: aspectRatio,
        },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
        return response.generatedImages[0].image.imageBytes;
    }

    throw new Error("Image generation failed to produce an image.");
};

// Fix: Added transcribeAudio function for the AudioTranscriber component.
export const transcribeAudio = async (base64Audio: string, mimeType: string): Promise<string> => {
    const audioPart = {
        inlineData: {
            data: base64Audio,
            mimeType: mimeType,
        },
    };
    const textPart = {
        text: "Transcribe the following audio. If there is no speech, return an empty string.",
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts: [textPart, audioPart] },
    });

    return response.text;
};
