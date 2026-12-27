const PUBLISHER_REFUSALS: Record<string, string> = {
	upstream_blocked: 'it blocked the request as automated',
	auth_required: 'the page needs a login',
	paywall: 'the page is behind a paywall',
};

const CODE_MESSAGES: Record<string, string> = {
	rate_limited: "The publisher's site is rate limiting requests. Try again later.",
	no_content:
		'PipFeed got no article text from this page. The site may be blocking automated readers, the page may need JavaScript, or it may not hold an article.',
	not_an_article: 'This URL does not look like an article page.',
	timeout: 'The page took too long to answer. Try again later.',
};

export interface Failure {
	message: string;
	description: string;
}

interface ErrorBody {
	error?: { code?: string; msg?: string };
	message?: string;
}

export function describeFailure(status: number, body: unknown): Failure {
	const reply = (typeof body === 'object' && body !== null ? body : {}) as ErrorBody;
	const code = reply.error?.code;
	const detail = reply.error?.msg ?? reply.message;
	const description = [`HTTP ${status}`, code, detail].filter(Boolean).join(' - ');

	if (code && code in PUBLISHER_REFUSALS) {
		return {
			message: `The publisher refuses this request: ${PUBLISHER_REFUSALS[code]}.`,
			description,
		};
	}
	if (code && code in CODE_MESSAGES) {
		return { message: CODE_MESSAGES[code], description };
	}
	if (
		!code &&
		!reply.error &&
		(status === 401 || status === 403 || status === 429 || /api-market-key/i.test(detail ?? ''))
	) {
		return {
			message: 'api.market rejected the request. Check your api.market key and PipFeed plan.',
			description,
		};
	}
	if (status === 504) {
		return { message: CODE_MESSAGES.timeout, description };
	}
	return { message: detail ?? `PipFeed request failed with HTTP ${status}.`, description };
}
