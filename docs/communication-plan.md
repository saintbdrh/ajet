# Communication plan implementation

Reference: [Ajet Communication plan](https://www.figma.com/deck/EaqgKpc4F2VQR0alhAiuCi/Ajet-Communication-plan), reviewed November 16, 2026.

The deck is a marketing strategy, rather than a website screen specification. This implementation translates its executive, private leisure and travel-partner audiences into homepage enquiry paths while retaining the existing A-JET visual identity and working booking workflow.

- A light editorial section introduces three travel purposes immediately after the hero.
- Two signature journey ideas introduce scenic escapes and bespoke celebrations using existing site imagery. Routes, inclusions and availability require an individual proposal.
- Three planning steps explain the conversation, written proposal and operational confirmation. A closing invitation links to the existing enquiry form.
- Journey links carry an allowlisted identifier to the quote page. The server supplies localized, editable form notes; arbitrary URL strings and inherited object names are rejected. Existing Airport Express, lake-tour and route-planner prefills retain precedence.
- All 32 new marketing strings have English and Mongolian defaults and editable CMS fields in the Home group. Existing saved copy is preserved. Enquiry seed notes remain code-owned form text.

The deck's emergency-services capabilities, incident-free record, guaranteed dispatch and Black Card membership terms are proposals or operational claims requiring confirmation. This change does not publish them as available services. Campaign outreach, paid placements, film production and membership administration are outside this website implementation.

Validation: `npm test` (13 tests), `npm run typecheck`, and `npm run build`. Browser inspection covered desktop and narrow layouts, localized copy, image loading and the executive enquiry prefill. No live enquiry was submitted and no deployment or database migration was performed. Browser screenshot capture became unreliable during viewport changes; layout measurements and the enquiry handoff remained readable through the browser DOM.
