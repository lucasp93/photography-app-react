import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { User, CheckCircle2, LogIn } from 'lucide-react';
import { useTranslation } from 'react-i18next';
export interface ResetPasswordFormData {
    password: string;
    confirmPassword: string;
}


export const ResetPasswordConfirmPage: React.FC = () => {
    const { t } = useTranslation();
    const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const [password, setPassword] = useState<string>('');
    const [confirmPassword, setConfirmPassword] = useState<string>('');
    const { uid, token } = useParams<{ uid: string; token: string }>();

    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorMessage('');
        setIsSubmitting(true);

        if (password !== confirmPassword) {
            setErrorMessage(t('resetPassword.passwordMismatch'));
            setIsSubmitting(false);
            return;
        }
        try {
            const response = await fetch('/api/password/reset/confirm/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    uid: uid,
                    token: token,
                    new_password: password,
                }),
            });
            const data = await response.json();
            // Handle validation errors from backend
            if (!response.ok) {
                const error_data =
                    data.detail ||
                    (Array.isArray(data.new_password) ? data.new_password[0] : data.new_password) ||
                    t('resetPassword.resetFailed');
                throw new Error(
                    error_data || t('resetPassword.updateFailed'));
            }
            // Handle success
            setStatus('success');
            setIsSubmitted(true);
            setIsSubmitting(false);
            navigate('/login');
        } catch (err: any) {
            console.error('Failed to update user password:', err);
            setErrorMessage(err.message || t('resetPassword.unexpectedError'));
            setStatus('error');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="flex-1 flex flex-col">
            <div className="flex-1 bg-gray-100 text-neutral-800 py-8 px-4 sm:px-6 lg:px-8 font-sans">
                <div className="max-w-6xl mx-auto flex flex-col items-center justify-center">

                    {/* Header Section */}
                    <div className="text-center mb-8">
                        <div className="flex justify-center mb-4">
                            <User className="w-10 h-10 text-neutral-400" />
                        </div>
                    </div>

                    <div className="w-full max-w-lg mx-auto">
                        {/* Form Section */}
                        <div className="flex flex-col items-center justify-center bg-neutral-200/50 p-6 sm:p-8 rounded-2xl border border-neutral-800">
                            {isSubmitted ? (
                                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                                    <CheckCircle2 className="w-16 h-16 text-emerald-500 mb-4 animate-bounce" />
                                    <h3 className="text-2xl font-light text-neutral-500 mb-2">{t('loginPage.loginSuccessful')}</h3>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="space-y-6 w-full max-w-md">
                                    <div className="flex flex-col gap-6">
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
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                placeholder={t('loginPage.password')}
                                                className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-500 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition"
                                            />
                                        </div>
                                        {/* Confirm Password */}
                                        <div>
                                            <label htmlFor="confirmPassword" className="block text-xs uppercase tracking-widest text-neutral-600 mb-2">
                                                {t('loginPage.confirmPassword')}
                                            </label>
                                            <input
                                                type="password"
                                                id="confirmPassword"
                                                name="confirmPassword"
                                                required
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                placeholder={t('loginPage.password')}
                                                className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-500 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition"
                                            />
                                        </div>
                                    </div>
                                    {/* Submit Button */}
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full max-w-3xs border-solid rounded-md bg-white text-black font-medium py-3.5 px-6 hover:bg-neutral-200 transition duration-200 space-x-2 disabled:opacity-50"
                                    >
                                        {isSubmitting ? (
                                            <span>{t('resetPassword.changingPassword')}</span>
                                        ) : (
                                            <div className="flex items-center justify-center space-x-2 w-full">
                                                <span>{t('resetPassword.submit')}</span>
                                                <LogIn className="w-4 h-4" />
                                            </div>
                                        )}
                                    </button>
                                    {errorMessage && <p className="text-sm text-red-500 mt-2">{status}: {errorMessage}</p>}
                                </form>
                            )}
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}