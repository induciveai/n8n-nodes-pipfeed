const test = require('node:test');
const assert = require('node:assert/strict');
const { describeFailure } = require('../dist/nodes/PipFeed/describeFailure');

const coded = (code) => ({ error: { code, msg: 'api text' } });
const cases = [
	[403, coded('upstream_blocked'), /publisher refuses.*automated/],
	[401, coded('auth_required'), /publisher refuses.*login/],
	[402, coded('paywall'), /publisher refuses.*paywall/],
	[429, coded('rate_limited'), /rate limiting.*Try again later/],
	[422, coded('no_content'), /no article text.*blocking automated readers/],
	[400, coded('not_an_article'), /does not look like an article/],
	[504, coded('timeout'), /took too long/],
	[403, coded('ssrf_blocked'), /^api text$/],
	[404, coded('not_found'), /^api text$/],
	[401, {}, /Check your api\.market key/],
	[403, { message: 'quota' }, /Check your api\.market key/],
	[429, '', /Check your api\.market key/],
	[
		400,
		{ message: 'Invalid x-api-market-key or x-magicapi-key defined in headers' },
		/Check your api\.market key/,
	],
	[400, { error: { msg: 'Bad URL passed in request' } }, /^Bad URL passed in request$/],
	[504, 'error code: 504', /took too long/],
	[500, null, /HTTP 500/],
];

for (const [status, body, expected] of cases) {
	test(`${status} ${JSON.stringify(body)}`, () => {
		const failure = describeFailure(status, body);
		assert.match(failure.message, expected);
		if (
			!body?.error?.code ||
			!['upstream_blocked', 'auth_required', 'paywall'].includes(body.error.code)
		) {
			assert.doesNotMatch(failure.message, /publisher refuses/);
		}
		assert.ok(failure.description.startsWith(`HTTP ${status}`));
	});
}
