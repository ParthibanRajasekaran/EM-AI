import React, { useState, useEffect, useRef } from 'react';
import { Chat, GenerateContentResponse, FunctionDeclaration, Tool, Type, Part } from '@google/genai';
import { startChat } from '../services/geminiService';
import { PaperAirplaneIcon, SparklesIcon } from './icons';
import { Task, OKR, TaskStatus } from '../types';

interface Message {
    role: 'user' | 'model';
    text: string;
}

interface ChatBotProps {
    tasks: Task[];
    setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
    okrs: OKR[];
    setOkrs: React.Dispatch<React.SetStateAction<OKR[]>>;
}

const GlassPanel: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <div className={`bg-gray-900/40 backdrop-blur-2xl border border-white/10 rounded-xl shadow-lg p-6 ${className}`}>
        {children}
    </div>
);

export const ChatBot: React.FC<ChatBotProps> = ({ tasks, setTasks, okrs, setOkrs }) => {
    const [chat, setChat] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    
    // Define tools
    const tools: Tool[] = [{
        functionDeclarations: [
            {
                name: "getTasks",
                description: "Get the list of the user's current daily tasks.",
                parameters: { type: Type.OBJECT, properties: {} }
            },
            {
                name: "getOkrs",
                description: "Get the list of the user's current Objectives and Key Results (OKRs).",
                parameters: { type: Type.OBJECT, properties: {} }
            },
            {
                name: "addTask",
                description: "Add a new task to the user's daily plan.",
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        text: { type: Type.STRING, description: "The description of the task." },
                        priority: { type: Type.INTEGER, description: "Priority from 1 (high) to 3 (low). Defaults to 2." },
                        effort: { type: Type.STRING, description: "Estimated effort: 'S', 'M', or 'L'. Defaults to 'M'." },
                    },
                    required: ["text"],
                },
            },
            {
                name: "addOkr",
                description: "Add a new OKR for the user.",
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        objective: { type: Type.STRING, description: "The main objective." },
                        keyResults: { type: Type.ARRAY, items: { type: Type.STRING }, description: "A list of key results to measure the objective." },
                    },
                    required: ["objective", "keyResults"],
                },
            },
        ],
    }];

    useEffect(() => {
        setChat(startChat(tools));
        setMessages([{ role: 'model', text: "Hello! I can now help you manage your tasks and OKRs. What would you like to do?" }]);
    }, []);
    
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userInput.trim() || !chat || isLoading) return;

        const userMessage: Message = { role: 'user', text: userInput };
        setMessages(prev => [...prev, userMessage]);
        const messageToSend = userInput;
        setUserInput('');
        setIsLoading(true);

        try {
            let response: GenerateContentResponse = await chat.sendMessage({ message: messageToSend });

            while(response.functionCalls) {
                const functionCalls = response.functionCalls;
                const functionResponseParts: Part[] = [];

                for(const call of functionCalls) {
                    console.log(`Executing tool: ${call.name}`, call.args);
                    let result: any;
                    switch (call.name) {
                        case "getTasks":
                            result = tasks;
                            break;
                        case "getOkrs":
                            result = okrs;
                            break;
                        case "addTask":
                            const { text, priority = 2, effort = 'M' } = call.args as { text: string; priority?: number; effort?: 'S'|'M'|'L' };
                            const now = new Date().toISOString();
                            const newTask: Task = {
                                id: `task-${Date.now()}`,
                                text,
                                priority,
                                effort: effort as 'S'|'M'|'L',
                                status: TaskStatus.TODO,
                                createdAt: now,
                                updatedAt: now,
                            };
                            setTasks(prev => [...prev, newTask]);
                            result = { success: true, task: newTask };
                            break;
                        case "addOkr":
                            const { objective, keyResults } = call.args as { objective: string; keyResults: string[] };
                            const nowOkr = new Date().toISOString();
                            const newOkr: OKR = {
                                id: `okr-${Date.now()}`,
                                objective,
                                keyResults: (keyResults as string[]).map((krText, i) => ({
                                    id: `kr-${Date.now()}-${i}`,
                                    text: krText,
                                    completed: false,
                                    createdAt: nowOkr,
                                    updatedAt: nowOkr,
                                })),
                                cadence: 'quarterly', // Default cadence for chatbot creation
                                createdAt: nowOkr,
                                updatedAt: nowOkr,
                            };
                            setOkrs(prev => [...prev, newOkr]);
                            result = { success: true, okr: newOkr };
                            break;
                        default:
                            result = { error: "Unknown function" };
                    }
                    functionResponseParts.push({
                        functionResponse: {
                            name: call.name,
                            response: result,
                        }
                    });
                }
                
                response = await chat.sendMessage({ message: functionResponseParts });
            }

            setMessages(prev => [...prev, { role: 'model', text: response.text }]);

        } catch (error) {
            console.error("Error sending message:", error);
            setMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error. Please try again." }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <GlassPanel className="flex flex-col h-[75vh]">
            <h2 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                <SparklesIcon className="h-6 w-6 text-indigo-400" />
                Chat with EM-AI
            </h2>
            <div className="flex-grow overflow-y-auto pr-4 space-y-4 mb-4" style={{ scrollbarWidth: 'thin' }}>
                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-chat-message-in`}>
                        <div className={`max-w-lg px-4 py-2 rounded-2xl ${msg.role === 'user' ? 'bg-indigo-500 text-white rounded-br-none' : 'bg-black/30 text-gray-200 rounded-bl-none'}`}>
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                    </div>
                ))}
                {isLoading && (
                     <div className="flex justify-start animate-chat-message-in">
                        <div className="max-w-lg px-4 py-2 rounded-2xl bg-black/30 text-gray-200 rounded-bl-none">
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 bg-indigo-400 rounded-full animate-pulse"></span>
                                <span className="h-2 w-2 bg-indigo-400 rounded-full animate-pulse [animation-delay:0.2s]"></span>
                                <span className="h-2 w-2 bg-indigo-400 rounded-full animate-pulse [animation-delay:0.4s]"></span>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    placeholder="Ask me anything or give me a command..."
                    className="flex-grow p-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400"
                    disabled={isLoading}
                />
                <button
                    type="submit"
                    disabled={isLoading || !userInput.trim()}
                    className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold rounded-lg hover:brightness-110 disabled:opacity-50 flex items-center justify-center transition-transform"
                >
                    <PaperAirplaneIcon className="h-5 w-5" />
                </button>
            </form>
        </GlassPanel>
    );
};