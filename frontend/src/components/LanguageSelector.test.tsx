import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import i18n from '../i18n';
import { LanguageSelector } from './LanguageSelector';

describe('LanguageSelector Component', () => {
    beforeEach(async () => {
        await i18n.changeLanguage('en');
    });

    afterAll(async () => {
        await i18n.changeLanguage('en');
    });

    test('renders active language code and switches between English and Spanish', async () => {
        render(<LanguageSelector />);

        const trigger = screen.getByLabelText('Language Selector');
        expect(trigger).toHaveTextContent(/en/i);

        fireEvent.click(trigger);

        const spanishOption = screen.getByRole('menuitemradio', { name: /español|spanish/i });
        fireEvent.click(spanishOption);

        await waitFor(() => {
            expect(i18n.resolvedLanguage).toBe('es');
            expect(trigger).toHaveTextContent(/es/i);
        });
    });
});
