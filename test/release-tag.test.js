const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { copyFileSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { after, test } = require('node:test');

const script = path.join(__dirname, '..', 'scripts', 'check-release-tag.sh');
const repo = mkdtempSync(path.join(tmpdir(), 'release-tag-'));
const git = (...args) =>
	execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
		cwd: repo,
		encoding: 'utf8',
	}).trim();
const commit = (message) => {
	git('commit', '--allow-empty', '-qm', message);
	return git('rev-parse', 'HEAD');
};

git('init', '-q');
writeFileSync(path.join(repo, 'package.json'), '{"version":"1.2.3"}');
copyFileSync(script, path.join(repo, 'check.sh'));
const onMain = commit('on main');
git('update-ref', 'refs/remotes/origin/main', onMain);
const offMain = commit('off main');

const check = (tag, sha) =>
	spawnSync('bash', ['check.sh'], {
		cwd: repo,
		encoding: 'utf8',
		env: { ...process.env, GITHUB_REF_NAME: tag, GITHUB_SHA: sha },
	});

after(() => rmSync(repo, { recursive: true, force: true }));

test('a tag equal to the version on a main commit passes', () => {
	assert.equal(check('1.2.3', onMain).status, 0);
});

test('a tag that differs from the version fails', () => {
	const result = check('1.2.4', onMain);
	assert.equal(result.status, 1);
	assert.match(result.stdout, /differs from package\.json version 1\.2\.3/);
});

test('a tagged commit outside main fails', () => {
	const result = check('1.2.3', offMain);
	assert.equal(result.status, 1);
	assert.match(result.stdout, /is not on main/);
});
