import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Menu from '@mui/material/Menu';
import MenuIcon from '@mui/icons-material/Menu';
import Container from '@mui/material/Container';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import CameraIcon from '@mui/icons-material/Camera';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { UserDropdownComponent } from './UserDropdownComponent';

// 1. FIXED DATA STRUCTURE: Items are now objects with labels and paths
const pages = [
    {
        labelKey: 'header.portfolio',
        path: '/portfolio',
        items: [
            { labelKey: 'header.weddings', path: '/portfolio/weddings' },
            { labelKey: 'header.birthday', path: '/portfolio/birthday' },
            { labelKey: 'header.family', path: '/portfolio/family' },
            { labelKey: 'header.business', path: '/portfolio/business' },
            { labelKey: 'header.maternity', path: '/portfolio/maternity' },
            { labelKey: 'header.newborn', path: '/portfolio/newborn' },
        ]
    },
    {
        labelKey: 'header.info',
        path: '/info',
        items: [
            { labelKey: 'header.experience', path: '/info/experience' },
            { labelKey: 'header.testimonials', path: '/info/testimonials' }
        ]
    },
    { labelKey: 'header.aboutMe', path: '/about-me' },
    { labelKey: 'header.contact', path: '/contact' }
];

export interface NavMenuProps {
    page: typeof pages[0];
    activeMenuKey?: string | null;
    onActiveMenuChange?: React.Dispatch<React.SetStateAction<string | null>>;
}

export const NavMenu: React.FC<NavMenuProps> = ({
    page,
    activeMenuKey,
    onActiveMenuChange,
}) => {
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
    const closeTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const navigate = useNavigate(); // Hook enabled
    const { t } = useTranslation();

    const clearCloseTimeout = () => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
            closeTimeoutRef.current = null;
        }
    };

    React.useEffect(() => {
        return () => clearCloseTimeout();
    }, []);

    const isOpen =
        Boolean(anchorEl) &&
        (activeMenuKey === undefined || activeMenuKey === page.labelKey);

    const handleOpen = (event: React.MouseEvent<HTMLElement>) => {
        clearCloseTimeout();
        if (page.items) {
            setAnchorEl(event.currentTarget);
            onActiveMenuChange?.(page.labelKey);
        } else {
            onActiveMenuChange?.(null);
        }
    };

    const handleClose = () => {
        clearCloseTimeout();
        setAnchorEl(null);
        onActiveMenuChange?.((prev) => (prev === page.labelKey ? null : prev));
    };

    const scheduleClose = () => {
        clearCloseTimeout();
        closeTimeoutRef.current = setTimeout(() => {
            setAnchorEl(null);
            onActiveMenuChange?.((prev) => (prev === page.labelKey ? null : prev));
        }, 120);
    };

    const handleNavigate = (targetPath: string) => {
        handleClose();
        navigate(targetPath); // Perfom programmatic navigation
    };

    return (
        <Box sx={{ display: 'inline-block' }}>
            <Button
                onMouseEnter={handleOpen}
                onMouseLeave={page.items ? scheduleClose : undefined}
                onClick={(event) => {
                    if (page.items) {
                        handleOpen(event);
                    } else {
                        handleNavigate(page.path);
                    }
                }}
                endIcon={page.items ? <KeyboardArrowDownIcon /> : null}
                sx={{ my: 2, color: 'white', display: 'flex', textTransform: 'none' }}
            >
                {t(page.labelKey)}
            </Button>
            {page.items && (
                <Menu
                    anchorEl={anchorEl}
                    open={isOpen}
                    onClose={handleClose}
                    disableAutoFocusItem
                    disableRestoreFocus
                    sx={{ pointerEvents: 'none' }}
                    slotProps={{
                        paper: {
                            sx: { pointerEvents: 'auto' },
                            onMouseEnter: clearCloseTimeout,
                            onMouseLeave: scheduleClose,
                        },
                    }}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                    transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                >
                    {page.items.map((item) => (
                        <MenuItem
                            key={item.labelKey}
                            onClick={() => handleNavigate(item.path)}
                        >
                            <Typography sx={{ textAlign: 'center' }}>{t(item.labelKey)}</Typography>
                        </MenuItem>
                    ))}
                </Menu>
            )}
        </Box>
    );
};

