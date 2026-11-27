import { APIRequestContext, APIResponse, request } from '@playwright/test';
import { TEST_USERS } from '../fixtures/test-users';

export class ApiHelper {
  private baseURL: string;
  private tokens: Map<string, string> = new Map();

  constructor(baseURL: string = 'http://localhost:4000/api') {
    this.baseURL = baseURL;
  }

  clearTokens() {
    this.tokens.clear();
  }

  async getToken(userKey: keyof typeof TEST_USERS, requestContext?: APIRequestContext, forceNew: boolean = false): Promise<string> {
    if (!forceNew && this.tokens.has(userKey)) {
      return this.tokens.get(userKey)!;
    }

    const user = TEST_USERS[userKey];
    const context = requestContext || (await request.newContext());
    const response = await context.post(`${this.baseURL}/auth/login`, {
      data: {
        email: user.email,
        password: user.password,
      },
    });

    if (!response.ok()) {
      throw new Error(`Failed to authenticate as ${userKey}: ${await response.text()}`);
    }

    const data = await response.json();
    this.tokens.set(userKey, data.accessToken);
    return data.accessToken;
  }

  async get(
    endpoint: string,
    userKey?: keyof typeof TEST_USERS,
    options: { params?: Record<string, string>; headers?: Record<string, string> } = {}
  ): Promise<APIResponse> {
    const context = await request.newContext();
    const headers: Record<string, string> = { ...options.headers };

    if (userKey) {
      const token = await this.getToken(userKey, context);
      headers['Authorization'] = `Bearer ${token}`;
    }

    return await context.get(`${this.baseURL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
      headers,
      params: options.params,
    });
  }

  async post(
    endpoint: string,
    data: any,
    userKey?: keyof typeof TEST_USERS,
    options: { headers?: Record<string, string> } = {}
  ): Promise<APIResponse> {
    const context = await request.newContext();
    const headers: Record<string, string> = { ...options.headers };

    if (userKey) {
      const token = await this.getToken(userKey, context);
      headers['Authorization'] = `Bearer ${token}`;
    }

    return await context.post(`${this.baseURL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
      headers,
      data,
    });
  }

  async put(
    endpoint: string,
    data: any,
    userKey?: keyof typeof TEST_USERS,
    options: { headers?: Record<string, string> } = {}
  ): Promise<APIResponse> {
    const context = await request.newContext();
    const headers: Record<string, string> = { ...options.headers };

    if (userKey) {
      const token = await this.getToken(userKey, context);
      headers['Authorization'] = `Bearer ${token}`;
    }

    return await context.put(`${this.baseURL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
      headers,
      data,
    });
  }

  async patch(
    endpoint: string,
    data: any,
    userKey?: keyof typeof TEST_USERS,
    options: { headers?: Record<string, string> } = {}
  ): Promise<APIResponse> {
    const context = await request.newContext();
    const headers: Record<string, string> = { ...options.headers };

    if (userKey) {
      const token = await this.getToken(userKey, context);
      headers['Authorization'] = `Bearer ${token}`;
    }

    return await context.patch(`${this.baseURL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
      headers,
      data,
    });
  }

  async delete(
    endpoint: string,
    userKey?: keyof typeof TEST_USERS,
    options: { headers?: Record<string, string> } = {}
  ): Promise<APIResponse> {
    const context = await request.newContext();
    const headers: Record<string, string> = { ...options.headers };

    if (userKey) {
      const token = await this.getToken(userKey, context);
      headers['Authorization'] = `Bearer ${token}`;
    }

    return await context.delete(`${this.baseURL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
      headers,
    });
  }
}
