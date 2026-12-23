import React from 'react';
import { useTranslation } from 'react-i18next';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import LanguageIcon from '@mui/icons-material/Language';
import IconButton from '@mui/material/IconButton';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import RadioButtonChecked from '@mui/icons-material/RadioButtonChecked';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked';
import { languageOptions as defaultLanguageOptions } from '../constants/app.constant';
import { useAppSettings } from '../hooks/useAppSettings';

interface LanguageOption {
    label: string;
    value: string;
}

export const LanguageSelector: React.FC = () => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const { i18n } = useTranslation();
    const { getValue: getUserSetting } = useAppSettings('users');
    const configuredLanguages = getUserSetting<LanguageOption[]>(
        'language_options',
        defaultLanguageOptions
    );
    const languageOptions =
        Array.isArray(configuredLanguages) && configuredLanguages.length > 0
            ? configuredLanguages
            : defaultLanguageOptions;
    const selected = i18n.resolvedLanguage ?? 'en';

    const open = Boolean(anchorEl);
    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };
    const handleClose = () => {
        setAnchorEl(null);
    };

    return (
        <div>
            <IconButton
                id="language-button"
                aria-controls={open ? 'language-menu' : undefined}
                aria-haspopup="true"
                aria-expanded={open ? 'true' : undefined}
                aria-label="Language Selector"
                onClick={handleClick}
                size='medium'
                color='inherit'
            >
                <div className='flex items-center'>
                    <LanguageIcon className='text-neutral-200' fontSize='medium' />
                    <span className='text-sm pl-2 pr-2 text-neutral-200 font-bold uppercase'>{selected}</span>
                </div>
            </IconButton>
            <Menu
                id="language-menu"
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
                slotProps={{ paper: { sx: { width: 220, maxWidth: '100%' } } }}
            >
                {languageOptions.map((option) => (
                    <MenuItem
                        key={option.value}
                        role="menuitemradio"
                        selected={selected === option.value}
                        onClick={() => {
                            i18n.changeLanguage(option.value);
                            handleClose();
                        }}
                    >
                        <ListItemIcon>
                            {selected === option.value ? (
                                <RadioButtonChecked fontSize="small" />
                            ) : (
                                <RadioButtonUnchecked fontSize="small" />
                            )}
                        </ListItemIcon>
                        <ListItemText>{option.label}</ListItemText>
                    </MenuItem>
                ))}
            </Menu>
        </div >
    );
}