export const MainHeader: React.FC = () => {
    const [anchorElNav, setAnchorElNav] = React.useState<null | HTMLElement>(null);
    const [activeDesktopMenu, setActiveDesktopMenu] = React.useState<string | null>(null);
    const navigate = useNavigate(); // Hook enabled
    const { t } = useTranslation();

    const handleOpenNavMenu = (event: React.MouseEvent<HTMLElement>) => setAnchorElNav(event.currentTarget);
    const handleCloseNavMenu = () => setAnchorElNav(null);

    const { pathname } = useLocation();

    const hideNavMenu = [
        '/login',
        '/register',
        '/forgot-password',
        '/users',
        '/orders',
        '/photos/create',
        '/albums/edit',
        '/albums/create',
        '/reset-password',
        '/checkout',
    ].some((prefix) => pathname.startsWith(prefix)) || pathname === '/albums' || pathname === '/photos';
    return (
        <div className="w-full bg-gray-200 px-3 pt-2 sm:px-6 sm:pt-4">
            <div className="mx-auto max-w-7xl">
                <AppBar position="static" sx={{ borderRadius: 2 }} className="rounded-lg! shadow-lg">
                    <Container maxWidth={false} sx={{ px: { xs: 1.5, sm: 3 } }}>
                    <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
                        <IconButton
                            sx={{ display: 'flex' }}
                            size="medium"
                            onClick={() => navigate('/')}
                            color="inherit"
                            title={t('header.home')}
                        >
                            <CameraIcon sx={{ mr: 1 }} />
                        </IconButton>
                        {!hideNavMenu && (
                            <>
                                <Box sx={{ flexGrow: 1, display: { xs: 'flex', md: 'none' } }}>
                                    <IconButton size="large" onClick={handleOpenNavMenu} color="inherit"><MenuIcon /></IconButton>
                                    <Menu anchorEl={anchorElNav} open={Boolean(anchorElNav)} onClose={handleCloseNavMenu} sx={{ display: { xs: 'block', md: 'none' } }}>
                                        {pages.map((page) =>
                                            page.items ? (
                                                [
                                                    <MenuItem key={page.labelKey} disabled>
                                                        <Typography sx={{ fontWeight: 'bold' }}>{t(page.labelKey)}</Typography>
                                                    </MenuItem>,
                                                    ...page.items.map((item) => (
                                                        <MenuItem
                                                            key={item.labelKey}
                                                            sx={{ pl: 4 }}
                                                            onClick={() => {
                                                                handleCloseNavMenu();
                                                                navigate(item.path);
                                                            }}
                                                        >
                                                            <Typography>{t(item.labelKey)}</Typography>
                                                        </MenuItem>
                                                    )),
                                                ]
                                            ) : (
                                                <MenuItem
                                                    key={page.labelKey}
                                                    onClick={() => {
                                                        handleCloseNavMenu();
                                                        navigate(page.path);
                                                    }}
                                                >
                                                    <Typography>{t(page.labelKey)}</Typography>
                                                </MenuItem>
                                            )
                                        )}
                                    </Menu>
                                </Box>

                                <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' } }}>
                                    {pages.map((page) => (
                                        <NavMenu
                                            key={page.labelKey}
                                            page={page}
                                            activeMenuKey={activeDesktopMenu}
                                            onActiveMenuChange={setActiveDesktopMenu}
                                        />
                                    ))}
                                </Box>
                            </>
                        )}
                        <Box sx={{ flexGrow: 0 }}>
                            <UserDropdownComponent />
                        </Box>
                    </Toolbar>
                    </Container>
                </AppBar>
            </div>
        </div>
    );
}

export default MainHeader;