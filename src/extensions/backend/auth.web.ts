import { httpClient } from "@wix/essentials";

const HUB_CLIENT_ID = "71872973-83a5-4627-b7b1-eb084a93a016";
const REDIRECT_URI = "https://bridget-uncoddled-unpalatally.ngrok-free.dev/api/hubspot-callback";
const BACKEND_URL = "https://bridget-uncoddled-unpalatally.ngrok-free.dev";

export async function getInstanceId(): Promise<string> {
  const response = await httpClient.fetchWithAuth(
    `${new URL(import.meta.url).origin}/api/get-instanceId`
  );
  return await response.text();
}

export const getHubSpotAuthUrl = async (): Promise<string> => {
  const instanceId = await getInstanceId();

  const scopes = [
    "oauth",
    "crm.objects.contacts.read",
    "crm.objects.contacts.write",
    "crm.schemas.contacts.read",
    "forms",
  ].join(" ");

  const state = btoa(JSON.stringify({ data: instanceId }));

  const params = new URLSearchParams({
    client_id: HUB_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: scopes,
    state,
  });

  return `https://app.hubspot.com/oauth/authorize?${params.toString()}`;
};


export const isHubSpotConnected = async (): Promise<boolean> => {
  try {
    const instanceId = await getInstanceId();
    const res = await fetch(`${BACKEND_URL}/api/status/${instanceId}`, {
      headers: { 'ngrok-skip-browser-warning': 'true' },
    });
    const data = await res.json();
    return data.connected === true;
  } catch {
    return false;
  }
};

export const disconnectHubSpot = async (): Promise<{ success: boolean }> => {
  try {
    const instanceId = await getInstanceId();
    const res = await fetch(`${BACKEND_URL}/api/tokens/${instanceId}`, {
      method: 'DELETE',
      headers: { 'ngrok-skip-browser-warning': 'true' },
    });
    const data = await res.json();
    return { success: data.success === true };
  } catch {
    return { success: false };
  }
};

export const getProperties = async (instanceId: string) => {
  try {
    const res = await fetch(
      `${BACKEND_URL}/api/hubspot/properties?instanceId=${instanceId}`,
      {
        headers: {
          'ngrok-skip-browser-warning': 'true',
          'Content-Type': 'application/json',
        },
      }
    );
    return await res.json();
  } catch {
    return { properties: [] };
  }
};


export async function resolveAccessToken(instanceId: string): Promise<string> {
  const res = await fetch(`${BACKEND_URL}/api/tokens/${instanceId}`, {
    headers: { 'ngrok-skip-browser-warning': 'true' },
  });

  if (!res.ok) throw new Error("[Auth] Not connected or token expired");

  const data = await res.json();
  if (!data.access_token) throw new Error("[Auth] No access token returned");

  return data.access_token;
}

export const getHubSpotForms = async (instanceId: string) => {
  try {
    const res = await fetch(`${BACKEND_URL}/api/hubspot/forms?instanceId=${instanceId}`, {
      headers: { 'ngrok-skip-browser-warning': 'true' },
    });
    return await res.json();
  } catch {
    return { forms: [] };
  }
};

export const getSelectedForm = async (instanceId: string) => {
  try {
    const res = await fetch(`${BACKEND_URL}/api/hubspot/selected-form?instanceId=${instanceId}`, {
      headers: { 'ngrok-skip-browser-warning': 'true' },
    });
    return await res.json();
  } catch {
    return { form_id: null, form_name: null };
  }
};

export const saveSelectedForm = async (instanceId: string, formId: string, formName: string) => {
  try {
    const res = await fetch(`${BACKEND_URL}/api/hubspot/selected-form`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
      body: JSON.stringify({ instanceId, formId, formName }),
    });
    return await res.json();
  } catch {
    return { success: false };
  }
};