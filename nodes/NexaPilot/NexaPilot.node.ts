import type {
  IDataObject,
  IExecuteFunctions,
  IHttpRequestMethods,
  IHttpRequestOptions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

const CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'TRY',
  'INR',
  'AUD',
  'CAD',
  'CHF',
  'AED',
  'SGD',
  'JPY',
  'SEK',
  'NOK',
  'DKK',
  'PLN',
  'BRL',
  'MXN',
];

const AMOUNT_PATTERN = /^\d+(?:\.\d{1,2})?$/;

function parsePositiveAmount(raw: unknown, field: string, node: ReturnType<IExecuteFunctions['getNode']>, itemIndex: number): number {
  const normalized = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';
  if (!AMOUNT_PATTERN.test(normalized)) {
    throw new NodeOperationError(
      node,
      `${field} must be a positive number with up to 2 decimal places.`,
      { itemIndex },
    );
  }
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) {
    throw new NodeOperationError(node, `${field} must be greater than 0.`, { itemIndex });
  }
  return value;
}

export class NexaPilot implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'NexaPilot',
    name: 'nexaPilot',
    icon: 'file:nexapilot.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
    description:
      'Automate B2B overdue invoice follow-ups (Email, WhatsApp & SMS), payment promises, and accounts receivable reconciliation with NexaPilot.',
    defaults: {
      name: 'NexaPilot',
    },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [
      {
        name: 'nexaPilotApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Customer', value: 'customer' },
          { name: 'Invoice', value: 'invoice' },
          { name: 'Payment', value: 'payment' },
          { name: 'Payment Promise', value: 'promise' },
        ],
        default: 'invoice',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['customer'] } },
        options: [
          { name: 'Create', value: 'create', action: 'Create a customer' },
          { name: 'List', value: 'list', action: 'List customers' },
        ],
        default: 'list',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['invoice'] } },
        options: [
          { name: 'Create', value: 'create', action: 'Create an invoice' },
          { name: 'List', value: 'list', action: 'List invoices' },
        ],
        default: 'list',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['payment'] } },
        options: [
          { name: 'Record', value: 'record', action: 'Record a full or partial payment' },
        ],
        default: 'record',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['promise'] } },
        options: [
          { name: 'List', value: 'list', action: 'List payment promises' },
        ],
        default: 'list',
      },
      // Customer: Create
      {
        displayName: 'Contact Name',
        name: 'customerName',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['customer'], operation: ['create'] } },
      },
      {
        displayName: 'Company Name',
        name: 'company',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['customer'], operation: ['create'] } },
      },
      {
        displayName: 'Billing Email',
        name: 'email',
        type: 'string',
        placeholder: 'billing@company.com',
        default: '',
        displayOptions: { show: { resource: ['customer'], operation: ['create'] } },
      },
      {
        displayName: 'Phone (E.164 for WhatsApp/SMS)',
        name: 'phone',
        type: 'string',
        placeholder: '+14155551234',
        default: '',
        displayOptions: { show: { resource: ['customer'], operation: ['create'] } },
      },
      {
        displayName: 'Notes',
        name: 'notes',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['customer', 'invoice'], operation: ['create'] } },
      },
      // Invoice: Create
      {
        displayName: 'Customer ID (UUID)',
        name: 'customerId',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['invoice'], operation: ['create'] } },
      },
      {
        displayName: 'Invoice Number',
        name: 'invoiceNumber',
        type: 'string',
        required: true,
        placeholder: 'INV-2026-104',
        default: '',
        displayOptions: { show: { resource: ['invoice'], operation: ['create'] } },
      },
      {
        displayName: 'Amount',
        name: 'amount',
        type: 'number',
        required: true,
        default: 0,
        description: 'Positive amount with up to 2 decimal places.',
        displayOptions: { show: { resource: ['invoice', 'payment'], operation: ['create', 'record'] } },
      },
      {
        displayName: 'Due Date (YYYY-MM-DD)',
        name: 'dueDate',
        type: 'string',
        required: true,
        placeholder: '2026-12-31',
        default: '',
        displayOptions: { show: { resource: ['invoice'], operation: ['create'] } },
      },
      {
        displayName: 'Issue Date (YYYY-MM-DD)',
        name: 'issueDate',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['invoice'], operation: ['create'] } },
      },
      {
        displayName: 'Currency',
        name: 'currency',
        type: 'options',
        options: CURRENCIES.map((code) => ({ name: code, value: code })),
        default: 'USD',
        displayOptions: { show: { resource: ['invoice'], operation: ['create'] } },
      },
      {
        displayName: 'Payment Link (https://)',
        name: 'paymentLink',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['invoice'], operation: ['create'] } },
      },
      // Invoice: List filter
      {
        displayName: 'Status Filter',
        name: 'status',
        type: 'options',
        options: [
          { name: 'All', value: '' },
          { name: 'Open', value: 'open' },
          { name: 'Overdue', value: 'overdue' },
          { name: 'Partial', value: 'partial' },
          { name: 'Paid', value: 'paid' },
          { name: 'Cancelled', value: 'cancelled' },
        ],
        default: 'overdue',
        displayOptions: { show: { resource: ['invoice'], operation: ['list'] } },
      },
      // Payment: Record
      {
        displayName: 'Invoice ID (UUID)',
        name: 'invoiceId',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['payment'], operation: ['record'] } },
      },
      {
        displayName: 'Payment Date (YYYY-MM-DD)',
        name: 'paidAt',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['payment'], operation: ['record'] } },
      },
      {
        displayName: 'Payment Method',
        name: 'method',
        type: 'string',
        placeholder: 'bank_transfer',
        default: '',
        displayOptions: { show: { resource: ['payment'], operation: ['record'] } },
      },
      {
        displayName: 'Reference / Note',
        name: 'paymentNote',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['payment'], operation: ['record'] } },
      },
      // List pagination
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        typeOptions: { minValue: 1, maxValue: 1000 },
        default: 100,
        displayOptions: { show: { operation: ['list'] } },
      },
      {
        displayName: 'Offset',
        name: 'offset',
        type: 'number',
        typeOptions: { minValue: 0, maxValue: 1000000 },
        default: 0,
        displayOptions: { show: { operation: ['list'] } },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];
    const credentials = await this.getCredentials('nexaPilotApi');
    const baseUrl = String(credentials.baseUrl || 'https://hynulduftdkfukmviljj.supabase.co/functions/v1/api').replace(/\/+$/, '');

    for (let i = 0; i < items.length; i++) {
      try {
        const resource = this.getNodeParameter('resource', i) as string;
        const operation = this.getNodeParameter('operation', i) as string;

        let method: IHttpRequestMethods = 'GET';
        let path = '/v1/invoices';
        const qs: Record<string, string | number> = {};
        let body: Record<string, unknown> | undefined;

        if (resource === 'customer' && operation === 'list') {
          path = '/v1/customers';
          qs.limit = this.getNodeParameter('limit', i) as number;
          qs.offset = this.getNodeParameter('offset', i) as number;
        } else if (resource === 'customer' && operation === 'create') {
          method = 'POST';
          path = '/v1/customers';
          const company = (this.getNodeParameter('company', i) as string).trim();
          const email = (this.getNodeParameter('email', i) as string).trim();
          const phone = (this.getNodeParameter('phone', i) as string).trim();
          const notes = (this.getNodeParameter('notes', i) as string).trim();
          body = {
            name: (this.getNodeParameter('customerName', i) as string).trim(),
            ...(company ? { company } : {}),
            ...(email ? { email } : {}),
            ...(phone ? { phone } : {}),
            ...(notes ? { notes } : {}),
          };
        } else if (resource === 'invoice' && operation === 'list') {
          path = '/v1/invoices';
          qs.limit = this.getNodeParameter('limit', i) as number;
          qs.offset = this.getNodeParameter('offset', i) as number;
          const status = this.getNodeParameter('status', i) as string;
          if (status) qs.status = status;
        } else if (resource === 'invoice' && operation === 'create') {
          method = 'POST';
          path = '/v1/invoices';
          const issueDate = (this.getNodeParameter('issueDate', i) as string).trim();
          const paymentLink = (this.getNodeParameter('paymentLink', i) as string).trim();
          const notes = (this.getNodeParameter('notes', i) as string).trim();
          body = {
            customer_id: (this.getNodeParameter('customerId', i) as string).trim(),
            number: (this.getNodeParameter('invoiceNumber', i) as string).trim(),
            amount: parsePositiveAmount(this.getNodeParameter('amount', i), 'Amount', this.getNode(), i),
            due_date: (this.getNodeParameter('dueDate', i) as string).trim(),
            currency: this.getNodeParameter('currency', i) as string,
            ...(issueDate ? { issue_date: issueDate } : {}),
            ...(paymentLink ? { payment_link: paymentLink } : {}),
            ...(notes ? { notes } : {}),
          };
        } else if (resource === 'payment' && operation === 'record') {
          method = 'POST';
          path = '/v1/payments';
          const paidAt = (this.getNodeParameter('paidAt', i) as string).trim();
          const methodName = (this.getNodeParameter('method', i) as string).trim();
          const note = (this.getNodeParameter('paymentNote', i) as string).trim();
          body = {
            invoice_id: (this.getNodeParameter('invoiceId', i) as string).trim(),
            amount: parsePositiveAmount(this.getNodeParameter('amount', i), 'Amount', this.getNode(), i),
            ...(paidAt ? { paid_at: paidAt } : {}),
            ...(methodName ? { method: methodName } : {}),
            ...(note ? { note } : {}),
          };
        } else if (resource === 'promise' && operation === 'list') {
          path = '/v1/promises';
          qs.limit = this.getNodeParameter('limit', i) as number;
          qs.offset = this.getNodeParameter('offset', i) as number;
        }

        const options: IHttpRequestOptions = {
          method,
          url: `${baseUrl}${path}`,
          qs,
          body,
          json: true,
        };

        const response = await this.helpers.httpRequestWithAuthentication.call(
          this,
          'nexaPilotApi',
          options,
        );

        returnData.push({
          json: response as IDataObject,
          pairedItem: { item: i },
        });
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: { error: error instanceof Error ? error.message : String(error) },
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
