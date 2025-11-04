import React, { useState, useRef } from 'react';
import { transcribeAudio } from '../services/geminiService';
import { ArrowPathIcon, MicrophoneIcon } from './icons';
import { blobToBase64 } from '../utils/audio';

export const AudioTranscriber: React.FC = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [transcribedText, setTranscribedText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    const startRecording = async () => {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                alert("Your browser does not support the MediaDevices API.");
                return;
            }
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };
            mediaRecorderRef.current.onstop = handleTranscription;
            audioChunksRef.current = [];
            mediaRecorderRef.current.start();
            setIsRecording(true);
            setTranscribedText('');
            setError(null);
        } catch (err) {
            console.error("Error starting recording:", err);
            setError("Could not start recording. Please check microphone permissions.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            setIsLoading(true);
            // Get the tracks and stop them to turn off the mic indicator
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
        }
    };

    const handleTranscription = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (audioBlob.size === 0) {
            setIsLoading(false);
            return;
        };
        
        try {
            const base64Audio = await blobToBase64(audioBlob);
            const transcription = await transcribeAudio(base64Audio, audioBlob.type);
            setTranscribedText(transcription);
        } catch (err) {
            console.error(err);
            setError("Failed to transcribe audio. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };
    
    const GlassPanel: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
        <div className={`bg-black/25 backdrop-blur-xl border border-white/20 rounded-xl shadow-lg p-6 ${className}`}>
            {children}
        </div>
    );

    return (
        <GlassPanel className="space-y-6">
            <h2 className="text-xl font-semibold text-white">Audio Transcription</h2>
            <div className="flex flex-col items-center gap-4">
                <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`p-6 rounded-full transition-all duration-300 ${isRecording ? 'bg-red-500/80 animate-pulse' : 'bg-indigo-500'}`}
                >
                    <MicrophoneIcon className="h-10 w-10 text-white" />
                </button>
                <p className="text-gray-200">{isRecording ? 'Recording...' : (isLoading ? 'Transcribing...' : 'Tap to start recording')}</p>
            </div>
            
            {error && <p className="text-center text-red-400">{error}</p>}

            <div className="bg-black/20 p-4 rounded-lg min-h-[200px]">
                <h3 className="text-sm font-semibold text-gray-200 mb-2">Transcription:</h3>
                {isLoading && !transcribedText ? (
                    <div className="flex justify-center items-center h-full">
                        <ArrowPathIcon className="h-6 w-6 text-gray-300 animate-spin" />
                    </div>
                ) : (
                    <p className="text-gray-100 whitespace-pre-wrap leading-relaxed">{transcribedText || 'Your transcribed text will appear here.'}</p>
                )}
            </div>
        </GlassPanel>
    );
};