import React, { useEffect, useMemo, useRef, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Alert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import { Button, Form, Spinner } from 'react-bootstrap';
import { ChevronDown, Search, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import type { Discount, UserProfile } from '../interfaces/interfaces';
import { sendDiscountEmail } from '../services/discountService';

export interface SendDiscountDialogProps {
    open: boolean;
    onClose: () => void;
    availableDiscounts: Discount[];
    onSentSuccess?: (summary: string) => void;
}

export const SendDiscountDialog: React.FC<SendDiscountDialogProps> = ({
    open,
    onClose,
    availableDiscounts,
    onSentSuccess,
}) => {
    const { t } = useTranslation();
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
    const [selectedDiscountIds, setSelectedDiscountIds] = useState<number[]>([]);
    const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
    const [userSearch, setUserSearch] = useState<string>('');
    const [subject, setSubject] = useState<string>('');
    const [message, setMessage] = useState<string>('');
    const [sendAt, setSendAt] = useState<string>('');
    const [sending, setSending] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const dropdownRef = useRef<HTMLDivElement | null>(null);

    const activeDiscounts = useMemo(
        () =>
            availableDiscounts.filter(
                (d) =>
                    d.status === 'unused' &&
                    d.uses_left > 0 &&
                    !d.is_expired,
            ),
        [availableDiscounts],
    );

    useEffect(() => {
        if (!open) return;
        setError(null);
        setDropdownOpen(false);
        setUserSearch('');
        setSelectedUserIds([]);
        setSelectedDiscountIds([]);
        setSendAt('');
        setSubject(t('adminPage.sendCodes.defaultSubject'));
        setMessage(t('adminPage.sendCodes.defaultMessageIntro'));

        api.apiGet<UserProfile[]>(ApiUrls.getUsers)
            .then((data) => {
                setUsers(data.filter((u) => Boolean(u.email)));
            })
            .catch(() => {
                setUsers([]);
            });
    }, [open, t]);

    useEffect(() => {
        if (!dropdownOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [dropdownOpen]);

    const filteredUsers = useMemo(() => {
        const query = userSearch.trim().toLowerCase();
        if (!query) return users;
        return users.filter((u) => {
            const fullName = `${u.first_name ?? ''} ${u.last_name ?? ''}`.toLowerCase();
            return (
                (u.username ?? '').toLowerCase().includes(query) ||
                (u.email ?? '').toLowerCase().includes(query) ||
                fullName.includes(query)
            );
        });
    }, [users, userSearch]);

    const allUserIds = useMemo(() => users.map((u) => Number(u.id)), [users]);
    const isAllSelected =
        allUserIds.length > 0 && selectedUserIds.length === allUserIds.length;
    const isIndeterminate =
        selectedUserIds.length > 0 && selectedUserIds.length < allUserIds.length;

    const handleToggleSelectAll = () => {
        if (isAllSelected) {
            setSelectedUserIds([]);
        } else {
            setSelectedUserIds(allUserIds);
        }
    };

    const handleToggleUser = (userId: number) => {
        setSelectedUserIds((prev) =>
            prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [...prev, userId],
        );
    };

    const formatCodeLine = (disc: Discount) => {
        const expText = disc.expires_at ? ` (${t('adminPage.expiresAt')}: ${disc.expires_at})` : '';
        return `${disc.code} — ${disc.percentage}%${expText}`;
    };

    const handleToggleDiscountCode = (disc: Discount) => {
        const numericId = Number(disc.id);
        const isSelected = selectedDiscountIds.includes(numericId);
        const line = formatCodeLine(disc);

        if (isSelected) {
            setSelectedDiscountIds((prev) => prev.filter((id) => id !== numericId));
            setMessage((prev) =>
                prev
                    .split('\n')
                    .filter((l) => !l.includes(disc.code))
                    .join('\n')
                    .trim(),
            );
        } else {
            setSelectedDiscountIds((prev) => [...prev, numericId]);
            setMessage((prev) =>
                prev.includes(disc.code)
                    ? prev
                    : `${prev.trim()}\n${line}`.trim(),
            );
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (selectedUserIds.length === 0) {
            setError(t('adminPage.sendCodes.selectUserError'));
            return;
        }
        if (!message.trim()) {
            setError(t('adminPage.sendCodes.messageRequiredError'));
            return;
        }

        setSending(true);
        try {
            const scheduledIso = sendAt
                ? new Date(sendAt).toISOString()
                : null;
            const res = await sendDiscountEmail({
                user_ids: selectedUserIds,
                discount_ids: selectedDiscountIds,
                subject: subject.trim() || t('adminPage.sendCodes.defaultSubject'),
                message: message.trim(),
                send_at: scheduledIso,
            });
            const successText = res.scheduled_for
                ? t('adminPage.sendCodes.scheduledSuccess', {
                      count: res.recipients_count,
                  })
                : t('adminPage.sendCodes.sentSuccess', {
                      count: res.recipients_count,
                  });
            onSentSuccess?.(successText);
            onClose();
        } catch {
            setError(t('adminPage.sendCodes.sendError'));
        } finally {
            setSending(false);
        }
    };

    const recipientsButtonLabel = useMemo(() => {
        if (selectedUserIds.length === 0) {
            return t('adminPage.sendCodes.selectRecipients');
        }
        if (isAllSelected) {
            return t('adminPage.sendCodes.allSelected', {
                count: selectedUserIds.length,
            });
        }
        return t('adminPage.sendCodes.selectedCount', {
            count: selectedUserIds.length,
        });
    }, [selectedUserIds.length, isAllSelected, t]);

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <Form onSubmit={handleSubmit}>
                <DialogTitle>{t('adminPage.sendCodes.dialogTitle')}</DialogTitle>
                <DialogContent dividers className="d-flex flex-column gap-3">
                    {error && <Alert severity="error">{error}</Alert>}

                    {/* Users Dropdown with Search & Select All */}
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            {t('adminPage.sendCodes.recipientsLabel')}
                        </Form.Label>
                        <div className="position-relative" ref={dropdownRef}>
                            <button
                                type="button"
                                aria-label={t('adminPage.sendCodes.recipientsLabel')}
                                onClick={() => setDropdownOpen((prev) => !prev)}
                                className="form-control d-flex align-items-center justify-content-between text-start"
                            >
                                <span className="text-truncate">
                                    {recipientsButtonLabel}
                                </span>
                                <ChevronDown size={16} />
                            </button>

                            {dropdownOpen && (
                                <div className="position-absolute start-0 end-0 mt-1 bg-white border rounded shadow-lg p-2" style={{ zIndex: 1300 }}>
                                    <div className="position-relative mb-2">
                                        <Search
                                            size={14}
                                            className="position-absolute text-muted"
                                            style={{ left: 10, top: '50%', transform: 'translateY(-50%)' }}
                                        />
                                        <Form.Control
                                            size="sm"
                                            type="text"
                                            value={userSearch}
                                            onChange={(e) => setUserSearch(e.target.value)}
                                            placeholder={t(
                                                'adminPage.sendCodes.searchUsersPlaceholder',
                                            )}
                                            style={{ paddingLeft: 30 }}
                                        />
                                    </div>

                                    {users.length > 0 && (
                                        <div
                                            role="button"
                                            tabIndex={0}
                                            onClick={handleToggleSelectAll}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    handleToggleSelectAll();
                                                }
                                            }}
                                            className="d-flex align-items-center border-bottom pb-1 mb-1 px-1 cursor-pointer"
                                        >
                                            <Checkbox
                                                size="small"
                                                checked={isAllSelected}
                                                indeterminate={isIndeterminate}
                                                slotProps={{
                                                    input: {
                                                        'aria-label': t(
                                                            'adminPage.sendCodes.selectAll',
                                                        ),
                                                    },
                                                }}
                                            />
                                            <span className="small fw-semibold">
                                                {t('adminPage.sendCodes.selectAll')}
                                            </span>
                                        </div>
                                    )}

                                    <div
                                        style={{ maxHeight: 190, overflowY: 'auto' }}
                                        className="d-flex flex-column"
                                    >
                                        {filteredUsers.length === 0 ? (
                                            <span className="text-muted small py-2 text-center">
                                                {t('adminPage.sendCodes.noUsersFound')}
                                            </span>
                                        ) : (
                                            filteredUsers.map((u) => {
                                                const uid = Number(u.id);
                                                const checked =
                                                    selectedUserIds.includes(uid);
                                                return (
                                                    <label
                                                        key={uid}
                                                        className="d-flex align-items-center gap-1 px-1 py-0.5 rounded hover:bg-neutral-100 cursor-pointer"
                                                    >
                                                        <Checkbox
                                                            size="small"
                                                            checked={checked}
                                                            onChange={() =>
                                                                handleToggleUser(uid)
                                                            }
                                                        />
                                                        <span className="small text-truncate">
                                                            <strong>{u.username}</strong>{' '}
                                                            <span className="text-muted">
                                                                ({u.email})
                                                            </span>
                                                        </span>
                                                    </label>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </Form.Group>

                    {/* Created Discount Codes Selection */}
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            {t('adminPage.sendCodes.codesLabel')}
                        </Form.Label>
                        {activeDiscounts.length === 0 ? (
                            <p className="text-muted small mb-0">
                                {t('adminPage.sendCodes.noAvailableCodes')}
                            </p>
                        ) : (
                            <div className="d-flex flex-wrap gap-2">
                                {activeDiscounts.map((disc) => {
                                    const selected = selectedDiscountIds.includes(
                                        Number(disc.id),
                                    );
                                    return (
                                        <Button
                                            key={disc.id}
                                            type="button"
                                            size="sm"
                                            variant={
                                                selected ? 'primary' : 'outline-primary'
                                            }
                                            onClick={() => handleToggleDiscountCode(disc)}
                                            className="font-mono"
                                        >
                                            {disc.code} ({disc.percentage}%)
                                        </Button>
                                    );
                                })}
                            </div>
                        )}
                    </Form.Group>

                    {/* Subject */}
                    <Form.Group controlId="sendDiscountSubject">
                        <Form.Label className="fw-semibold">
                            {t('adminPage.sendCodes.subjectLabel')}
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            required
                        />
                    </Form.Group>

                    {/* Message Body */}
                    <Form.Group controlId="sendDiscountMessage">
                        <Form.Label className="fw-semibold">
                            {t('adminPage.sendCodes.messageLabel')}
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={5}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder={t('adminPage.sendCodes.messagePlaceholder')}
                            required
                        />
                    </Form.Group>

                    {/* Optional Scheduled Date/Time */}
                    <Form.Group controlId="sendDiscountSchedule">
                        <Form.Label className="fw-semibold">
                            {t('adminPage.sendCodes.scheduleLabel')}
                        </Form.Label>
                        <Form.Control
                            type="datetime-local"
                            value={sendAt}
                            onChange={(e) => setSendAt(e.target.value)}
                        />
                    </Form.Group>
                </DialogContent>
                <DialogActions className="px-3 py-2">
                    <Button
                        variant="outline-secondary"
                        type="button"
                        onClick={onClose}
                        disabled={sending}
                    >
                        {t('adminPage.sendCodes.cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        type="submit"
                        disabled={sending}
                        className="d-inline-flex align-items-center gap-1"
                    >
                        {sending ? (
                            <>
                                <Spinner animation="border" size="sm" />
                                <span>{t('adminPage.sendCodes.sending')}</span>
                            </>
                        ) : (
                            <>
                                <Send size={15} />
                                <span>
                                    {sendAt
                                        ? t('adminPage.sendCodes.scheduleSend')
                                        : t('adminPage.sendCodes.sendNow')}
                                </span>
                            </>
                        )}
                    </Button>
                </DialogActions>
            </Form>
        </Dialog>
    );
};

export default SendDiscountDialog;
