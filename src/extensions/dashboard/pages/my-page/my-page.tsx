import { useEffect, useState, type FC } from 'react';
import {
  Page,
  WixDesignSystemProvider,
  Card,
  Button,
  Table,
  Dropdown,
  Loader,
  Badge,
  Box,
  Text,
  Divider,
  AddItem,
  Notification,
} from '@wix/design-system';
import '@wix/design-system/styles.global.css';
import { httpClient } from '@wix/essentials';
import {
  getHubSpotAuthUrl,
  isHubSpotConnected,
  disconnectHubSpot,
  getProperties, getHubSpotForms, getSelectedForm, saveSelectedForm, getInstanceId
} from '../../../backend/auth.web';
import {
  getFieldMappings,
  saveFieldMappings,
} from '../../../backend/fieldMapping.web';

// ─── Types ────────────────────────────────────────────────────────────────────

interface FieldMappingRow {
  _id?: string;
  wixField: string;
  hubspotProperty: string;
  syncDirection: string;
  transform: string;
}

interface HubSpotProperty {
  name: string;
  label: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const WIX_FIELDS = [
  { id: 'name.first', value: 'First Name' },
  { id: 'name.last', value: 'Last Name' },
  { id: 'emails.email', value: 'Email' },
  { id: 'phones.phone', value: 'Phone' },
];

const SYNC_DIRECTIONS = [
  { id: 'wix-to-hubspot', value: 'Wix → HubSpot' },
  { id: 'hubspot-to-wix', value: 'HubSpot → Wix' },
  { id: 'bidirectional', value: 'Bidirectional ↔' },
];

const TRANSFORMS = [
  { id: '', value: 'None' },
  { id: 'trim', value: 'Trim' },
  { id: 'lowercase', value: 'Lowercase' },
  { id: 'uppercase', value: 'Uppercase' },
  { id: 'trim_lowercase', value: 'Trim + Lowercase' },
];

const FALLBACK_HUBSPOT_PROPERTIES = [
  { name: 'firstname', label: 'First Name' },
  { name: 'lastname', label: 'Last Name' },
  { name: 'email', label: 'Email' },
  { name: 'phone', label: 'Phone Number' },
  { name: 'company', label: 'Company' },
  { name: 'website', label: 'Website' },
];

// ─── Component ────────────────────────────────────────────────────────────────

const DashboardPage: FC = () => {
  const [connected, setConnected] = useState(false);
  const [connectLoading, setConnectLoading] = useState(false);
  const [checkingConnection, setCheckingConnection] = useState(true);
  const [mappings, setMappings] = useState<FieldMappingRow[]>([]);
  const [hubspotProperties, setHubspotProperties] = useState<HubSpotProperty[]>([]);
  const [savingMappings, setSavingMappings] = useState(false);
  const [loadingMappings, setLoadingMappings] = useState(false);
  const [notification, setNotification] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'error' | 'warning';
  }>({ show: false, message: '', type: 'success' });
  const [forms, setForms] = useState<{ id: string; name: string }[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string>('');
  const [savingForm, setSavingForm] = useState(false);

  // ─── On Mount ──────────────────────────────────────────────────────────────

  useEffect(() => {
    checkConnection();
  }, []);

  // useEffect(() => {
  //   if (connected) {
  //     loadFieldMappings();
  //     loadHubSpotProperties();
  //   }
  // }, [connected]);

  useEffect(() => {
    if (connected) {
      loadFieldMappings();
      loadHubSpotProperties();
      // add these two:
      const init = async () => {
        const instanceRes = await httpClient.fetchWithAuth(
          `${new URL(import.meta.url).origin}/api/get-instanceId`
        );
        const instanceId = await instanceRes.text();
        loadForms(instanceId);
        loadSelectedForm(instanceId);
      };
      init();
    }
  }, [connected]);

  // ─── Helpers ───────────────────────────────────────────────────────────────
  async function loadForms(instanceId: string) {
    const result = await getHubSpotForms(instanceId);
    setForms(result.forms ?? []);
  }

  async function loadSelectedForm(instanceId: string) {
    const result = await getSelectedForm(instanceId);
    if (result.form_id) setSelectedFormId(result.form_id);
  }

  async function handleSaveForm() {
    const instanceId = await getInstanceId(); // you already have this helper
    const form = forms.find(f => f.id === selectedFormId);
    if (!form) return;
    setSavingForm(true);
    await saveSelectedForm(instanceId, form.id, form.name);
    showNotification('Form saved!', 'success');
    setSavingForm(false);
  }

  function showNotification(
    message: string,
    type: 'success' | 'error' | 'warning'
  ) {
    setNotification({ show: true, message, type });
    setTimeout(
      () => setNotification((n) => ({ ...n, show: false })),
      4000
    );
  }


  async function checkConnection() {
    try {
      setCheckingConnection(true);
      const result = await isHubSpotConnected();
      setConnected(result);
    } catch {
      setConnected(false);
    } finally {
      setCheckingConnection(false);
    }
  }

  async function handleConnect() {
    try {
      setConnectLoading(true);
      const url = await getHubSpotAuthUrl();

      // Open popup
      const popup = window.open(url, '_blank', 'width=600,height=700');

      // Listen for success/error message from callback page
      const handleMessage = async (event: MessageEvent) => {
        if (event.data?.type === 'HUBSPOT_AUTH_SUCCESS') {
          window.removeEventListener('message', handleMessage);
          setConnected(true);
          setConnectLoading(false);
          showNotification('HubSpot connected successfully!', 'success');
        } else if (event.data?.type === 'HUBSPOT_AUTH_ERROR') {
          window.removeEventListener('message', handleMessage);
          setConnectLoading(false);
          showNotification(`Connection failed: ${event.data.error}`, 'error');
        }
      };

      window.addEventListener('message', handleMessage);

      // Fallback — if popup closed manually
      const checkClosed = setInterval(() => {
        if (popup?.closed) {
          clearInterval(checkClosed);
          window.removeEventListener('message', handleMessage);
          setConnectLoading(false);
        }
      }, 1000);

    } catch {
      showNotification('Failed to connect HubSpot', 'error');
      setConnectLoading(false);
    }
  }


  async function handleDisconnect() {
    try {
      setConnectLoading(true);
      await disconnectHubSpot();
      setConnected(false);
      setMappings([]);
      showNotification('HubSpot disconnected', 'warning');
    } catch {
      showNotification('Failed to disconnect HubSpot', 'error');
    } finally {
      setConnectLoading(false);
    }
  }

  // ─── Field Mappings ────────────────────────────────────────────────────────

  async function loadFieldMappings() {
    try {
      setLoadingMappings(true);
      const result = await getFieldMappings();
      setMappings(result);
    } catch {
      showNotification('Failed to load field mappings', 'error');
    } finally {
      setLoadingMappings(false);
    }
  }

  async function loadHubSpotProperties() {
    try {
      const baseUrl = new URL(import.meta.url).origin;

      // Get instanceId first
      const instanceRes = await httpClient.fetchWithAuth(
        `${baseUrl}/api/get-instanceId`
      );
      const instanceId = await instanceRes.text();
      console.log("instanceId", instanceId);

      const res = await getProperties(instanceId)

      console.log("daataa", res);

      setHubspotProperties(res.properties ?? FALLBACK_HUBSPOT_PROPERTIES);
    } catch {
      setHubspotProperties(FALLBACK_HUBSPOT_PROPERTIES);
    }
  }

  function handleAddRow() {
    setMappings((prev) => [
      ...prev,
      {
        wixField: '',
        hubspotProperty: '',
        syncDirection: 'bidirectional',
        transform: '',
      },
    ]);
  }

  function handleRemoveRow(index: number) {
    setMappings((prev) => prev.filter((_, i) => i !== index));
  }

  function handleRowChange(
    index: number,
    field: keyof FieldMappingRow,
    value: string
  ) {
    setMappings((prev) =>
      prev.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      )
    );
  }

