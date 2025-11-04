import React, { useState, useEffect } from 'react';
import { OKR, Task, DailyLog, TaskStatus } from './types';
import { DailyPlanner } from './components/DailyPlanner';
import { OkrManager } from './components/OkrManager';
import { WeeklySummary } from './components/WeeklySummary';
import { ChatBot } from './components/ChatBot';
import { VoiceAssistant } from './components/VoiceAssistant';
import { DocumentTextIcon, SignalIcon, ChatBubbleLeftRightIcon, LightBulbIcon } from './components/icons';

// A custom hook for persisting state to localStorage
function useLocalStorage<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
    const [storedValue, setStoredValue] = useState<T>(() => {
        try {
            const item = window.localStorage.getItem(key);
            return item ? JSON.parse(item) : initialValue;
        } catch (error) {
            console.error(error);
            return initialValue;
        }
    });

    const setValue: React.Dispatch<React.SetStateAction<T>> = (value) => {
        try {
            const valueToStore = value instanceof Function ? value(storedValue) : value;
            setStoredValue(valueToStore);
            window.localStorage.setItem(key, JSON.stringify(valueToStore));
        } catch (error) {
            console.error(error);
        }
    };

    return [storedValue, setValue];
}


const App: React.FC = () => {
    const [tasks, setTasks] = useLocalStorage<Task[]>('tasks', []);
    const [okrs, setOkrs] = useLocalStorage<OKR[]>('okrs', []);
    const [dailyLogs, setDailyLogs] = useLocalStorage<DailyLog[]>('dailyLogs', []);
    const [activeTab, setActiveTab] = useState('planner');
    const [lastSessionDate, setLastSessionDate] = useLocalStorage('lastSessionDate', new Date().toISOString().split('T')[0]);

    // Effect to archive tasks at the end of the day
    useEffect(() => {
        const todayStr = new Date().toISOString().split('T')[0];

        if (todayStr !== lastSessionDate) {
            console.log(`New day detected. Archiving tasks from ${lastSessionDate}.`);
            
            // Archive the tasks from the previous session date
            if (tasks.length > 0) {
                const existingLogIndex = dailyLogs.findIndex(log => log.date === lastSessionDate);
                const newLog: DailyLog = {
                    date: lastSessionDate,
                    tasks: tasks, 
                    reflection: { wentWell: '', couldBeImproved: '' }
                };

                if (existingLogIndex > -1) {
                    // Update log if it already exists for some reason
                    const updatedLogs = [...dailyLogs];
                    updatedLogs[existingLogIndex] = newLog;
                    setDailyLogs(updatedLogs);
                } else {
                    setDailyLogs(prevLogs => [...prevLogs, newLog]);
                }
            }
            
            // Carry over unfinished tasks to the new day
            setTasks(prevTasks => prevTasks.filter(t => t.status !== TaskStatus.DONE));

            // Update the session date to today
            setLastSessionDate(todayStr);
        }
    }, []);

    const handleVoiceCommand = (command: string) => {
        console.log("Voice command received:", command);
        const cmd = command.toLowerCase();
        if (cmd.includes('plan') || cmd.includes('planner')) {
            setActiveTab('planner');
        } else if (cmd.includes('goals') || cmd.includes('okrs')) {
            setActiveTab('okrs');
        } else if (cmd.includes('summary') || cmd.includes('stats')) {
            setActiveTab('summary');
        } else if (cmd.includes('chat bot') || cmd.includes('chatbot')) {
            setActiveTab('chat');
        } else {
            console.log("Unknown command:", command);
        }
    };


    const tabs = {
        planner: { label: 'Daily Plan', icon: DocumentTextIcon, component: <DailyPlanner tasks={tasks} setTasks={setTasks} okrs={okrs} /> },
        okrs: { label: 'OKRs', icon: SignalIcon, component: <OkrManager okrs={okrs} setOkrs={setOkrs} /> },
        summary: { label: 'Summary', icon: LightBulbIcon, component: <WeeklySummary dailyLogs={dailyLogs} tasks={tasks} okrs={okrs} /> },
        chat: { label: 'Chat Bot', icon: ChatBubbleLeftRightIcon, component: <ChatBot tasks={tasks} setTasks={setTasks} okrs={okrs} setOkrs={setOkrs} /> },
    };

    return (
        <div className="min-h-screen text-white font-sans">
            <div className="container mx-auto p-4 md:p-8">
                <header className="text-center mb-8">
                    <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-pink-400" style={{ textShadow: '0 0 15px rgba(192, 132, 252, 0.3)'}}>
                        EM-AI: Your Engineering Manager Assistant
                    </h1>
                    <p className="text-gray-300 mt-2">Plan, track, and reflect on your work with an AI-powered partner.</p>
                </header>

                <nav className="flex justify-center flex-wrap gap-2 md:gap-4 mb-8">
                    {Object.entries(tabs).map(([key, { label, icon: Icon }]) => (
                        <button
                            key={key}
                            onClick={() => setActiveTab(key)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 transform hover:scale-105 ${
                                activeTab === key
                                    ? 'bg-indigo-500/80 text-white shadow-lg shadow-indigo-500/20'
                                    : 'bg-black/20 hover:bg-white/10 text-gray-300'
                            }`}
                        >
                            <Icon className="h-5 w-5" />
                            {label}
                        </button>
                    ))}
                </nav>

                <main className="animate-fade-in-up">
                    {tabs[activeTab as keyof typeof tabs].component}
                </main>
            </div>
            <VoiceAssistant onCommand={handleVoiceCommand} />
        </div>
    );
};

export default App;