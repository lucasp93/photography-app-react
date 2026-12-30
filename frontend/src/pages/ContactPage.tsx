import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Mail, Phone, MapPin, Send, CheckCircle2, CalendarDays } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { sendEmail } from '../services/emailService';
import {
  STUDIO_EMAIL,
  STUDIO_LOCATION,
  STUDIO_PHONE,
} from '../constants/app.constant';
import { useAppSettings } from '../hooks/useAppSettings';
import Alert from '@mui/material/Alert';

// Define the TypeScript interface for the form fields
interface ContactFormData {
  fullName: string;
  email: string;
  phone: string;
  eventType: 'wedding' | 'portrait' | 'event' | 'commercial' | 'other';
  eventDate: string;
  message: string;
}

export const ContactPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { getValue: getContactSetting } = useAppSettings('contact');
  const studioEmail = getContactSetting<string>('studio_email', STUDIO_EMAIL);
  const studioPhone = getContactSetting<string>('studio_phone', STUDIO_PHONE);
  const studioLocation = getContactSetting<string>(
    'studio_location',
    STUDIO_LOCATION
  );

  // Initialize form state
  const [formData, setFormData] = useState<ContactFormData>({
    fullName: '',
    email: '',
    phone: '',
    eventType: 'portrait',
    eventDate: '',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  // Handle typed input changes
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus('loading');
    const emailContent = {
      name: formData.fullName,
      subject: formData.eventType,
      email: formData.email,
      message: formData.message,
    }

    const isSuccess = await sendEmail(emailContent);
    if (isSuccess) {
      setStatus('success');
      setIsSubmitted(true);
      setIsSubmitting(false);
    } else {
      setStatus('error');
    }

  };
  (status === 'loading') && <Alert severity="info">{t('items.loadingItems')}</Alert>;
  return (
    <div className="flex-1 w-full text-neutral-800 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-6xl mx-auto">

        {/* Header Section */}
        <div className="text-center mb-16">
          <div className="flex justify-center mb-4">
            <Camera className="w-10 h-10 text-neutral-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-light tracking-wide capitalize">
            {t('contact.header.title')}
          </h1>
          <p className="mt-4 text-neutral-400 max-w-xl mx-auto text-sm md:text-base tracking-wider">
            {t('contact.header.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">

          {/* Left Column: Reservation CTA + Contact Details */}
          <div className="lg:col-span-1 flex flex-col gap-6">
            <div className="flex flex-col items-center text-center gap-3 bg-neutral-200/70 p-6 rounded-2xl border border-neutral-600">
              <CalendarDays className="w-8 h-8 text-neutral-700" />
              <div>
                <h2 className="text-lg font-medium text-neutral-900 mb-1">
                  {t('contact.reservationBanner.title')}
                </h2>
                <p className="text-sm text-neutral-600 mb-0">
                  {t('contact.reservationBanner.subtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/reservations')}
                className="w-full px-5 py-2.5 rounded-sm! bg-neutral-600 text-white text-sm font-medium hover:bg-neutral-400 transition"
              >
                {t('contact.reservationBanner.button')}
              </button>
            </div>

            {/* Contact Details & Info */}
            <div className="space-y-8 bg-neutral-200/50 p-8 rounded-2xl border border-neutral-600">
              <div>
                <h2 className="text-xl font-medium tracking-wide uppercase text-neutral-100 mb-6">
                  {t('contact.info.title')}
                </h2>

                <div className="space-y-6 py-3">
                  <div className="flex items-start space-x-4 justify-center">
                    <Mail className="w-5 h-5 text-neutral-400 mt-1" />
                    <div>
                      <a href={`mailto:${studioEmail}`} className="text-sm text-neutral-300 hover:text-neutral-500 transition">
                        {studioEmail}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start space-x-4 justify-center">
                    <Phone className="w-5 h-5 text-neutral-400 mt-1" />
                    <div>
                      <a href={`tel:${studioPhone.replace(/[^\d+]/g, '')}`} className="text-sm text-neutral-300 hover:text-neutral-300 transition">
                        {studioPhone}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start space-x-4 justify-center">
                    <MapPin className="w-5 h-5 text-neutral-400 mt-1" />
                    <div>
                      <p className="text-xs uppercase tracking-widest text-neutral-900">{t('contact.info.locationLabel')}</p>
                      <p className="text-sm text-neutral-900 whitespace-pre-line">
                        {studioLocation}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <hr className="border-neutral-800" />

              {/* Response Time Notice */}
              <div>
                <span className="text-lg text-neutral-600 uppercase tracking-widest mb-2">
                  {t('contact.info.responseTimeLabel')}
                </span>
                <p className="text-sm text-neutral-500 leading-relaxed py-2">
                  {t('contact.info.responseTimeText')}
                </p>
              </div>
            </div>
          </div>

          {/* Form Section */}
          <div className="lg:col-span-2 bg-neutral-200/50 p-8 rounded-2xl border border-neutral-800">
            {isSubmitted ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mb-4 animate-bounce" />
                <h3 className="text-2xl font-light text-neutral-500 mb-2">{t('contact.form.successTitle')}</h3>
                <p className="text-neutral-400 max-w-md">
                  {t('contact.form.successMessage')}
                </p>
                <button
                  onClick={() => setIsSubmitted(false)}
                  className="mt-6 text-sm text-neutral-400 underline hover:text-neutral-500"
                >
                  {t('contact.form.sendAnother')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Full Name */}
                  <div>
                    <label htmlFor="fullName" className="block text-xs uppercase tracking-widest text-neutral-600 mb-2">
                      {t('contact.form.fullNameLabel')}
                    </label>
                    <input
                      type="text"
                      id="fullName"
                      name="fullName"
                      required
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder={t('contact.form.fullNamePlaceholder')}
                      className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-500 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label htmlFor="email" className="block text-xs uppercase tracking-widest text-neutral-600 mb-2">
                      {t('contact.form.emailLabel')}
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder={t('contact.form.emailPlaceholder')}
                      className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-500 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Phone */}
                  <div>
                    <label htmlFor="phone" className="block text-xs uppercase tracking-widest text-neutral-600 mb-2">
                      {t('contact.form.phoneLabel')}
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+1 (555) 000-0000"
                      className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-neutral-500 placeholder-neutral-600 focus:outline-none focus:border-neutral-500 transition"
                    />
                  </div>

                  {/* Event Type */}
                  <div>
                    <label htmlFor="eventType" className="block text-xs uppercase tracking-widest text-neutral-600 mb-2">
                      {t('contact.form.shootTypeLabel')}
                    </label>
                    <select
                      id="eventType"
                      name="eventType"
                      value={formData.eventType}
                      onChange={handleChange}
                      className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-black focus:outline-none focus:border-neutral-500 transition"
                    >
                      <option value="wedding">{t('events.weddings')}</option>
                      <option value="birthday">{t('events.birthday')}</option>
                      <option value="family">{t('events.family')}</option>
                      <option value="business">{t('events.business')}</option>
                      <option value="maternity">{t('events.maternity')}</option>
                      <option value="newborn">{t('events.newborn')}</option>
                    </select>
                  </div>
                </div>

                {/* Event Date */}
                <div>
                  <label htmlFor="eventDate" className="block text-xs uppercase tracking-widest text-neutral-600 mb-2">
                    {t('contact.form.preferredDateLabel')}
                  </label>
                  <input
                    type="date"
                    id="eventDate"
                    name="eventDate"
                    value={formData.eventDate}
                    onChange={handleChange}
                    className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-black focus:outline-none focus:border-neutral-500 transition"
                  />
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="message" className="block text-xs uppercase tracking-widest text-neutral-600 mb-2">
                    {t('contact.form.messageLabel')}
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={5}
                    required
                    value={formData.message}
                    onChange={handleChange}
                    placeholder={t('contact.form.messagePlaceholder')}
                    className="w-full bg-neutral-100 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-black placeholder:text-neutral-600 focus:outline-none focus:border-neutral-500 transition"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-white text-black font-medium py-3.5 px-6 rounded-sm! hover:bg-neutral-200 transition duration-200 flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>{t('contact.form.sending')}</span>
                  ) : (
                    <>
                      <span>{t('contact.form.submit')}</span>
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default ContactPage;