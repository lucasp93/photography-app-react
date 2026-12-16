import en from './en/translation.json';
import es from './es/translation.json';

type JsonShape = Record<string, unknown>;

function collectSchema(obj: unknown, prefix = ''): Map<string, string> {
    const map = new Map<string, string>();

    if (Array.isArray(obj)) {
        map.set(prefix, `array[${obj.length}]`);
        obj.forEach((item, index) => {
            for (const [k, v] of collectSchema(item, `${prefix}[${index}]`)) {
                map.set(k, v);
            }
        });
        return map;
    }

    if (obj && typeof obj === 'object') {
        for (const [key, value] of Object.entries(obj as JsonShape)) {
            const path = prefix ? `${prefix}.${key}` : key;
            for (const [k, v] of collectSchema(value, path)) {
                map.set(k, v);
            }
        }
        return map;
    }

    map.set(prefix, typeof obj);
    return map;
}

describe('i18n translation JSON parity (en vs es)', () => {
    const enSchema = collectSchema(en);
    const esSchema = collectSchema(es);

    // Legacy top-level keys adminPage.save / adminPage.update in es are optional aliases
    const IGNORED_EXTRA_ES_KEYS = new Set(['adminPage.save', 'adminPage.update']);

    test('every English key exists in Spanish with the exact same value type', () => {
        const missingOrMismatched: string[] = [];

        for (const [key, enType] of enSchema.entries()) {
            const esType = esSchema.get(key);
            if (!esType) {
                missingOrMismatched.push(`Missing in es: ${key}`);
            } else if (esType !== enType) {
                missingOrMismatched.push(`Type mismatch at ${key}: en=${enType}, es=${esType}`);
            }
        }

        expect(missingOrMismatched).toEqual([]);
    });

    test('Spanish has no unexpected keys missing from English', () => {
        const unexpectedInEs = [...esSchema.keys()].filter(
            (key) => !enSchema.has(key) && !IGNORED_EXTRA_ES_KEYS.has(key)
        );
        expect(unexpectedInEs).toEqual([]);
    });
});
