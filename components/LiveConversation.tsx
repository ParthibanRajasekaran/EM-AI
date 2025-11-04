import React, { useState, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { decode, decodeAudioData, createPcmBlob } from '../utils/audio';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const LiveConversation: React.FC = () => {
    const [isSessionActive, setIsSessionActive] = useState(false);
    const [transcripts, setTranscripts] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
    const [statusText, setStatusText] = useState('Ready to start conversation.');

    const sessionPromiseRef = useRef<ReturnType<typeof ai.live.connect> | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const nextStartTimeRef = useRef(0);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    
    let currentInputTranscription = '';
    let currentOutputTranscription = '';

    const startSession = async () => {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                alert("Your browser does not support the MediaDevices API.");
                return;
            }
            setStatusText('Requesting microphone permissions...');
            streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });

            setIsSessionActive(true);
            setStatusText('Connecting to Live API...');
            setTranscripts([]);

            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            nextStartTimeRef.current = 0;

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setStatusText('Connection open. Start speaking.');
                        const source = inputAudioContextRef.current!.createMediaStreamSource(streamRef.current!);
                        scriptProcessorRef.current = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createPcmBlob(inputData);
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        
                        source.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        if (message.serverContent?.outputTranscription) {
                            const text = message.serverContent.outputTranscription.text;
                            currentOutputTranscription += text;
                        } else if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            currentInputTranscription += text;
                        }

                        if (message.serverContent?.turnComplete) {
                            const fullInput = currentInputTranscription;
                            const fullOutput = currentOutputTranscription;
                            if (fullInput) setTranscripts(prev => [...prev, {role: 'user', text: fullInput}]);
                            if (fullOutput) setTranscripts(prev => [...prev, {role: 'model', text: fullOutput}]);
                            currentInputTranscription = '';
                            currentOutputTranscription = '';
                        }
                        
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
                        if (base64Audio) {
                            const outputAudioContext = outputAudioContextRef.current!;
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContext.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
                            const source = outputAudioContext.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputAudioContext.destination);
                            source.addEventListener('ended', () => sourcesRef.current.delete(source));
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            sourcesRef.current.add(source);
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Live API error:', e);
                        setStatusText('An error occurred. Please try again.');
                        endSession();
                    },
                    onclose: () => {
                        setStatusText('Connection closed.');
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                },
            });

        } catch (err) {
            console.error("Failed to start session:", err);
            setStatusText('Failed to start session. Check permissions and console.');
            setIsSessionActive(false);
        }
    };

    const endSession = () => {
        sessionPromiseRef.current?.then((session) => session.close());
        
        streamRef.current?.getTracks().forEach(track => track.stop());
        scriptProcessorRef.current?.disconnect();
        inputAudioContextRef.current?.close();
        outputAudioContextRef.current?.close();

        setIsSessionActive(false);
        setStatusText('Ready to start conversation.');
    };
    
    const GlassPanel: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
        <div className={`bg-black/25 backdrop-blur-xl border border-white/20 rounded-xl shadow-lg p-6 ${className}`}>
            {children}
        </div>
    );
    
    return (
        <GlassPanel className="space-y-4">
             <h2 className="text-xl font-semibold text-white">Live Conversation</h2>
             <div className="flex gap-4">
                <button
                    onClick={startSession}
                    disabled={isSessionActive}
                    className="px-4 py-2 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600 disabled:bg-gray-500/50"
                >
                    Start Conversation
                </button>
                <button
                    onClick={endSession}
                    disabled={!isSessionActive}
                    className="px-4 py-2 bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600 disabled:bg-gray-500/50"
                >
                    End Conversation
                </button>
             </div>
             <div className="bg-black/20 p-4 rounded-lg min-h-[40vh] flex flex-col">
                <p className="text-sm text-gray-300 mb-2">{statusText}</p>
                <div className="flex-grow overflow-y-auto space-y-2">
                    {transcripts.map((t, i) => (
                        <p key={i} className={t.role === 'user' ? 'text-indigo-300' : 'text-gray-100'}>
                            <span className="font-bold">{t.role === 'user' ? 'You: ' : 'EM-AI: '}</span>
                            {t.text}
                        </p>
                    ))}
                </div>
             </div>
        </GlassPanel>
    );
};
