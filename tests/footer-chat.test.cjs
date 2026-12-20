const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const script = readFileSync(path.join(root, 'script.js'), 'utf8');

test('Professional site footer keeps feedback and contact shortcuts without a Samvaad link', () => {
  assert.match(html, /class="bx-site-footer/);
  assert.match(html, /openFeedback\(\)/);
  assert.match(html, /openContact\(\)/);
  assert.doesNotMatch(html, /openCommunityChat\(\)|switchTab\(['"]community['"]\)/);
});

test('Contact form keeps the existing owner-reviewed feedback workflow', () => {
  assert.match(html, /id="bxContactForm"/);
  assert.match(script, /submitContact = async function/);
  assert.match(script, /collection\('communityFeedback'\)\.add\(/);
});

test('Samvaad chat interface and its styling are absent from the public page', () => {
  assert.doesNotMatch(html, /id="tab-community"|id="communityFeed"|id="postEditor"|id="bnav-community"/);
  assert.doesNotMatch(html, /bishnoism-community-chat-experience|bishnoism-conversation-bubble-refresh/);
});
