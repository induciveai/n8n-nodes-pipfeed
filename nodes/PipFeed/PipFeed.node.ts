import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { describeFailure } from './describeFailure';

export class PipFeed implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'PipFeed',
		name: 'pipFeed',
		icon: { light: 'file:pipfeed.svg', dark: 'file:pipfeed.dark.svg' },
		group: ['transform'],
		version: [1],
		subtitle: 'Extract article',
		description: 'Get clean text, Markdown, summary and sentiment from an article URL',
		defaults: { name: 'PipFeed' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [{ name: 'pipFeedApi', required: true }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Extract Article', value: 'extractArticle', action: 'Extract an article' },
				],
				default: 'extractArticle',
			},
			{
				displayName: 'Article URL',
				name: 'url',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'e.g. https://github.blog/news-insights/octoverse/octoverse-2024/',
				description: 'Address of a public article',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const results: INodeExecutionData[] = [];

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				const url = (this.getNodeParameter('url', itemIndex) as string).trim();
				const response = await this.helpers.httpRequestWithAuthentication.call(this, 'pipFeedApi', {
					method: 'POST',
					url: 'https://prod.api.market/api/v1/pipfeed/parse/extract',
					body: { url },
					json: true,
					timeout: 40000,
					returnFullResponse: true,
					ignoreHttpStatusErrors: true,
				});

				if (response.statusCode !== 200 || typeof response.body !== 'object') {
					const failure = describeFailure(response.statusCode, response.body);
					throw new NodeOperationError(this.getNode(), failure.message, {
						description: failure.description,
						itemIndex,
					});
				}

				results.push({ json: response.body as IDataObject, pairedItem: { item: itemIndex } });
			} catch (error) {
				if (!this.continueOnFail()) {
					throw new NodeOperationError(this.getNode(), error, {
						itemIndex,
						description: error.description,
					});
				}
				results.push({
					json: {
						url: this.getNodeParameter('url', itemIndex, '') as string,
						error: error.message,
						errorDetails: error.description,
					},
					pairedItem: { item: itemIndex },
				});
			}
		}

		return [results];
	}
}
