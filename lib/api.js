import * as DocumentPicker from 'expo-document-picker';
import { Alert, Platform } from 'react-native';

export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  'https://zealand.net.ng/onlinebanking/api'
).replace(/\/+$/, '');

let authToken = null;
let onUnauthorized = null;

export const setAuthToken = (token) => {
  authToken = token;
};

export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
};

/**
 * Select a receipt using Expo DocumentPicker.
 */
async function pickReceipt() {
  const result = await DocumentPicker.getDocumentAsync({
    type: [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'image/webp',
      'application/pdf',
    ],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  return result.assets[0];
}

/**
 * Shared API request handler.
 */
async function request(
  path,
  { method = 'GET', params, json, form } = {}
) {
  let url = `${API_URL}/${path.replace(/^\/+/, '')}`;

  if (params) {
    const query = Object.entries(params)
      .filter(
        ([, value]) =>
          value !== undefined &&
          value !== null &&
          value !== ''
      )
      .map(
        ([key, value]) =>
          `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
      )
      .join('&');

    if (query) {
      url += `?${query}`;
    }
  }

  const headers = {
    Accept: 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let body;

  if (form) {
    body = form;
  } else if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  }

  let response;

  try {
    response = await fetch(url, {
      method,
      headers,
      body,
    });
  } catch (error) {
    console.error('[API] Network request failed:', error);

    throw new ApiError(
      `Network error: ${
        error?.message || 'Check your connection and try again.'
      }`,
      0
    );
  }

  let data = null;

  try {
    data = await response.json();
  } catch {
    // Server may return an empty or non-JSON response.
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      authToken &&
      typeof onUnauthorized === 'function'
    ) {
      onUnauthorized();
    }

    throw new ApiError(
      data?.error ||
        data?.message ||
        `Request failed with HTTP ${response.status}.`,
      response.status
    );
  }

  return data ?? {};
}

/**
 * Multipart upload through XMLHttpRequest.
 */
function xhrUpload(url, form, headers) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open('POST', url);

    Object.entries(headers).forEach(([key, value]) => {
      xhr.setRequestHeader(key, value);
    });

    xhr.timeout = 60000;

    xhr.onload = () => {
      resolve({
        status: xhr.status,
        body: xhr.responseText,
      });
    };

    xhr.onerror = () => {
      reject(new Error('Could not reach the server.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('The upload timed out.'));
    };

    xhr.send(form);
  });
}

/**
 * Upload an already-selected receipt.
 */
async function uploadReceipt(transactionId, asset) {
  if (!asset) {
    throw new ApiError('Please select a receipt first.', 0);
  }

  const name = (asset.name || 'receipt.jpg').replace(
    /[^\w.-]/g,
    '_'
  );

  const form = new FormData();

  form.append('transaction_id', String(transactionId));

  if (Platform.OS === 'web') {
    if (!asset.file) {
      throw new ApiError('Receipt file is missing.', 0);
    }

    form.append('receipt', asset.file, name);
  } else {
    if (!asset.uri) {
      throw new ApiError(
        'The selected receipt has no file URI. Please select it again.',
        0
      );
    }

    form.append('receipt', {
      uri: asset.uri,
      name,
      type: asset.mimeType || 'application/octet-stream',
    });
  }

  const headers = {
    Accept: 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let result;

  try {
    result = await xhrUpload(
      `${API_URL}/receipt.php`,
      form,
      headers
    );
  } catch (error) {
    throw new ApiError(
      `Network error: ${
        error?.message || 'Check your connection and try again.'
      }`,
      0
    );
  }

  let data = null;

  try {
    data = JSON.parse(result.body);
  } catch {
    // Non-JSON response.
  }

  if (result.status < 200 || result.status >= 300) {
    if (
      result.status === 401 &&
      authToken &&
      typeof onUnauthorized === 'function'
    ) {
      onUnauthorized();
    }

    throw new ApiError(
      data?.error ||
        data?.message ||
        `Request failed with HTTP ${result.status}.`,
      result.status
    );
  }

  return data ?? {};
}

/**
 * Create a new customer.
 * Public endpoint: no authentication token required.
 */
async function registerAccount(fields, passport) {
  if (!passport) {
    throw new ApiError('Please add a passport photograph.', 0);
  }

  const form = new FormData();

  Object.entries(fields).forEach(([key, value]) => {
    form.append(key, String(value ?? ''));
  });

  const name = (
    passport.fileName || 'passport.jpg'
  ).replace(/[^\w.-]/g, '_');

  if (Platform.OS === 'web') {
    if (!passport.file) {
      throw new ApiError('Passport file is missing.', 0);
    }

    form.append('passport', passport.file, name);
  } else {
    form.append('passport', {
      uri: passport.uri,
      name,
      type: passport.mimeType || 'image/jpeg',
    });
  }

  let result;

  try {
    result = await xhrUpload(
      `${API_URL}/register.php`,
      form,
      {
        Accept: 'application/json',
      }
    );
  } catch (error) {
    throw new ApiError(
      `Network error: ${
        error?.message || 'Check your connection and try again.'
      }`,
      0
    );
  }

  let data = null;

  try {
    data = JSON.parse(result.body);
  } catch {
    // Non-JSON response.
  }

  if (result.status < 200 || result.status >= 300) {
    const hint =
      !data &&
      (result.status === 403 || result.status === 404)
        ? ` The server rejected the request before it reached the app (HTTP ${result.status}): check that register.php is uploaded to ${API_URL}/ with 644 permissions.`
        : '';

    throw new ApiError(
      data?.error ||
        data?.message ||
        `Request failed with HTTP ${result.status}.${hint}`,
      result.status
    );
  }

  return data ?? {};
}

/**
 * POS AGENTS
 *
 * Get all POS agents from the pos_agents table.
 * Used by the customer registration FieldOfficer dropdown.
 *
 * Expected endpoint:
 * /pos_agents.php
 *
 * Expected response:
 * {
 *   success: true,
 *   agents: [
 *     { id: 1, name: 'Agent One' }
 *   ]
 * }
 */
async function getPosAgents() {
  const response = await request('pos_agents.php');

  let agents = [];

  if (Array.isArray(response)) {
    agents = response;
  } else if (Array.isArray(response.agents)) {
    agents = response.agents;
  } else if (Array.isArray(response.data)) {
    agents = response.data;
  }

  return agents
    .filter(
      (agent) =>
        agent &&
        agent.id !== undefined &&
        agent.name &&
        String(agent.name).trim() !== ''
    )
    .map((agent) => ({
      id: agent.id,
      name: String(agent.name).trim(),
    }));
}

/**
 * POS agent registration.
 */
async function posRegister(fields) {
  const form = new FormData();

  Object.entries(fields).forEach(([key, value]) => {
    form.append(key, String(value ?? ''));
  });

  const result = await xhrUpload(
    `${API_URL}/pos_register.php`,
    form,
    {
      Accept: 'application/json',
    }
  );

  let data = null;

  try {
    data = JSON.parse(result.body);
  } catch {
    // Non-JSON response.
  }

  if (result.status < 200 || result.status >= 300) {
    throw new ApiError(
      data?.error ||
        data?.message ||
        `Registration failed (${result.status}).`,
      result.status
    );
  }

  return data ?? {};
}

/**
 * Public API methods.
 */
export const api = {
  // POS AGENTS
  getPosAgents,

  // POS REGISTRATION AND LOGIN
  posRegister,

  posLogin: (phone, password) =>
    request('pos_login.php', {
      method: 'POST',
      json: { phone, password },
    }),

  // POS DASHBOARD
  posDashboard: () => request('pos_dashboard.php'),

  // POS TRANSACTION HISTORY
  posHistory: (filters = {}) =>
    request('pos_history.php', {
      params: filters,
    }),

  // POS CUSTOMER
  posCustomer: (PageNumber) =>
    request('pos_customer.php', {
      params: { PageNumber },
    }),

  // POS AUTO PAGE NUMBER (current page for an account number)
  posAccountPage: (AccountNumber) =>
    request('pos_account_page.php', {
      params: { AccountNumber },
    }),

  // POS CUSTOMER PASSBOOK (popup after deposit / withdrawal)
  posPassbook: (PageNumber) =>
    request('pos_passbook.php', {
      params: { PageNumber },
    }),

  // POS DEPOSIT
  posDeposit: (
    AccountNumber,
    PageNumber,
    DepositeAmount,
    Date
  ) =>
    request('pos_post.php', {
      method: 'POST',
      json: {
        AccountNumber,
        PageNumber,
        DepositeAmount,
        Date,
      },
    }),

  // POS WITHDRAWAL
  posWithdraw: (PageNumber, WithdrawAmount, Pin) =>
    request('pos_withdraw.php', {
      method: 'POST',
      json: {
        PageNumber,
        WithdrawAmount,
        Pin,
      },
    }),

  // POS WRONG TRANSACTION DELETION REQUEST
  posDeleteRequest: (amount, PageNumber, Date) =>
    request('pos_delete_request.php', {
      method: 'POST',
      json: {
        amount,
        PageNumber,
        Date,
      },
    }),

  // POS LOGOUT
  posLogout: () =>
    request('pos_logout.php', {
      method: 'POST',
      json: {},
    }),

  // CUSTOMER LOGIN
  login: (access_code) =>
    request('login.php', {
      method: 'POST',
      json: { access_code },
    }),

  logout: () =>
    request('logout.php', {
      method: 'POST',
    }),

  // CUSTOMER DASHBOARD
  dashboard: (search_date) =>
    request('dashboard.php', {
      params: { search_date },
    }),

  // PAYMENT
  submitPayment: (amount) =>
    request('payment.php', {
      method: 'POST',
      json: { amount },
    }),

  // WITHDRAWAL
  withdraw: (
    PageNumber,
    WithdrawalAmount,
    Password,
    BankAccNo
  ) =>
    request('withdraw.php', {
      method: 'POST',
      json: {
        PageNumber,
        WithdrawalAmount,
        Password,
        BankAccNo,
      },
    }),

  withdrawAll: () =>
    request('withdraw_all.php', {
      method: 'POST',
      json: {},
    }),

  // INITIAL DEPOSIT
  initialDeposit: (initial_amount) =>
    request('initial_deposit.php', {
      method: 'POST',
      json: { initial_amount },
    }),

  // CHANGE ACCESS CODE
  changeCode: (new_access_code) =>
    request('change_code.php', {
      method: 'POST',
      json: { new_access_code },
    }),

  // RECEIPT UPLOAD
  uploadReceipt,

  // CUSTOMER REGISTRATION
  registerAccount,

  /**
   * Select and upload a receipt in one call.
   */
  async pickAndUploadReceipt(transactionId) {
    try {
      const asset = await pickReceipt();

      if (!asset) {
        return null;
      }

      return await uploadReceipt(transactionId, asset);
    } catch (error) {
      console.error('Receipt upload failed:', error);

      if (Platform.OS !== 'web') {
        Alert.alert(
          'Upload failed',
          error.message || 'Unable to upload receipt.'
        );
      }

      throw error;
    }
  },
};