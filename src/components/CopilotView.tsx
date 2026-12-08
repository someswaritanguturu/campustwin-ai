import React, { useState } from 'react';
import { queryCopilot } from '../services/api';
import { Building, Room, Equipment, Alert, CampusProfile } from '../types';
import { Bot, Send, Sparkles, User, ArrowRight } from 'lucide-react';

interface CopilotViewProps {
  activeCampus?: CampusProfile | null;
  buildings: Building[];
  rooms: Room[];
  equipment: Equipment[];
  alerts: Alert[];
  onNavigate: (view: string, targetId?: string) => void;
  onSelectBuildingById: (id: string) => void;
}

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  suggestedActions?: { label: string; action: string; targetId?: string }[];
  timestamp: string;
}

export const CopilotView: React.FC<CopilotViewProps> = ({
  activeCampus,
  buildings,
  rooms,
  equipment,
  alerts,
  onNavigate,
  onSelectBuildingById
}) => {
  const campusTitle = activeCampus ? activeCampus.collegeName : 'Demo Campus';
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'msg-1',
      sender: 'assistant',
      text: `Hello! I am **CampusTwin Copilot**, your real-time AI smart-campus advisor for **${campusTitle}**.\n\nI am connected to telemetry from ${buildings.length} ${buildings.length === 1 ? 'building' : 'buildings'}, ${rooms.length} rooms, and ${equipment.length} equipment assets. How can I assist you today?`,
      suggestedActions: buildings[0]
        ? [
            { label: `Inspect ${buildings[0].code} in 3D`, action: 'focus_building', targetId: buildings[0].id },
            { label: 'Check Active Alerts', action: 'open_view', targetId: 'alerts' }
          ]
        : [
            { label: 'Add Buildings in Data Studio', action: 'open_view', targetId: 'campus-setup' }
          ],
      timestamp: 'Just now'
    }
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const samplePrompts = [
    buildings[0] ? `Why is ${buildings[0].name} consuming ${buildings[0].energyConsumptionKwh} kW?` : 'How do I add buildings for my college?',
    'Which building is currently most crowded?',
    'Which mechanical equipment has the highest failure risk?',
    'How can we reduce campus energy consumption by 15%?'
  ];

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || input;
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!queryText) setInput('');
    setLoading(true);

    try {
      const res = await queryCopilot(textToSend, {
        campusProfile: activeCampus,
        buildings,
        rooms,
        equipment,
        alerts
      });
      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: res.text,
        suggestedActions: res.suggestedActions,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: `Error processing query: ${err.message || err}`,
          timestamp: 'Just now'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleActionClick = (action: { label: string; action: string; targetId?: string }) => {
    if (action.action === 'focus_building' && action.targetId) {
      onSelectBuildingById(action.targetId);
      onNavigate('digital-twin');
    } else if (action.action === 'open_view' && action.targetId) {
      onNavigate(action.targetId);
    }
  };

  return (
    <div className="p-3.5 sm:p-6 h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] flex flex-col bg-slate-950 text-slate-100 max-w-5xl mx-auto">
      {/* Header */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between mb-3 sm:mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center shadow-lg shadow-indigo-600/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              CampusTwin Copilot AI
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800">
                Gemini 4 Hydrogen
              </span>
            </h2>
            <p className="text-xs text-slate-400">Grounded in live campus telemetry, ML predictions, and equipment risk models</p>
          </div>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender === 'assistant' && (
              <div className="w-8 h-8 rounded-lg bg-indigo-900/80 border border-indigo-700/60 flex items-center justify-center shrink-0 mt-1">
                <Sparkles className="w-4 h-4 text-indigo-300" />
              </div>
            )}

            <div className={`max-w-2xl space-y-2 ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
              <div className={`p-4 rounded-2xl text-xs leading-relaxed inline-block ${
                msg.sender === 'user'
                  ? 'bg-blue-600 text-white rounded-tr-none'
                  : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none whitespace-pre-line'
              }`}>
                {msg.text}
              </div>

              {/* Action Buttons attached to response */}
              {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {msg.suggestedActions.map((act, i) => (
                    <button
                      key={i}
                      onClick={() => handleActionClick(act)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-blue-300 font-semibold text-[11px] flex items-center gap-1.5 transition-colors"
                    >
                      <span>{act.label}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {msg.sender === 'user' && (
              <div className="w-8 h-8 rounded-lg bg-blue-900 border border-blue-700 flex items-center justify-center shrink-0 mt-1">
                <User className="w-4 h-4 text-blue-300" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <Bot className="w-5 h-5 text-indigo-400 animate-bounce" />
            <span>CampusTwin Copilot is retrieving live context & computing response...</span>
          </div>
        )}
      </div>

      {/* Suggested Query Chips */}
      <div className="flex items-center gap-2 mb-3 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
        {samplePrompts.map((promptText, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(promptText)}
            className="px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px] whitespace-nowrap shrink-0 transition-colors"
          >
            "{promptText}"
          </button>
        ))}
      </div>

      {/* Input Box */}
      <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Copilot AI about energy, crowded rooms, or maintenance..."
          className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-blue-600/20 transition-colors disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
