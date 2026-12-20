import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class NexaPilotApi implements ICredentialType {
  name = 'nexaPilotApi';
  displayName = 'NexaPilot API';
  documentationUrl = 'https://nexapilot.xyz/developers';

  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      placeholder: 'np_live_...',
      description:
        'Generate a scoped API key in NexaPilot -> Settings -> Developers (https://nexapilot.xyz/developers).',
    },
    {
      displayName: 'API Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://hynulduftdkfukmviljj.supabase.co/functions/v1/api',
      required: true,
      description: 'Base URL for the NexaPilot REST API (default production endpoint).',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
        Accept: 'application/json',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/v1/customers',
      method: 'GET',
      qs: {
        limit: 1,
      },
    },
  };
}
