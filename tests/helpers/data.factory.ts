export class TestDataFactory {
  static createCustomerPayload(overrides: Partial<any> = {}) {
    const timestamp = Date.now();
    return {
      name: `Automation Test Corp ${timestamp}`,
      email: `finance_${timestamp}@automatedcorp.io`,
      industry: 'Quantitative Trading',
      account_balance: 750000.0,
      risk_score: 18,
      status: 'ACTIVE',
      ...overrides,
    };
  }

  static createFinancialPayload(overrides: Partial<any> = {}) {
    const timestamp = Date.now();
    return {
      referenceNo: `AUTOTX-${timestamp}`,
      type: 'INVOICE',
      amount: 150000.0,
      currency: 'USD',
      status: 'COMPLETED',
      description: `Automated test invoice generated at ${new Date().toISOString()}`,
      ...overrides,
    };
  }

  static createReportPayload(overrides: Partial<any> = {}) {
    const timestamp = Date.now();
    return {
      title: `Automated Security Audit Report ${timestamp}`,
      type: 'QUARTERLY_SUMMARY',
      period: 'Q3 2026',
      ...overrides,
    };
  }
}
