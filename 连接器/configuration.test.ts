import assert from 'node:assert/strict';
import { validateMcpConfig } from './configuration';
assert.equal(validateMcpConfig({}), null);
assert.equal(validateMcpConfig({ remote: { url: 'https://example.com/mcp', headers: { Authorization: 'Bearer example' } }, local: { command: 'npx', args: ['example'], env: { MODE: 'test' }, disabled: true } }), null);
for (const invalid of [null, [], { '': {} }, { a: [] }, { a: { url: 'file:///etc/passwd' } }, { a: { url: 'https://example.com', disabled: 'false' } }, { a: { command: 'npx', args: [42] } }, { a: { command: 'npx', env: { A: 42 } } }, { a: { url: 'https://example.com', headers: [] } }, { a: { command: '' } }, Object.fromEntries(Array.from({ length: 51 }, (_, i) => [String(i), { command: 'node' }]))]) assert.ok(validateMcpConfig(invalid));
console.log('MCP configuration validation passed');
