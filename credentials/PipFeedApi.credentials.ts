import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class PipFeedApi implements ICredentialType {
	name = 'pipFeedApi';

	displayName = 'PipFeed API';

	icon: Icon = {
		light: 'file:../nodes/PipFeed/pipfeed.svg',
		dark: 'file:../nodes/PipFeed/pipfeed.dark.svg',
	};

	documentationUrl = 'https://github.com/induciveai/n8n-nodes-pipfeed#get-a-key';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Your api.market key with a PipFeed plan',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'x-api-market-key': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://prod.api.market/api/v1/pipfeed/parse',
			url: '/extract',
			method: 'POST',
			body: { url: 'https://github.blog/news-insights/octoverse/octoverse-2024/' },
		},
	};
}
