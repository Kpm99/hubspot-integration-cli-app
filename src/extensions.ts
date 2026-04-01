import { app } from '@wix/astro/builders';
import myPage from './extensions/dashboard/pages/my-page/my-page.extension.ts';

import hubspotForm from './extensions/site/widgets/hubspot-form/hubspot-form.extension.ts';

// import events from './extensions/backend/events/events/events.extension.ts';

// import contactsUpdated from './extensions/backend/events/contacts-updated/contacts-updated.extension.ts';

export default app()
  .use(myPage).use(hubspotForm);
//.use(events).use(contactsUpdated);
