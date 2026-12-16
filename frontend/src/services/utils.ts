import api from '../services/api';

export async function deleteItem(url: string, id: number): Promise<boolean> {
    try {
        await api.apiDelete(url, id);
        return true;
    } catch (err) {
        console.log('Error deleting user:', err);
        return false;
    }
}

// Time functions
export const formatDate = (isoString: string): string => {
    const date = new Date(isoString);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

export const downloadTableCsv = (
    filename: string,
    headers: string[],
    rows: (string | number | null | undefined)[][]
): void => {
    const escapeCell = (value: string | number | null | undefined): string => {
        const str = value == null ? '' : String(value);
        if (/[",\n\r]/.test(str)) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };

    const csvLines = [
        headers.map(escapeCell).join(','),
        ...rows.map((row) => row.map(escapeCell).join(',')),
    ];

    // Prepend UTF-8 BOM so spreadsheet apps render accented characters properly
    const blob = new Blob([`\uFEFF${csvLines.join('\r\n')}`], {
        type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};