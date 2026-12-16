import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import axios from 'axios';
import { ApiUrls } from '../utils/ApiUrls';
import { Send, Minus, BotMessageSquare } from 'lucide-react';
import type { ChatMessage } from '../interfaces/interfaces';
import Fab from '@mui/material/Fab';
import { Typography } from '@mui/material';

export const ChatbotWidget: React.FC = () => {
    const { t } = useTranslation();
    const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
    const [inputValue, setInputValue] = useState<string>('');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setErrorMessage] = useState<string | null>(null);

    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: 'smooth'
        });
    }, [messages, loading, isChatOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = inputValue.trim();
        if (!trimmed || loading) return;

        const historyToSend = messages;
        setMessages((prev) => [...prev, {
            role: 'user',
            text: trimmed
        }]);
        setInputValue('');
        setErrorMessage(null);
        setLoading(true);

        try {
            const { data } = await axios.post<{ reply: string }>(ApiUrls.chatBot, {
                message: trimmed,
                history: historyToSend,
            });
            setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
        } catch {
            setErrorMessage(t('chatbot.error'));
        } finally {
            setLoading(false);
        }
    };

    const timeOfTheDay = new Date().getHours();
    let timeMessage = '';
    if (timeOfTheDay < 12) {
        timeMessage = t('chatbot.greetingMorning');
    } else if (timeOfTheDay < 18) {
        timeMessage = t('chatbot.greetingAfternoon');
    } else {
        timeMessage = t('chatbot.greetingEvening');
    }

    return (
        <div className="fixed sm:bottom-5 bottom-10 right-5 z-50">
            {isChatOpen ? (
                <div className="flex h-[28rem] w-60 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:w-96">
                    {/* Header */}
                    <div className="flex items-center justify-between bg-[#1976D2] px-4 py-3 text-white">
                        <span className="text-sm font-semibold">{t('chatbot.title')}</span>
                        <button
                            type="button"
                            onClick={() => setIsChatOpen(false)}
                            aria-label="Close chat"
                            className="rounded p-1 text-gray-300 hover:bg-gray-500"
                        >
                            <Minus size={18} className="text-white" />
                        </button>
                    </div>
                    {/* Messages */}
                    <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4 text-left text-sm">
                        {messages.length === 0 && (
                            <Typography
                                align='left'
                                variant='subtitle1'
                                className="text-gray-500 bg-neutral-200 p-2 rounded-xl"
                            >
                                {timeMessage}! &#128075;<br />
                                {t('chatbot.welcome')}
                            </Typography>
                        )}
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 ${msg.role === 'user'
                                        ? 'whitespace-pre-wrap bg-[#5299e0] text-white'
                                        : 'border border-gray-400 bg-white text-gray-800'
                                        }`}
                                >
                                    {msg.role === 'model' ? (
                                        <div className="space-y-1.5 break-words [&_a]:text-[#1976D2] [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:m-0 [&_ul]:list-disc [&_ul]:pl-4">
                                            <ReactMarkdown
                                                components={{
                                                    a: ({ href = '', children }) =>
                                                        href.startsWith('/') ? (
                                                            <Link to={href}>{children}</Link>
                                                        ) : (
                                                            <a
                                                                href={href}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                            >
                                                                {children}
                                                            </a>
                                                        ),
                                                }}
                                            >
                                                {msg.text}
                                            </ReactMarkdown>
                                        </div>
                                    ) : (
                                        msg.text
                                    )}
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="rounded-2xl border border-gray-200 bg-white px-3.5 py-2 text-gray-400">
                                    {t('chatbot.thinking')}
                                </div>
                            </div>
                        )}
                        {error && <p className="text-xs text-red-600">{error}</p>}
                        <div ref={messagesEndRef} />
                    </div>
                    {/* Input */}
                    <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-gray-200 bg-white p-3">
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder={t('chatbot.placeholder')}
                            disabled={loading}
                            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-xs focus:border-gray-900 focus:outline-none disabled:bg-gray-100"
                        />
                        <Fab
                            type="submit"
                            disabled={loading || !inputValue.trim()}
                            aria-label="Send message"
                            size='medium'
                            sx={{
                                flexShrink: 0,
                                bgcolor: '#1976D2',
                                color: '#fff',
                                '&:hover': { bgcolor: '#5299e0' },
                                '&.Mui-disabled': {
                                    bgcolor: '#90caf9',
                                    color: '#fff',
                                },
                            }}
                        >
                            <Send size={20} style={{ transform: 'translate(-1px, 1px)' }} />
                        </Fab>
                    </form>
                </div>
            ) : (
                <Fab
                    color="primary"
                    aria-label="Open chat"
                    aria-labelledby="Open chat"
                    onClick={() => setIsChatOpen(true)}
                >
                    <BotMessageSquare size={30} />
                </Fab>
            )}
        </div>
    );
};