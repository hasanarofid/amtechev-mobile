import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  isValidLoginIdentifier,
  resolveSafeApiUrl,
  sanitizeUrl,
} from '../src/utils/security.js';

test('sanitizeUrl allows valid HTTPS URLs', () => {
  assert.equal(sanitizeUrl('https://amtechev.com/storage/proof.jpg'), 'https://amtechev.com/storage/proof.jpg');
});

test('sanitizeUrl rejects dangerous or non-HTTPS protocols in production', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeUrl('file:///etc/passwd'), null);
  assert.equal(sanitizeUrl('intent://scan/#Intent;end'), null);
  assert.equal(sanitizeUrl('http://amtechev.com/api'), null);
  assert.equal(sanitizeUrl('http://localhost:8000/api'), null);
});

test('sanitizeUrl allows localhost HTTP only in dev mode', () => {
  assert.equal(sanitizeUrl('http://localhost:8000/api', { isDev: true }), 'http://localhost:8000/api');
  assert.equal(sanitizeUrl('http://10.0.2.2:8000/api', { isDev: true }), 'http://10.0.2.2:8000/api');
  assert.equal(sanitizeUrl('http://evil.com/api', { isDev: true }), null);
});

test('resolveSafeApiUrl falls back to production HTTPS when invalid', () => {
  assert.equal(resolveSafeApiUrl('http://insecure.example.com/api'), 'https://amtechev.com/api');
  assert.equal(resolveSafeApiUrl(''), 'https://amtechev.com/api');
  assert.equal(resolveSafeApiUrl('https://staging.amtechev.com/api'), 'https://staging.amtechev.com/api');
});

test('escapeHtml neutralizes XSS characters', () => {
  assert.equal(
    escapeHtml('<script>alert("xss")</script> & \'test\''),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;'
  );
  assert.equal(escapeHtml(null), '');
});

test('isValidLoginIdentifier validates emails and phone numbers', () => {
  assert.equal(isValidLoginIdentifier('installer@amtechev.com'), true);
  assert.equal(isValidLoginIdentifier('017-3392841'), true);
  assert.equal(isValidLoginIdentifier('+60173392841'), true);
  assert.equal(isValidLoginIdentifier('abc'), false);
  assert.equal(isValidLoginIdentifier('invalid@'), false);
  assert.equal(isValidLoginIdentifier(''), false);
});
