import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, CheckCircle2, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Alert from '@mui/material/Alert';
import { useTranslation } from 'react-i18next';

export interface LoginFormData {
    email: string;
    password: string;
}

export const LoginPage: React.FC = () => {
    const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [isLocked, setIsLocked] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const { login } = useAuth();
    const { t } = useTranslation();

    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const navigate = useNavigate();

    const [formData, setFormData] = useState<LoginFormData>({
        email: '',
        password: '',
    });

    // Handle typed input changes
    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        if (name === 'email' && isLocked) {
            setIsLocked(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrorMessage(null);

        try {
            await login(formData.email.trim(), formData.password);
            setStatus('success');
            setIsSubmitted(true);
            navigate('/');
        } catch (err) {
            console.error('Failed to login:', err);
            setStatus('error');
            const authErr = err as Error & { status?: number };
            if (authErr?.status === 429) {
                setIsLocked(true);
                setErrorMessage(t('loginPage.tooManyAttempts'));
            } else {
                setErrorMessage('Email/username or password is incorrect');
            }
        } finally {
            setIsSubmitting(false);
        }
    }

    (status === 'loading') && <Alert severity="info">Loading...</Alert>
    (status === 'error') && <Alert severity="error">Error: {errorMessage}</Alert>
    return (
        <div className="flex-1 flex flex-col">
            <div className="flex-1 text-neutral-800 py-8 px-4 sm:px-6 lg:px-8 font-sans">
                <div className="max-w-6xl mx-auto flex flex-col items-center justify-center">

                    {/* Header Section */}
                    <div className="text-center mb-4">
                        <div className="flex justify-center mb-2">
                            <User className="w-10 h-10 text-neutral-400" />
                        </div>
                    </div>

                    <div className="w-full max-w-lg mx-auto">
                        {/* Form Section */}
                        <div className="flex flex-col items-center justify-center bg-neutral-300/50 p-6 sm:p-8 rounded-2xl border border-neutral-800">
                            {isSubmitted ? (
                                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                                    <CheckCircle2 className="w-16 h-16 text-emerald-500 mb-4 animate-bounce" />
                                    <h3 className="text-2xl font-light text-neutral-500 mb-2">{t('loginPage.loginSuccessful')}</h3>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="space-y-6 w-full max-w-md">
                                    {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
                                    <div className="flex flex-col gap-6">
                                        {/* Email or Username */}
                                        <div>
                                            <label htmlFor="email" className="block text-xs uppercase tracking-widest text-neutral-600 mb-2">
                                                {t('loginPage.email')}
                                            </label>
                                            <input
                                                type="text"
                                                id="email"
                                                name="email"
                                                required
                                                value={formData.email}
                                                onChange={handleChange}
                                                placeholder={`${t('loginPage.email')}`}
                                                className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-500 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition"
                                            />
                                        </div>

                                        {/* Password */}
                                        <div>
                                            <label htmlFor="password" className="block text-xs uppercase tracking-widest text-neutral-600 mb-2">
                                                {t('loginPage.password')}
                                            </label>
                                            <input
                                                type="password"
                                                id="password"
                                                name="password"
                                                required
                                                value={formData.password}
                                                onChange={handleChange}
                                                placeholder={`${t('loginPage.password')}`}
                                                className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-500 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition"
                                            />
                                        </div>
                                    </div>
                                    {/* Submit Button */}
                                    <button
                                        type="submit"
                                        disabled={isSubmitting || isLocked}
                                        className="w-full max-w-3xs border-solid rounded-sm! bg-white text-black font-medium py-3.5 px-6 hover:bg-neutral-200 transition duration-200 space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting ? (
                                            <span>{t('loginPage.loginStatus')}</span>
                                        ) : (
                                            <div className="flex items-center justify-center space-x-2 w-full">
                                                <span>{t('loginPage.login')}</span>
                                                <LogIn className="w-4 h-4" />
                                            </div>
                                        )}
                                    </button>
                                    <div>
                                        <a href="#" className="text-xs text-neutral-600 hover:text-neutral-700 transition mt-2" onClick={() => {
                                            navigate('/password/reset');
                                        }}>{t('loginPage.forgotPassword')}</a>
                                    </div>
                                    <div>
                                        <p className="text-xs text-neutral-500 mt-2">{t('loginPage.noAccount')} <a href="#" className="text-neutral-600 hover:text-neutral-700 transition" onClick={() => {
                                            navigate('/signup');
                                        }}>{t('loginPage.signUp')}</a></p>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}