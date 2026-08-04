/**
 * Shim for `react-dom/test-utils`.
 *
 * jest.config.js maps react and react-dom onto the React canary that Next
 * bundles (next/dist/compiled/react*), so tests run against the same React the
 * app actually runs against. That bundle ships no `test-utils` entry point,
 * but @testing-library/react requires one unconditionally at module load.
 *
 * RTL 16 prefers `React.act` when it exists — and the canary exports it — so
 * re-exporting that is enough to satisfy the require without pulling the
 * public react-dom 18.3.1 back in alongside a second, incompatible React.
 */
const React = require('next/dist/compiled/react');

module.exports = { act: React.act };