  async function handleSaveMappings() {
    // Validate no empty rows
    const hasEmptyRows = mappings.some(
      (m) => !m.wixField || !m.hubspotProperty || !m.syncDirection
    );
    if (hasEmptyRows) {
      showNotification('Please fill in all fields before saving', 'warning');
      return;
    }

    // Validate no duplicate HubSpot property + direction
    const seen = new Set<string>();
    for (const m of mappings) {
      const key = `${m.hubspotProperty}_${m.syncDirection}`;
      if (seen.has(key)) {
        showNotification(
          `"${m.hubspotProperty}" is mapped twice with the same direction`,
          'error'
        );
        return;
      }
      seen.add(key);
    }

    try {
      setSavingMappings(true);
      const result = await saveFieldMappings(mappings);
      if (result.success) {
        showNotification('Field mappings saved!', 'success');
      } else {
        showNotification('Failed to save mappings', 'error');
      }
    } catch {
      showNotification('Failed to save mappings', 'error');
    } finally {
      setSavingMappings(false);
    }
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  const hubspotPropertyOptions = hubspotProperties.map((p) => ({
    id: p.name,
    value: p.label,
  }));

  return (
    <WixDesignSystemProvider features={{ newColorsBranding: true }}>
      <Page>
        <Page.Header
          title="HubSpot Integration"
          subtitle="Connect your HubSpot account and configure contact sync"
        />
        <Page.Content>

          {/* ── Notification ── */}
          <Notification
            show={notification.show}
            theme={
              notification.type === 'success'
                ? 'success'
                : notification.type === 'error'
                  ? 'error'
                  : 'warning'
            }
          >
            <Notification.TextLabel>
              {notification.message}
            </Notification.TextLabel>
            <Notification.CloseButton />
          </Notification>

          {/* ── Connection Card ── */}
          <Card>
            <Card.Header
              title="HubSpot Connection"
              suffix={
                checkingConnection ? (
                  <Loader size="tiny" />
                ) : (
                  <Badge skin={connected ? 'success' : 'neutralLight'}>
                    {connected ? 'Connected' : 'Not Connected'}
                  </Badge>
                )
              }
            />
            <Card.Divider />
            <Card.Content>
              <Box gap="12px" direction="vertical">
                <Text>
                  {connected
                    ? 'Your HubSpot account is connected. Contacts will sync automatically.'
                    : 'Connect your HubSpot account to start syncing contacts.'}
                </Text>
                {connected ? (
                  <Button
                    skin="destructive"
                    priority="secondary"
                    onClick={handleDisconnect}
                    disabled={connectLoading}
                  >
                    {connectLoading ? 'Disconnecting...' : 'Disconnect HubSpot'}
                  </Button>
                ) : (
                  <Button
                    onClick={handleConnect}
                    disabled={connectLoading || checkingConnection}
                  >
                    {connectLoading ? 'Connecting...' : 'Connect HubSpot'}
                  </Button>
                )}
              </Box>
            </Card.Content>
          </Card>

          <Box height="24px" />

          {connected && (
            <Card>
              <Card.Header
                title="HubSpot Form"
                subtitle="Select a HubSpot form to embed on your Wix pages"
                suffix={
                  <Button
                    priority="secondary"
                    onClick={handleSaveForm}
                    disabled={savingForm || !selectedFormId}
                  >
                    {savingForm ? 'Saving...' : 'Save Form'}
                  </Button>
                }
              />
              <Card.Divider />
              <Card.Content>
                <Box direction="vertical" gap="12px">
                  <Text>Choose which HubSpot form your visitors will see:</Text>
                  <Dropdown
                    placeholder="Select a form"
                    options={forms.map(f => ({ id: f.id, value: f.name }))}
                    selectedId={selectedFormId}
                    onSelect={(option) => setSelectedFormId(String(option.id))}
                  />
                </Box>
              </Card.Content>
            </Card>
          )}

          {/* ── Field Mapping Card ── */}
          {connected && (
            <Card>
              <Card.Header
                title="Field Mapping"
                subtitle="Map Wix contact fields to HubSpot properties"
                suffix={
                  <Button
                    priority="secondary"
                    onClick={handleSaveMappings}
                    disabled={savingMappings || loadingMappings}
                  >
                    {savingMappings ? 'Saving...' : 'Save Mappings'}
                  </Button>
                }
              />
              <Card.Divider />
              <Card.Content>
                {loadingMappings ? (
                  <Box align="center" padding="24px">
                    <Loader size="medium" />
                  </Box>
                ) : (
                  <>
                    <Table
                      data={mappings}
                      columns={[
                        {
                          title: 'Wix Field',
                          render: (row: FieldMappingRow, index: number) => (
                            <Dropdown
                              placeholder="Select Wix field"
                              options={WIX_FIELDS}
                              selectedId={row.wixField}
                              onSelect={(option) =>
                                handleRowChange(
                                  index,
                                  'wixField',
                                  String(option.id)
                                )
                              }
                            />
                          ),
                        },
                        {
                          title: 'HubSpot Property',
                          render: (row: FieldMappingRow, index: number) => (
                            <Dropdown
                              placeholder="Select HubSpot property"
                              options={hubspotPropertyOptions}
                              selectedId={row.hubspotProperty}
                              onSelect={(option) =>
                                handleRowChange(
                                  index,
                                  'hubspotProperty',
                                  String(option.id)
                                )
                              }
                            />
                          ),
                        },
                        {
                          title: 'Sync Direction',
                          render: (row: FieldMappingRow, index: number) => (
                            <Dropdown
                              placeholder="Select direction"
                              options={SYNC_DIRECTIONS}
                              selectedId={row.syncDirection}
                              onSelect={(option) =>
                                handleRowChange(
                                  index,
                                  'syncDirection',
                                  String(option.id)
                                )
                              }
                            />
                          ),
                        },
                        {
                          title: 'Transform',
                          render: (row: FieldMappingRow, index: number) => (
                            <Dropdown
                              placeholder="None"
                              options={TRANSFORMS}
                              selectedId={row.transform ?? ''}
                              onSelect={(option) =>
                                handleRowChange(
                                  index,
                                  'transform',
                                  String(option.id)
                                )
                              }
                            />
                          ),
                        },
                        {
                          title: '',
                          render: (_: FieldMappingRow, index: number) => (
                            <Button
                              skin="destructive"
                              priority="secondary"
                              size="small"
                              onClick={() => handleRemoveRow(index)}
                            >
                              Remove
                            </Button>
                          ),
                        },
                      ]}
                    >
                      <Table.Content />
                    </Table>

                    <Divider />

                    <AddItem onClick={handleAddRow}>
                      Add Field Mapping
                    </AddItem>
                  </>
                )}
              </Card.Content>
            </Card>
          )}

        </Page.Content>
      </Page>
    </WixDesignSystemProvider>
  );
};

export default DashboardPage;