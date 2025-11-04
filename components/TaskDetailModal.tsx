import React, { useState, useEffect } from 'react';
import { Task, OKR, TaskStatus } from '../types';
import { XMarkIcon } from './icons';

interface TaskDetailModalProps {
    task: Task;
    onSave: (updatedTask: Task) => void;
    onClose: () => void;
    okrs: OKR[];
    isOpen: boolean;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ task, onSave, onClose, okrs, isOpen }) => {
    const [editedTask, setEditedTask] = useState(task);

    useEffect(() => {
        setEditedTask(task);
    }, [task]);

    if (!isOpen) return null;

    const handleSave = () => {
        onSave({ ...editedTask, updatedAt: new Date().toISOString() });
        onClose();
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setEditedTask(prev => ({ ...prev, [name]: name === 'priority' ? parseInt(value, 10) : value }));
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in-up">
            <div className="bg-gray-800 border border-white/20 rounded-xl shadow-lg p-6 w-full max-w-lg m-4">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-white">Edit Task</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white">
                        <XMarkIcon className="h-6 w-6" />
                    </button>
                </div>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-200 mb-1">Task Description</label>
                        <textarea
                            name="text"
                            value={editedTask.text}
                            onChange={handleChange}
                            className="w-full p-2 bg-white/5 border border-white/20 rounded-lg text-white"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-200 mb-1">Status</label>
                            <select name="status" value={editedTask.status} onChange={handleChange} className="w-full p-2 bg-white/5 border border-white/20 rounded-lg text-white">
                                {Object.values(TaskStatus).map(status => (
                                    <option key={status} value={status}>{status.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-200 mb-1">Priority</label>
                            <select name="priority" value={editedTask.priority} onChange={handleChange} className="w-full p-2 bg-white/5 border border-white/20 rounded-lg text-white">
                                <option value={1}>High</option>
                                <option value={2}>Medium</option>
                                <option value={3}>Low</option>
                            </select>
                        </div>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="block text-sm font-medium text-gray-200 mb-1">Effort</label>
                            <select name="effort" value={editedTask.effort} onChange={handleChange} className="w-full p-2 bg-white/5 border border-white/20 rounded-lg text-white">
                                <option value="S">Small</option>
                                <option value="M">Medium</option>
                                <option value="L">Large</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-200 mb-1">Link to OKR</label>
                            <select name="linkedOkrId" value={editedTask.linkedOkrId || ''} onChange={handleChange} className="w-full p-2 bg-white/5 border border-white/20 rounded-lg text-white">
                                <option value="">None</option>
                                {okrs.map(okr => (
                                    <option key={okr.id} value={okr.id}>{okr.objective}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
                <div className="mt-6 flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 bg-black/20 text-gray-300 rounded-lg hover:bg-black/40">Cancel</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-indigo-500 text-white font-semibold rounded-lg hover:bg-indigo-600">Save Changes</button>
                </div>
            </div>
        </div>
    );
};
