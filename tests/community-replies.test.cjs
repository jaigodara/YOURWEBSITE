const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const index = readFileSync(path.join(root, 'index.html'), 'utf8');
const owner = readFileSync(path.join(root, 'owner-studio.html'), 'utf8');

test('Samvaad page, composer, feed and bottom navigation are removed', () => {
  for (const id of ['tab-community', 'communityFeed', 'communityPollFeed', 'postEditor', 'postAuthPrompt', 'bnav-community']) {
    assert.doesNotMatch(index, new RegExp('id="' + id + '"'));
  }
  assert.doesNotMatch(index, /switchTab\(['"]community['"]\)/);
  assert.doesNotMatch(index, /bishnoism-community-chat-experience|bishnoism-conversation-bubble-refresh/);
});

test('Owner Studio no longer exposes community feedback inbox, poll manager or Samvaad maintenance settings', () => {
  for (const id of ['ownerCommunityFeedbackPanel', 'ownerCommunityPollManager', 'lock_samvad', 'msg_samvad', 'allow_samvad']) {
    assert.doesNotMatch(owner, new RegExp('id="' + id + '"'));
  }
  assert.doesNotMatch(owner, /createCommunityPoll\(|loadCommunityFeedback\(/);
});

test('Separate website feedback and contact entry points remain available', () => {
  assert.match(index, /window\.BishnoismSite\.openFeedback\(\)/);
  assert.match(index, /window\.BishnoismSite\.openContact\(\)/);
  assert.match(index, /id="bxContactForm"/);
});
