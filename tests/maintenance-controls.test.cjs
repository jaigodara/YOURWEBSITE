const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const ownerHtml = readFileSync(path.join(root, 'owner-studio.html'), 'utf8');
const indexHtml = readFileSync(path.join(root, 'index.html'), 'utf8');
const portalHtml = readFileSync(path.join(root, 'exam-portal.html'), 'utf8');
const scriptJs = readFileSync(path.join(root, 'script.js'), 'utf8');
const mediaJs = readFileSync(path.join(root, 'mediaEngine.js'), 'utf8');
const rules = readFileSync(path.join(root, 'firestore.rules'), 'utf8');









test('Public leaderboard uses rank IDs and is populated from the Owner Studio dailyWinners document', () => {
  for (const id of ['rank1Name', 'rank1Score', 'rank2Name', 'rank2Score', 'rank3Name', 'rank3Score']) {
    assert.equal((indexHtml.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id + ' should exist exactly once');
  }
  assert.doesNotMatch(indexHtml, /id="winner[123](Name|Score)"/);
  assert.match(scriptJs, /collection\('settings'\)\.doc\('dailyWinners'\)/);
  assert.match(scriptJs, /data\.p1Name/);
  assert.match(scriptJs, /setText\(id, scoreLabel\(value\)\)/);
});

test('Separate exam portal no longer displays question-set labels and obeys the exam maintenance lock', () => {
  assert.doesNotMatch(portalHtml, /Set 1|mock1QuestionSet|mock2QuestionSet|mainQuestionSet|activeSets|mock1SetStatus|mock2SetStatus|mainSetStatus/);
  assert.match(portalHtml, /settings\"\)\.doc\(\"maintenance\"\)/);
  assert.match(portalHtml, /__bishnoismMaintenanceLocked/);
  assert.match(portalHtml, /sectionMessages[\s\S]{0,60}\.quiz/);
});

test('Firestore blocks exam and media reads during a full section maintenance lock unless access is allowed', () => {
  assert.match(rules, /function sectionMaintenanceAllows\(sectionKey\)/);
  assert.match(rules, /sectionMaintenanceAllows\('quiz'\)/);
  assert.match(rules, /sectionMaintenanceAllows\('library'\)/);
  assert.match(rules, /allow read: if sectionMaintenanceAllows\('community'\)/);
});


test('Daily quiz winners are date-scoped so a previous day cannot remain on the public leaderboard', () => {
  assert.match(ownerHtml, /id="dailyWinnerDate"/);
  assert.match(ownerHtml, /winnerDate,/);
  assert.match(ownerHtml, /dailyWinnerDate'\)\?\.value/);
  assert.match(scriptJs, /const today = new Date\(\)\.toLocaleDateString\('en-CA', \{ timeZone: 'Asia\/Kolkata' \}\)/);
  assert.match(scriptJs, /const isToday = winnerDate === today/);
  assert.match(indexHtml, /id="dailyWinnerDateLabel"/);
});

test('Exam archive list exposes the actual Firestore error code instead of a misleading generic message', () => {
  const start = ownerHtml.indexOf('async function loadExamArchives()');
  const end = ownerHtml.indexOf('window.loadExamArchives = loadExamArchives;', start);
  assert.ok(start >= 0 && end > start, 'archive loader should exist');
  const loader = ownerHtml.slice(start, end);
  assert.match(loader, /error\.code \|\| 'unknown'/);
  assert.match(loader, /error\.message \|\| error/);
});

test('Exam archive copies and verifies records before deleting active records, while retaining published results', () => {
  const start = ownerHtml.indexOf('async function archiveCompletedExamWorkflow()');
  const end = ownerHtml.indexOf('window.archiveCompletedExamWorkflow = archiveCompletedExamWorkflow;', start);
  assert.ok(start >= 0 && end > start, 'archive workflow should exist');
  const workflow = ownerHtml.slice(start, end);
  assert.ok(workflow.indexOf('await batch.commit()') < workflow.indexOf('const archivedSnapshot = await archiveRef.collection(\'records\').get()'));
  assert.ok(workflow.indexOf('const archivedSnapshot = await archiveRef.collection(\'records\').get()') < workflow.indexOf('batch.delete(record.ref)'));
  assert.match(workflow, /removeSource: false/);
  assert.match(workflow, /sourceCollection: 'publishedResults', removeSource: false/);
});


test('Daily Quiz results CTA opens the public winner leaderboard, separately from personal exam results', () => {
  assert.match(indexHtml, /<section id="dailyQuizResultsFeature" data-owner-visibility="dailyQuizResultsVisible"/);
  assert.match(indexHtml, /<section id="dailyQuizResultsPanel" class="space-y-4"/);
  const cta = indexHtml.match(/id="openMyDailyQuizResultsCta"[\s\S]{0,300}/)?.[0] || '';
  assert.match(cta, /window\.openDailyQuizResults\(\)/);
  assert.match(indexHtml, /id="dailyWinnerDateLabel"/);
  assert.match(indexHtml, /id="rank1Name"/);
  assert.match(scriptJs, /window\.openDailyQuizResults = function openDailyQuizResults\(\)[\s\S]*dailyQuizResultsPanel[\s\S]*scrollIntoView/);
  assert.match(scriptJs, /collection\('publishedResults'\)/);
  assert.match(scriptJs, /state\.myResults/);
});




test('Owner daily-results toggle controls the complete winners panel and not the Main/Mock results desk', () => {
  assert.match(indexHtml, /id="dailyQuizResultsFeature" data-owner-visibility="dailyQuizResultsVisible"/);
  assert.match(indexHtml, /id="dailyQuizResultsPanel" class="space-y-4"/);
  assert.match(indexHtml, /id="openMyDailyQuizResultsCta"[^>]*onclick="window\.openDailyQuizResults\(\)"/);
  const visibilityStart = scriptJs.indexOf('window.renderExamVisibility = function renderExamVisibility()');
  const visibilityEnd = scriptJs.indexOf('const EXAM_SCHEDULES', visibilityStart);
  const visibility = scriptJs.slice(visibilityStart, visibilityEnd);
  assert.match(visibility, /dailyQuizResultsVisible: c\.dailyQuizResultsVisible !== false/);
  assert.match(visibility, /\['myResultsPanel', c\.resultsVisible !== false\]/);
  assert.doesNotMatch(visibility, /c\.resultsVisible !== false \|\| c\.dailyQuizResultsVisible/);
  assert.match(indexHtml, /आज के विजेता अभी प्रकाशित नहीं हुए हैं।/);
});

test('Fixed bottom navigation leaves enough scroll room for the result verification form and maintenance view', () => {
  const css = readFileSync(path.join(root, 'style.css'), 'utf8');
  assert.match(css, /padding-bottom:\s*calc\(132px \+ env\(safe-area-inset-bottom/);
  assert.match(css, /#myResultsPanel[^{]*\{[^}]*scroll-margin-bottom/);
  assert.match(css, /#globalMaintenanceOverlay[^{]*\{[^}]*top:\s*100px/);
  assert.match(css, /#globalMaintenanceOverlay[^{]*\{[^}]*bottom:/);
});

test('Home maintenance replaces invalid placeholder copy with a useful update panel and uploaded bhajan list', () => {
  assert.match(scriptJs, /function cleanMaintenanceMessage\(value, fallback\)/);
  assert.match(scriptJs, /platformMaintenanceAudioList/);
  assert.match(scriptJs, /डिजिटल साहित्य में Owner द्वारा अपलोड किए गए ऑडियो/);
});

test('Maintenance media playback does not expose the floating mini-player', () => {
  assert.match(mediaJs, /function openMedia\(item, options = \{\}\)/);
  assert.match(mediaJs, /const allowMiniPlayer = options\.allowMiniPlayer !== false/);
  assert.match(mediaJs, /openMedia\(item, \{ allowMiniPlayer: false \}\)/);
  assert.match(mediaJs, /mini\.hidden = !allowMiniPlayer/);
});

test('Home maintenance shows Owner-published YouTube and audio media cards using the shared media library', () => {
  assert.match(scriptJs, /id="platformMaintenanceMediaList"/);
  assert.match(scriptJs, /renderMaintenanceFeed\?\.\(byId\('platformMaintenanceMediaList'\)\)/);
  assert.match(mediaJs, /function renderMaintenanceFeed\(container\)/);
  assert.match(scriptJs, /platformMaintenanceMediaList/);
  assert.match(mediaJs, /openMedia\(item\)/);
});







test('Home maintenance notice is mounted only inside the Home tab and is excluded from the Home lock pass', () => {
  assert.match(scriptJs, /const homeSection = byId\('tab-home'\)/);
  assert.match(scriptJs, /homeSection\.prepend\(platformNotice\)/);
  assert.match(scriptJs, /let notice = key === 'home' \? platformNotice/);
  assert.doesNotMatch(scriptJs, /mainContent\.insertBefore\(platformNotice/);
});

test('Maintenance bhajan buttons use the correct host styling and render the current uploaded audio list', () => {
  assert.match(scriptJs, /const maintenanceHost = host\.id === 'platformMaintenanceAudioList'/);
  assert.match(scriptJs, /window\.renderAudioList\(state\.audioItems \|\| \[\]\)/);
});

test('Personal published results stay in My Results and are scoped to the signed-in UID without a second identity form', () => {
  assert.match(indexHtml, /id="myResultsPanel"/);
  assert.doesNotMatch(indexHtml, /resultLookupRoll|resultLookupName|resultLookupDob|verifyMyResultIdentity/);
  assert.match(scriptJs, /collection\('publishedResults'\)\.where\('uid', '==', state\.user\.uid\)/);
  assert.match(scriptJs, /filter\(row => row\.status === 'published'\)/);
  assert.match(scriptJs, /const resultsReleased = state\.examConfig\?\.resultsPublished === true/);
  assert.match(scriptJs, /const rows = allRows\.filter\(row => row\.mode === 'quiz' \|\| resultsReleased\)/);
});












test('Home maintenance includes a Daily Quiz action beside the existing bhajan and video content', () => {
  assert.match(scriptJs, /id="platformMaintenanceQuizCta"/);
  assert.match(scriptJs, /onclick="window\.startQuiz\(\)"/);
  assert.match(scriptJs, /state\.examConfig\?\.dailyQuizVisible === false/);
  assert.match(scriptJs, /renderMaintenanceFeed\?\.\(byId\('platformMaintenanceMediaList'\)\)/);
  assert.match(scriptJs, /renderAudioList\?\.\(state\.audioItems \|\| \[\]\)/);
});

test('Owner Studio starts with only the Dashboard route panels visible', () => {
  assert.match(ownerHtml, /function initializeOwnerStudioRouteVisibility\(\)/);
  assert.match(ownerHtml, /OWNER_STUDIO_ROUTE_PANELS\.forEach\(id => \{/);
  assert.match(ownerHtml, /OWNER_STUDIO_ROUTES\.dashboard\.panels/);
  assert.match(ownerHtml, /initializeOwnerStudioRouteVisibility\(\);/);
});

test('Result verification desk is Owner-only in the separate exam portal', () => {
  assert.match(portalHtml, /id="resultVerificationDesk" class="panel hide"/);
  assert.match(portalHtml, /roleSnap\.data\(\)\?\.role === "owner"/);
  assert.match(portalHtml, /roleSnapshot\.data\(\)\?\.role !== "owner"/);
});

test('Mock exam report selection and archive actions use saved exam display names', () => {
  assert.match(ownerHtml, /id="reviewExamModeFilter"/);
  assert.match(ownerHtml, /d\.mode !== selectedMode/);
  assert.match(ownerHtml, /ownerMock1StartLabel/);
  assert.match(ownerHtml, /ownerMock2StartLabel/);
  assert.match(ownerHtml, /ownerMainStartLabel/);
  assert.match(ownerHtml, /modeNames\[selectedMode\]/);
});
test('Completed exams can be archived with zero remaining records and refresh owner views', () => {
  assert.match(ownerHtml, /खाली आर्काइव दर्ज करके परीक्षा की स्थिति और सूची भी रिफ्रेश की जाएगी/);
  assert.match(ownerHtml, /loadExamArchives\(\)[\s\S]*loadExamSessionQueue\(\)/);
});

test('Every locked section uses the same branded update-panel design as Home with section-specific copy', () => {
  assert.match(scriptJs, /BISHNOISM • PLATFORM UPDATE/);
  assert.match(scriptJs, /\$\{escapeHtml\(label\)\} — नए फीचर आ रहे हैं/);
  assert.match(scriptJs, /bg-gradient-to-br from-amber-50 via-white to-emerald-50/);
  assert.match(scriptJs, /अपडेट जारी/);
});


test('Owner Studio exposes maintenance controls only for active website sections', () => {
  for (const id of ['lock_home', 'msg_home', 'allow_home', 'lock_sahitya', 'msg_sahitya', 'allow_sahitya', 'lock_pariksha', 'msg_pariksha', 'allow_pariksha']) {
    assert.equal((ownerHtml.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id + ' should exist exactly once');
  }
  for (const id of ['lock_samvad', 'msg_samvad', 'allow_samvad']) {
    assert.doesNotMatch(ownerHtml, new RegExp('id="' + id + '"'));
  }
});

test('Maintenance settings retain the existing document and unrelated section controls only', () => {
  assert.match(ownerHtml, /collection\('settings'\)\.doc\('maintenance'\)\.set/);
  assert.match(ownerHtml, /mala: document\.getElementById\('lock_mala'\)/);
  assert.match(ownerHtml, /history: document\.getElementById\('lock_history'\)/);
  assert.doesNotMatch(ownerHtml, /lock_samvad|allow_samvad|msg_samvad|community:\s*selected/);
});

test('Samvaad-specific Owner Studio preview and feedback/poll handlers are removed', () => {
  assert.doesNotMatch(ownerHtml, /communityMode|loadCommunityFeedback\s*=|createCommunityPoll\s*=/);
  assert.doesNotMatch(ownerHtml, /ownerCommunityFeedbackPanel|ownerCommunityPollManager/);
});
