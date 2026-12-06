import React from 'react';
import { useTranslation } from 'react-i18next';

export const UserForm: React.FC<{action: string}> = ({action}) => {
    const { t } = useTranslation();

    return (
        <div>
            <h1>{t('adminPage.userForm')}</h1>
        </div>
    )
}