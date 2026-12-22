import { apiGet, apiPost } from './api';
import auth, { getAccessToken } from './auth';

jest.mock('./auth', () => ({
    __esModule: true,
    getAccessToken: jest.fn(),
    default: {
        getAccessToken: jest.fn(),
        getRefreshToken: jest.fn(),
        refreshToken: jest.fn(),
    },
}));

const mockedAuth = auth as jest.Mocked<typeof auth>;
const mockedNamedGetAccessToken = getAccessToken as jest.MockedFunction<typeof getAccessToken>;

function makeFetchResponse(status: number, data: unknown): Response {
    const body = data === null ? '' : JSON.stringify(data);
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => data,
        text: async () => body,
    } as unknown as Response;
}

describe('api service (token refresh & extraHeaders)', () => {
    const originalFetch = globalThis.fetch;

    beforeEach(() => {
        jest.clearAllMocks();
        globalThis.fetch = jest.fn();
    });

    afterAll(() => {
        globalThis.fetch = originalFetch;
    });

    test('apiGet refreshes token on 401 and retries GET once with the new access token', async () => {
        mockedAuth.getAccessToken.mockReturnValueOnce('expired-token');
        mockedAuth.getRefreshToken.mockReturnValue('valid-refresh-token');
        mockedAuth.refreshToken.mockResolvedValueOnce('fresh-token' as never);
        mockedNamedGetAccessToken.mockReturnValueOnce('fresh-token');

        (globalThis.fetch as jest.Mock)
            .mockResolvedValueOnce(makeFetchResponse(401, { detail: 'Token expired' }))
            .mockResolvedValueOnce(makeFetchResponse(200, [{ id: 1, name: 'Album 1' }]));

        const result = await apiGet('/api/albums/');

        expect(result).toEqual([{ id: 1, name: 'Album 1' }]);
        expect(mockedAuth.refreshToken).toHaveBeenCalledTimes(1);
        expect(globalThis.fetch).toHaveBeenCalledTimes(2);

        const secondCallHeaders = (globalThis.fetch as jest.Mock).mock.calls[1][1].headers as Headers;
        expect(secondCallHeaders.get('Authorization')).toBe('Bearer fresh-token');
    });

    test('apiPost forwards extraHeaders such as Idempotency-Key', async () => {
        mockedAuth.getAccessToken.mockReturnValue(null);
        (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
            makeFetchResponse(201, { id: 99, order_number: 'ORD-0099' })
        );

        const data = await apiPost(
            '/api/orders/',
            { client_name: 'Jane', price: 44 },
            { 'Idempotency-Key': 'idem-abc-123' }
        );

        expect(data).toEqual({ id: 99, order_number: 'ORD-0099' });
        const sentHeaders = (globalThis.fetch as jest.Mock).mock.calls[0][1].headers as Headers;
        expect(sentHeaders.get('Idempotency-Key')).toBe('idem-abc-123');
        expect(sentHeaders.get('Content-Type')).toBe('application/json');
    });
});
