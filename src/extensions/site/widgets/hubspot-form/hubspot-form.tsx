import { httpClient } from "@wix/essentials";

const BACKEND_URL = "https://bridget-uncoddled-unpalatally.ngrok-free.dev";

class HubSpotFormElement extends HTMLElement {
  static get observedAttributes() {
    return ['title-text'];
  }
  private instanceId: string = '';
  connectedCallback() {
    this.render();
    this.loadForm();
  }

  attributeChangedCallback() {
    this.render();
  }

  async loadForm() {
    try {
      // Step 1 — get instanceId
      const instanceRes = await httpClient.fetchWithAuth(
        `${new URL(import.meta.url).origin}/api/get-instanceId`
      );
      this.instanceId = await instanceRes.text();
      // Step 2 — get portal ID and form ID in parallel
      const [portalRes, formRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/hubspot/portal?instanceId=${this.instanceId}`, {
          headers: { 'ngrok-skip-browser-warning': 'true' },
        }),
        fetch(`${BACKEND_URL}/api/hubspot/selected-form?instanceId=${this.instanceId}`, {
          headers: { 'ngrok-skip-browser-warning': 'true' },
        }),
      ]);

      const { portalId } = await portalRes.json();
      const { form_id: formId } = await formRes.json();

      if (!portalId || !formId) {
        this.showError('No form configured. Please set up a form in the dashboard.');
        return;
      }

      this.embedForm(portalId, formId);
    } catch (e) {
      this.showError('Failed to load form. Please try again later.');
      console.error('[HubSpotForm] loadForm error:', e);
    }
  }

  embedForm(portalId: string, formId: string) {
    const container = this.querySelector<HTMLElement>('#hs-form-container');
    if (!container) return;

    // Show loading state
    container.innerHTML = `<p style="color:#888; font-size:14px;">Loading form…</p>`;

    // Load HubSpot embed script if not already loaded
    const scriptId = 'hs-forms-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://js.hsforms.net/forms/embed/v2.js';
      script.charset = 'utf-8';
      script.type = 'text/javascript';
      script.onload = () => this.createForm(portalId, formId, container);
      document.head.appendChild(script);
    } else {
      // Script already loaded
      this.createForm(portalId, formId, container);
    }
  }

  createForm(portalId: string, formId: string, container: HTMLElement) {
    // container.innerHTML = ''; // clear loading text

    // (window as any).hbspt.forms.create({
    //   portalId,
    //   formId,
    //   target: '#hs-form-container',
    //   onFormSubmit: () => {
    //     // Step 5 — observability (we'll wire this up next)
    //     console.log('[HubSpotForm] Form submitted', { formId, portalId });
    //   },
    // });
    container.innerHTML = '';

    (window as any).hbspt.forms.create({
      portalId,
      formId,
      target: '#hs-form-container',
      onFormSubmit: () => {
        fetch(`${BACKEND_URL}/api/hubspot/form-submission-event`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true',
          },
          body: JSON.stringify({
            instanceId: this.instanceId,  // we'll store this on the class
            formId,
            pageUrl: window.location.href,
          }),
        }).catch(e => console.error('[HubSpotForm] Failed to log submission:', e));
      },
    });
  }

  showError(message: string) {
    const container = this.querySelector<HTMLElement>('#hs-form-container');
    if (container) {
      container.innerHTML = `
        <p style="color:#e53935; font-size:14px; padding:16px;">${message}</p>
      `;
    }
  }

  render() {
    const title = this.getAttribute('title-text') || 'Contact Us';
    this.innerHTML = `
      <div style="
        font-family: Arial, sans-serif;
        padding: 24px;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        background: #fff;
        min-height: 200px;
      ">
        <h2 style="font-size:20px; color:#1a1a2e; margin-bottom:16px;">${title}</h2>
        <div id="hs-form-container">
          <p style="color:#888; font-size:14px;">Initializing…</p>
        </div>
      </div>
    `;
  }
}

export default HubSpotFormElement;