import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeOperationError,
} from 'n8n-workflow';

export class FederalSpendingForensic implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Federal Spending Forensic API',
		name: 'federalSpendingForensic',
		icon: 'file:federalSpendingForensic.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Forensic federal spending intelligence - Uncover the $195B USASpending blind spot',
		defaults: {
			name: 'Federal Spending Forensic',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'apifyApi',
				required: true,
			},
		],
		properties: [
			// ==========================================
			// OPERATION SELECTOR
			// ==========================================
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Search Contracts',
						value: 'contracts',
						description: 'Search federal contract awards',
						action: 'Search federal contracts',
					},
					{
						name: 'Recompete Radar',
						value: 'recompete',
						description: 'Find contracts expiring soon (pipeline opportunities)',
						action: 'Find recompete opportunities',
					},
					{
						name: 'Set-Aside Scanner',
						value: 'setAside',
						description: 'Find small business set-aside opportunities',
						action: 'Scan set-aside contracts',
					},
					{
						name: 'Contract Growth Tracker',
						value: 'contractGrowth',
						description: 'Find contracts with suspicious growth patterns',
						action: 'Track contract growth anomalies',
					},
					{
						name: 'SAM.gov Opportunities',
						value: 'samOpportunities',
						description: 'Search live RFPs and solicitations',
						action: 'Search SAM gov opportunities',
					},
					{
						name: 'Entity Verification',
						value: 'entityVerify',
						description: 'Verify contractor SAM.gov registration',
						action: 'Verify entity registration',
					},
					{
						name: 'Agency Profile',
						value: 'agencies',
						description: 'Get agency spending profiles and GAO findings',
						action: 'Get agency profile',
					},
					{
						name: 'Forensic Audit',
						value: 'forensicAudit',
						description: 'Full forensic analysis with cross-referencing',
						action: 'Run forensic audit',
					},
					{
						name: 'Get Run Status',
						value: 'getStatus',
						description: 'Check the status of a running extraction',
						action: 'Get run status',
					},
				],
				default: 'contracts',
			},

			// ==========================================
			// COMMON FILTERS
			// ==========================================
			{
				displayName: 'Agency',
				name: 'agency',
				type: 'options',
				options: [
					{ name: 'All Agencies', value: 'all' },
					{ name: 'Department of Defense', value: 'Department of Defense' },
					{ name: 'Department of Homeland Security', value: 'Department of Homeland Security' },
					{ name: 'Department of Health and Human Services', value: 'Department of Health and Human Services' },
					{ name: 'Department of Veterans Affairs', value: 'Department of Veterans Affairs' },
					{ name: 'Department of Energy', value: 'Department of Energy' },
					{ name: 'Department of Justice', value: 'Department of Justice' },
					{ name: 'Department of Transportation', value: 'Department of Transportation' },
					{ name: 'National Aeronautics and Space Administration', value: 'National Aeronautics and Space Administration' },
					{ name: 'General Services Administration', value: 'General Services Administration' },
				],
				default: 'all',
				displayOptions: {
					show: {
						operation: ['contracts', 'recompete', 'setAside', 'contractGrowth', 'forensicAudit', 'agencies', 'samOpportunities'],
					},
				},
				description: 'Filter by federal agency',
			},
			{
				displayName: 'Fiscal Year',
				name: 'fiscalYear',
				type: 'number',
				default: 2024,
				typeOptions: {
					minValue: 2015,
					maxValue: 2026,
				},
				displayOptions: {
					show: {
						operation: ['contracts', 'recompete', 'setAside', 'contractGrowth', 'forensicAudit', 'agencies'],
					},
				},
				description: 'Federal fiscal year (October 1 - September 30)',
			},
			{
				displayName: 'Keywords',
				name: 'keywords',
				type: 'string',
				default: '',
				displayOptions: {
					show: {
						operation: ['contracts', 'recompete', 'setAside', 'forensicAudit', 'samOpportunities'],
					},
				},
				description: 'Search keywords (comma-separated)',
				placeholder: 'cybersecurity, IT services',
			},
			{
				displayName: 'NAICS Code',
				name: 'naicsCode',
				type: 'string',
				default: '',
				displayOptions: {
					show: {
						operation: ['contracts', 'setAside', 'samOpportunities'],
					},
				},
				description: 'North American Industry Classification Code (e.g., 541512)',
				placeholder: '541512',
			},
			{
				displayName: 'Max Results',
				name: 'maxResults',
				type: 'number',
				default: 50,
				typeOptions: {
					minValue: 1,
					maxValue: 500,
				},
				displayOptions: {
					show: {
						operation: ['contracts', 'recompete', 'setAside', 'contractGrowth', 'forensicAudit', 'samOpportunities'],
					},
				},
				description: 'Maximum number of results to return',
			},

			// ==========================================
			// RECOMPETE RADAR OPTIONS
			// ==========================================
			{
				displayName: 'Expiring Within (Days)',
				name: 'expiringWithinDays',
				type: 'number',
				default: 180,
				typeOptions: {
					minValue: 30,
					maxValue: 730,
				},
				displayOptions: {
					show: {
						operation: ['recompete'],
					},
				},
				description: 'Find contracts expiring within this many days',
			},
			{
				displayName: 'Minimum Award Amount',
				name: 'minAwardAmount',
				type: 'number',
				default: 0,
				displayOptions: {
					show: {
						operation: ['recompete', 'contracts'],
					},
				},
				description: 'Minimum contract value in USD',
			},

			// ==========================================
			// SET-ASIDE SCANNER OPTIONS
			// ==========================================
			{
				displayName: 'Set-Aside Type',
				name: 'setAsideType',
				type: 'options',
				options: [
					{ name: 'All Set-Asides', value: 'all' },
					{ name: '8(a) Business Development', value: '8a' },
					{ name: 'HUBZone', value: 'hubzone' },
					{ name: 'SDVOSB (Service-Disabled Veteran)', value: 'sdvosb' },
					{ name: 'WOSB (Women-Owned)', value: 'wosb' },
					{ name: 'EDWOSB (Economically Disadvantaged Women)', value: 'edwosb' },
					{ name: 'Small Business Set-Aside', value: 'small_business' },
					{ name: 'SDB (Small Disadvantaged Business)', value: 'sdb' },
				],
				default: 'all',
				displayOptions: {
					show: {
						operation: ['setAside', 'samOpportunities'],
					},
				},
				description: 'Filter by small business program',
			},

			// ==========================================
			// CONTRACT GROWTH OPTIONS
			// ==========================================
			{
				displayName: 'Minimum Growth Percentage',
				name: 'minGrowthPercent',
				type: 'number',
				default: 200,
				typeOptions: {
					minValue: 100,
					maxValue: 1000,
				},
				displayOptions: {
					show: {
						operation: ['contractGrowth'],
					},
				},
				description: 'Flag contracts that grew by this percentage or more',
			},

			// ==========================================
			// SAM.GOV OPTIONS
			// ==========================================
			{
				displayName: 'SAM.gov API Key',
				name: 'samGovApiKey',
				type: 'string',
				typeOptions: {
					password: true,
				},
				default: '',
				displayOptions: {
					show: {
						operation: ['samOpportunities', 'entityVerify'],
					},
				},
				description: 'Your SAM.gov API key (get free at api.sam.gov)',
			},
			{
				displayName: 'Notice Type',
				name: 'samNoticeType',
				type: 'options',
				options: [
					{ name: 'All Types', value: 'all' },
					{ name: 'Solicitation (RFP/RFQ)', value: 'o' },
					{ name: 'Presolicitation', value: 'p' },
					{ name: 'Combined Synopsis/Solicitation', value: 'k' },
					{ name: 'Sources Sought / RFI', value: 'r' },
					{ name: 'Award Notice', value: 'a' },
				],
				default: 'all',
				displayOptions: {
					show: {
						operation: ['samOpportunities'],
					},
				},
				description: 'Filter SAM.gov notices by type',
			},

			// ==========================================
			// ENTITY VERIFICATION
			// ==========================================
			{
				displayName: 'Entity Name or UEI',
				name: 'recipientName',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: {
						operation: ['entityVerify'],
					},
				},
				description: 'Company name or 12-character UEI to verify',
				placeholder: 'ACME Corporation or ABC123DEF456',
			},

			// ==========================================
			// GET STATUS
			// ==========================================
			{
				displayName: 'Run ID',
				name: 'runId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: {
						operation: ['getStatus'],
					},
				},
				description: 'The ID of the actor run to check',
			},

			// ==========================================
			// ADVANCED OPTIONS
			// ==========================================
			{
				displayName: 'Wait for Completion',
				name: 'waitForCompletion',
				type: 'boolean',
				default: true,
				displayOptions: {
					hide: {
						operation: ['getStatus'],
					},
				},
				description: 'Whether to wait for extraction to complete',
			},
			{
				displayName: 'Advanced Options',
				name: 'advancedOptions',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: {
					hide: {
						operation: ['getStatus', 'entityVerify'],
					},
				},
				options: [
					{
						displayName: 'Recipient Name',
						name: 'recipientName',
						type: 'string',
						default: '',
						description: 'Filter by contractor name',
					},
					{
						displayName: 'Recipient State',
						name: 'recipientState',
						type: 'string',
						default: '',
						description: 'Filter by contractor state (2-letter code)',
						placeholder: 'CO',
					},
					{
						displayName: 'Place of Performance State',
						name: 'placeOfPerformanceState',
						type: 'string',
						default: '',
						description: 'Filter by work location state',
						placeholder: 'CO',
					},
					{
						displayName: 'PSC Code',
						name: 'pscCode',
						type: 'string',
						default: '',
						description: 'Product/Service Code filter',
					},
					{
						displayName: 'Enable Forensic Flags',
						name: 'enableForensicFlags',
						type: 'boolean',
						default: true,
						description: 'Whether to analyze for discrepancies and anomalies',
					},
					{
						displayName: 'Trace Sub-Awards',
						name: 'traceSubAwards',
						type: 'boolean',
						default: false,
						description: 'Whether to extract prime-to-sub contractor relationships',
					},
					{
						displayName: 'Timeout (seconds)',
						name: 'timeout',
						type: 'number',
						default: 300,
						description: 'Maximum time to wait for completion',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const operation = this.getNodeParameter('operation', 0) as string;
		const credentials = await this.getCredentials('apifyApi');

		const baseUrl = 'https://api.apify.com/v2';
		const actorId = 'ai_solutionist~federal-spending-forensic-api';

		for (let i = 0; i < items.length; i++) {
			try {
				if (operation === 'getStatus') {
					const runId = this.getNodeParameter('runId', i) as string;

					const response = await this.helpers.httpRequest({
						method: 'GET',
						url: `${baseUrl}/actor-runs/${runId}`,
						headers: {
							Authorization: `Bearer ${credentials.apiToken}`,
						},
						json: true,
					});

					returnData.push({
						json: {
							runId,
							status: response.data.status,
							startedAt: response.data.startedAt,
							finishedAt: response.data.finishedAt,
							datasetId: response.data.defaultDatasetId,
							isFinished: ['SUCCEEDED', 'FAILED', 'ABORTED', 'TIMED-OUT'].includes(response.data.status),
						},
					});
					continue;
				}

				// Build input payload for actor
				const waitForCompletion = this.getNodeParameter('waitForCompletion', i) as boolean;
				const advancedOptions = this.getNodeParameter('advancedOptions', i, {}) as Record<string, unknown>;

				const input: Record<string, unknown> = {
					searchMode: operation,
					maxResults: this.getNodeParameter('maxResults', i, 50) as number,
					enableForensicFlags: advancedOptions.enableForensicFlags !== false,
				};

				// Add common parameters
				if (['contracts', 'recompete', 'setAside', 'contractGrowth', 'forensicAudit', 'agencies', 'samOpportunities'].includes(operation)) {
					const agency = this.getNodeParameter('agency', i, 'all') as string;
					if (agency !== 'all') {
						input.agency = agency;
					}
				}

				if (['contracts', 'recompete', 'setAside', 'contractGrowth', 'forensicAudit', 'agencies'].includes(operation)) {
					input.fiscalYear = this.getNodeParameter('fiscalYear', i, 2024) as number;
				}

				if (['contracts', 'recompete', 'setAside', 'forensicAudit', 'samOpportunities'].includes(operation)) {
					const keywords = this.getNodeParameter('keywords', i, '') as string;
					if (keywords) {
						input.keywords = keywords;
					}
				}

				if (['contracts', 'setAside', 'samOpportunities'].includes(operation)) {
					const naicsCode = this.getNodeParameter('naicsCode', i, '') as string;
					if (naicsCode) {
						input.naicsCode = naicsCode;
					}
				}

				// Operation-specific parameters
				if (operation === 'recompete') {
					input.expiringWithinDays = this.getNodeParameter('expiringWithinDays', i, 180) as number;
					const minAmount = this.getNodeParameter('minAwardAmount', i, 0) as number;
					if (minAmount > 0) {
						input.minAwardAmount = minAmount;
					}
				}

				if (operation === 'setAside' || operation === 'samOpportunities') {
					const setAsideType = this.getNodeParameter('setAsideType', i, 'all') as string;
					if (setAsideType !== 'all') {
						input.setAsideType = setAsideType;
					}
				}

				if (operation === 'contractGrowth') {
					input.minGrowthPercent = this.getNodeParameter('minGrowthPercent', i, 200) as number;
				}

				if (operation === 'samOpportunities' || operation === 'entityVerify') {
					const samKey = this.getNodeParameter('samGovApiKey', i, '') as string;
					if (samKey) {
						input.samGovApiKey = samKey;
					}
				}

				if (operation === 'samOpportunities') {
					const noticeType = this.getNodeParameter('samNoticeType', i, 'all') as string;
					if (noticeType !== 'all') {
						input.samNoticeType = noticeType;
					}
				}

				if (operation === 'entityVerify') {
					input.recipientName = this.getNodeParameter('recipientName', i) as string;
				}

				// Add advanced options
				if (advancedOptions.recipientName) {
					input.recipientName = advancedOptions.recipientName;
				}
				if (advancedOptions.recipientState) {
					input.recipientState = advancedOptions.recipientState;
				}
				if (advancedOptions.placeOfPerformanceState) {
					input.placeOfPerformanceState = advancedOptions.placeOfPerformanceState;
				}
				if (advancedOptions.pscCode) {
					input.pscCode = advancedOptions.pscCode;
				}
				if (advancedOptions.traceSubAwards) {
					input.traceSubAwards = advancedOptions.traceSubAwards;
				}

				// Start the actor run
				const startResponse = await this.helpers.httpRequest({
					method: 'POST',
					url: `${baseUrl}/acts/${actorId}/runs`,
					headers: {
						Authorization: `Bearer ${credentials.apiToken}`,
						'Content-Type': 'application/json',
					},
					body: input,
					json: true,
				});

				const runId = startResponse.data.id;
				const datasetId = startResponse.data.defaultDatasetId;

				if (!waitForCompletion) {
					returnData.push({
						json: {
							success: true,
							status: 'RUNNING',
							runId,
							datasetId,
							operation,
							message: 'Extraction started. Use "Get Run Status" to check progress.',
						},
					});
					continue;
				}

				// Poll for completion
				const timeout = ((advancedOptions.timeout as number) || 300) * 1000;
				const startTime = Date.now();
				let status = 'RUNNING';

				while (status === 'RUNNING' && Date.now() - startTime < timeout) {
					await new Promise((resolve) => setTimeout(resolve, 5000));

					const statusResponse = await this.helpers.httpRequest({
						method: 'GET',
						url: `${baseUrl}/actor-runs/${runId}`,
						headers: {
							Authorization: `Bearer ${credentials.apiToken}`,
						},
						json: true,
					});

					status = statusResponse.data.status;
				}

				if (status !== 'SUCCEEDED') {
					throw new NodeOperationError(
						this.getNode(),
						`Extraction failed with status: ${status}`,
						{ itemIndex: i }
					);
				}

				// Fetch results
				const resultsResponse = await this.helpers.httpRequest({
					method: 'GET',
					url: `${baseUrl}/datasets/${datasetId}/items`,
					headers: {
						Authorization: `Bearer ${credentials.apiToken}`,
					},
					json: true,
				});

				const results = Array.isArray(resultsResponse) ? resultsResponse : [resultsResponse];

				// Return each result as a separate item
				for (const result of results) {
					returnData.push({
						json: {
							...result,
							_operation: operation,
							_runId: runId,
							_datasetId: datasetId,
						},
					});
				}
			} catch (error) {
				if (this.continueOnFail()) {
					const errorMessage = error instanceof Error ? error.message : String(error);
					returnData.push({
						json: {
							error: errorMessage,
						},
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
