import React, { useState, useEffect } from 'react';
import { OKR, KeyResult } from '../types';
import { PlusIcon, TrashIcon, CheckIcon, MicrophoneIcon, ArrowPathIcon, XMarkIcon } from './icons';
import { speak } from '../utils/speech';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

type Cadence = 'quarterly' | 'half-yearly' | 'annually';

interface OkrManagerProps {
    okrs: OKR[];
    setOkrs: (okrs: OKR[]) => void;
}

const GlassPanel: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <div className={`bg-gray-900/40 backdrop-blur-2xl border border-white/10 rounded-xl shadow-lg p-6 ${className}`}>
        {children}
    </div>
);

const CadenceBadge: React.FC<{ cadence: Cadence }> = ({ cadence }) => {
    const styles = {
        quarterly: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
        'half-yearly': 'bg-sky-500/20 text-sky-300 border-sky-500/30',
        annually: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    };
    return (
        <span className={`px-2 py-1 text-xs font-semibold rounded-full border ${styles[cadence]}`}>
            {cadence.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
        </span>
    );
};

export const OkrManager: React.FC<OkrManagerProps> = ({ okrs, setOkrs }) => {
    const [newObjective, setNewObjective] = useState('');
    const [newKeyResults, setNewKeyResults] = useState<string[]>(['']);
    const [newCadence, setNewCadence] = useState<Cadence>('quarterly');
    const [listeningField, setListeningField] = useState<string | null>(null);
    const [isConfirming, setIsConfirming] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    
    const {
        isListening,
        transcript,
        error: speechError,
        startListening,
        stopListening,
        hasRecognitionSupport,
    } = useSpeechRecognition();

    useEffect(() => {
        if (transcript && listeningField) {
            if (listeningField === 'objective') {
                setNewObjective(transcript);
            } else if (listeningField.startsWith('kr-')) {
                const index = parseInt(listeningField.split('-')[1], 10);
                handleKeyResultChange(index, transcript);
            }
            setListeningField(null); // Reset after transcript is processed
        }
    }, [transcript]);

    const handleToggleListening = (field: string) => {
        if (isListening) {
            stopListening();
            setListeningField(null);
        } else {
            setListeningField(field);
            if (field === 'objective') {
                speak("Listening for the objective.");
            } else if (field.startsWith('kr-')) {
                const index = parseInt(field.split('-')[1], 10);
                speak(`Listening for key result number ${index + 1}.`);
            }
            startListening();
        }
    };
    
    const handleAddOkrSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newObjective.trim() || newKeyResults.every(kr => !kr.trim())) return;
        setIsConfirming(true);
    };

    const handleConfirmSave = () => {
        setIsSaving(true);
        const now = new Date().toISOString();

        const newOkr: OKR = {
            id: `okr-${Date.now()}`,
            objective: newObjective.trim(),
            keyResults: newKeyResults
                .filter(kr => kr.trim() !== '')
                .map((kr, index) => ({
                    id: `kr-${Date.now()}-${index}`,
                    text: kr.trim(),
                    completed: false,
                    createdAt: now,
                    updatedAt: now,
                })),
            cadence: newCadence,
            createdAt: now,
            updatedAt: now,
        };
        
        setTimeout(() => {
            setOkrs([...okrs, newOkr]);
            setNewObjective('');
            setNewKeyResults(['']);
            setNewCadence('quarterly');
            setIsSaving(false);
            setIsConfirming(false);
        }, 1000);
    };

    const handleDeleteOkr = (okrId: string) => {
        setOkrs(okrs.filter(okr => okr.id !== okrId));
    };

    const handleToggleKeyResult = (okrId: string, krId: string) => {
        const now = new Date().toISOString();
        setOkrs(okrs.map(okr => {
            if (okr.id === okrId) {
                return {
                    ...okr,
                    updatedAt: now,
                    keyResults: okr.keyResults.map(kr =>
                        kr.id === krId ? { ...kr, completed: !kr.completed, updatedAt: now } : kr
                    )
                };
            }
            return okr;
        }));
    };

    const handleAddKeyResultField = () => {
        setNewKeyResults([...newKeyResults, '']);
    };

    const handleKeyResultChange = (index: number, value: string) => {
        const updatedKrs = [...newKeyResults];
        updatedKrs[index] = value;
        setNewKeyResults(updatedKrs);
    };

    const getOkrProgress = (okr: OKR) => {
        if (okr.keyResults.length === 0) return 0;
        const completedCount = okr.keyResults.filter(kr => kr.completed).length;
        return Math.round((completedCount / okr.keyResults.length) * 100);
    };

    return (
        <div className="space-y-6">
            <GlassPanel>
                <h2 className="text-xl font-semibold mb-4 text-white">Add New OKR</h2>
                {speechError && <div className="mb-4 p-3 bg-red-500/20 text-red-300 border border-red-500/30 rounded-lg">{speechError}</div>}
                <form onSubmit={handleAddOkrSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-200 mb-2">Objective</label>
                        <div className="relative">
                            <input
                                type="text"
                                value={newObjective}
                                onChange={(e) => setNewObjective(e.target.value)}
                                placeholder="What's your main objective?"
                                className="w-full p-3 pr-12 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400"
                            />
                            {hasRecognitionSupport && (
                                <button
                                    type="button"
                                    onClick={() => handleToggleListening('objective')}
                                    className={`absolute top-1/2 right-3 -translate-y-1/2 p-2 rounded-full transition-colors ${isListening && listeningField === 'objective' ? 'bg-red-500/50 text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'}`}
                                    aria-label="Use voice for objective"
                                >
                                    <MicrophoneIcon className={`h-5 w-5 ${isListening && listeningField === 'objective' ? 'animate-pulse' : ''}`} />
                                </button>
                            )}
                        </div>
                    </div>

                    <div>
                         <label className="block text-sm font-medium text-gray-200 mb-2">Cadence</label>
                         <div className="flex gap-2">
                             {(['quarterly', 'half-yearly', 'annually'] as Cadence[]).map(cad => (
                                <button
                                    key={cad}
                                    type="button"
                                    onClick={() => setNewCadence(cad)}
                                    className={`px-3 py-1.5 text-sm rounded-md transition-colors border ${
                                        newCadence === cad 
                                        ? 'bg-indigo-500/80 border-indigo-500 text-white' 
                                        : 'bg-white/5 border-white/20 hover:bg-white/10 text-gray-300'
                                    }`}
                                >
                                    {cad.charAt(0).toUpperCase() + cad.slice(1).replace('-',' ')}
                                </button>
                             ))}
                         </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-200 mb-2">Key Results</label>
                        {newKeyResults.map((kr, index) => (
                             <div key={index} className="relative mb-2">
                                <input
                                    type="text"
                                    value={kr}
                                    onChange={(e) => handleKeyResultChange(index, e.target.value)}
                                    placeholder={`Key result ${index + 1}`}
                                    className="w-full p-2 pr-12 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:ring-1 focus:ring-indigo-400"
                                />
                                {hasRecognitionSupport && (
                                    <button
                                        type="button"
                                        onClick={() => handleToggleListening(`kr-${index}`)}
                                        className={`absolute top-1/2 right-3 -translate-y-1/2 p-1.5 rounded-full transition-colors ${isListening && listeningField === `kr-${index}` ? 'bg-red-500/50 text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'}`}
                                        aria-label={`Use voice for key result ${index + 1}`}
                                    >
                                        <MicrophoneIcon className={`h-4 w-4 ${isListening && listeningField === `kr-${index}` ? 'animate-pulse' : ''}`} />
                                    </button>
                                )}
                            </div>
                        ))}
                        <button type="button" onClick={handleAddKeyResultField} className="text-indigo-400 hover:text-indigo-300 text-sm font-medium">+ Add another key result</button>
                    </div>
                    <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold rounded-lg hover:brightness-110 disabled:opacity-50 transition-all"
                        disabled={!newObjective.trim()}
                    >
                        <PlusIcon className="h-5 w-5" />
                        Add OKR
                    </button>
                </form>
            </GlassPanel>

            <GlassPanel>
                <h2 className="text-xl font-semibold mb-4 text-white">Current OKRs</h2>
                {okrs.length > 0 ? (
                    <div className="space-y-4">
                        {okrs.map(okr => (
                            <div key={okr.id} className="bg-black/20 p-4 rounded-lg">
                                <div className="flex justify-between items-start gap-4">
                                    <div className="flex-grow">
                                        <h3 className="text-lg font-semibold text-gray-100">{okr.objective}</h3>
                                        <div className="mt-2"><CadenceBadge cadence={okr.cadence} /></div>
                                    </div>
                                    <button onClick={() => handleDeleteOkr(okr.id)} className="text-gray-500 hover:text-red-400 flex-shrink-0">
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                </div>
                                <div className="mt-3">
                                    <div className="flex justify-between items-center text-sm mb-1">
                                        <span className="text-gray-300">Progress</span>
                                        <span className="font-semibold text-white">{getOkrProgress(okr)}%</span>
                                    </div>
                                    <div className="w-full bg-black/30 rounded-full h-2 overflow-hidden relative">
                                        <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full shimmer-bar" style={{ width: `${getOkrProgress(okr)}%` }}></div>
                                    </div>
                                </div>
                                <ul className="mt-4 space-y-2">
                                    {okr.keyResults.map(kr => (
                                        <li key={kr.id} className="flex items-center gap-3 text-gray-200">
                                            <button
                                                onClick={() => handleToggleKeyResult(okr.id, kr.id)}
                                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                                                    kr.completed ? 'bg-green-500 border-green-500' : 'border-gray-500 hover:border-green-400'
                                                }`}
                                            >
                                                {kr.completed && <CheckIcon className="w-3 h-3 text-white" />}
                                            </button>
                                            <span className={kr.completed ? 'line-through text-gray-400' : ''}>{kr.text}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-gray-300 py-4">No OKRs defined yet. Set your first objective!</p>
                )}
            </GlassPanel>

            {isConfirming && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in-up">
                    <div className="bg-gray-800/80 backdrop-blur-lg border border-white/20 rounded-xl shadow-lg p-6 w-full max-w-lg m-4">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-semibold text-white">Confirm New OKR</h2>
                            <button onClick={() => setIsConfirming(false)} className="text-gray-400 hover:text-white" disabled={isSaving}>
                                <XMarkIcon className="h-6 w-6" />
                            </button>
                        </div>
                        <div className="space-y-4">
                             <div>
                                <h3 className="text-sm font-medium text-gray-300">CADENCE</h3>
                                <div className="mt-1"><CadenceBadge cadence={newCadence} /></div>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-300">OBJECTIVE</h3>
                                <p className="text-white mt-1 p-2 bg-black/20 rounded-md">{newObjective}</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-300">KEY RESULTS</h3>
                                <ul className="list-disc list-inside mt-1 space-y-1 text-white p-2 bg-black/20 rounded-md">
                                    {newKeyResults.filter(kr => kr.trim()).map((kr, i) => <li key={i}>{kr}</li>)}
                                </ul>
                            </div>
                        </div>
                         <div className="mt-6 flex justify-end gap-3">
                            <button onClick={() => setIsConfirming(false)} className="px-4 py-2 bg-black/20 text-gray-300 rounded-lg hover:bg-black/40" disabled={isSaving}>
                                Cancel
                            </button>
                            <button onClick={handleConfirmSave} className="px-4 py-2 w-36 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold rounded-lg hover:brightness-110 flex items-center justify-center" disabled={isSaving}>
                                {isSaving ? (
                                    <ArrowPathIcon className="h-5 w-5 animate-spin" />
                                ) : (
                                    'Confirm & Save'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};
