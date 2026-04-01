import { extensions } from '@wix/astro/builders';

export default extensions.customElement({
  id: '341f44ee-d77e-4da9-b3fb-465f2e7d6fab',
  name: 'hubspot-form',
  width: {
    defaultWidth: 450,
    allowStretch: true
  },
  height: {
    defaultHeight: 250
  },
  installation: {
    autoAdd: true
  },
  presets: [
    {
      id: 'a74ab04b-4827-42c1-ab0b-59b5c427d767',
      name: 'HubSpot Form',
      thumbnailUrl: '{{BASE_URL}}/hubspot-form-thumbnail.png',
    },
  ],
  
  tagName: 'hubspot-form',
  element: './extensions/site/widgets/hubspot-form/hubspot-form.tsx',
  settings: './extensions/site/widgets/hubspot-form/hubspot-form.panel.tsx',
});
