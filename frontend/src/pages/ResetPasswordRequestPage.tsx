import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getUserByEmail } from '../services/userService';

export const ResetPasswordRequestPage = () => {
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage(null);

        // validate email
        if (!email.includes('@')) {
            setErrorMessage(t('resetPassword.invalidEmail'));
            setIsSubmitting(false);
            return;
        }

        try {
            const response = await fetch('/api/password/reset/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });

            if (!response.ok) {
                throw new Error('Unable to submit the password reset request.');
            }

            setSubmitted(true);
        } catch {
            setErrorMessage(t('resetPassword.requestError'));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="flex-1 bg-gray-100 text-neutral-800 px-4 py-8 flex items-center justify-center">
            <section className="w-full max-w-md border border-neutral-800 rounded-2xl bg-neutral-200/50 p-8">
                <Mail className="w-8 h-8 text-neutral-500 mb-6" />
                <h1 className="text-2xl font-normal mb-2">{t('resetPassword.title')}</h1>
                {submitted ? (
                    <p className="text-sm text-neutral-500" role="status">
                        {t('resetPassword.sentMessage')}
                    </p>
                ) : (
                    <>
                        <p className="text-sm text-neutral-500 mb-6">
                            {t('resetPassword.subtitle')}
                        </p>
                        <form onSubmit={handleSubmit} className="space-y-6 w-full max-w-md">
                            <label htmlFor="reset-email" className="block mt-4 text-xs uppercase tracking-widest text-neutral-600 mb-2">
                                {t('loginPage.mail')}
                            </label>
                            <input
                                id="reset-email"
                                type="email"
                                autoComplete="email"
                                placeholder={t('adminPage.placeholders.email')}
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-700 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition"
                            />
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full max-w-3xs mt-3 border-solid rounded-md bg-white text-black font-medium py-3.5 px-6 hover:bg-neutral-200 transition duration-200 space-x-2 disabled:opacity-50"
                            >
                                {isSubmitting ? t('resetPassword.sending') : t('resetPassword.sendLink')}
                            </button>
                            {errorMessage && <p className="text-sm mt-3 text-red-400" role="alert">{errorMessage}</p>}
                        </form>
                    </>
                )}
                <Link to="/login" className="mt-6 inline-flex items-center gap-2 text-sm text-neutral-400 hover:text-white">
                    <ArrowLeft className="w-4 h-4" />
                    {t('resetPassword.backToLogin')}
                </Link>
            </section>
        </main>
    );
};