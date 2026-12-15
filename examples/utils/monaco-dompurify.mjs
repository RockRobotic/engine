import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';

import { transform } from 'esbuild';

const CHUNK = 'editor.api-CalNCsUg.js';
const CHUNK_SHA256 = 'c10d0058fe0ee5d2c46c3b6cbb28474407be5d45ada35973f3230561f82c4de5';
const VENDORED_START = '/*! @license DOMPurify 3.2.7';
const VENDORED_END = 'var K_=pq();';
export const MONACO_EDITOR_CHUNK = `/modules/monaco-editor/min/vs/${CHUNK}`;

/**
 * Monaco 0.55.1 inlines DOMPurify in its AMD build. Replace that copy with the
 * installed module and keep Monaco's existing binding. Recheck on Monaco upgrades.
 *
 * @returns {Promise<string>} patched AMD chunk.
 */
export const buildMonacoEditorChunk = async () => {
    const chunk = await fs.readFile(new URL(`../node_modules/monaco-editor/min/vs/${CHUNK}`, import.meta.url), 'utf8');
    const start = chunk.indexOf(VENDORED_START);
    const end = chunk.indexOf(VENDORED_END, start);
    if (createHash('sha256').update(chunk).digest('hex') !== CHUNK_SHA256 || start < 0 || end < start) {
        throw new Error('Monaco AMD bundle changed. Recheck the bundled DOMPurify version.');
    }

    const source = await fs.readFile(new URL(import.meta.resolve('dompurify')), 'utf8');
    const { code } = await transform(source, {
        format: 'iife',
        globalName: 'monacoDOMPurify',
        legalComments: 'inline',
        minify: true,
        target: 'es2020'
    });
    return `${chunk.slice(0, start)}${code}var K_=monacoDOMPurify.default;${chunk.slice(end + VENDORED_END.length)}`;
};
