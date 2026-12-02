# Study Space Launch Readiness Audit

**Audit date:** 2 December 2026 · **Scope:** Student app, private Monitor, public website  
**Repositories:** Mayendzeke/planner · Mayendzeke/studyspace-monitor · Mayendzeke/studyspace-website

## Evidence reviewed

- Public GitHub repository metadata and default-branch source trees.
- Student app React entrypoint and package manifest.
- Monitor React entrypoint and package manifest.
- Website privacy.html, terms.html, index.html and static asset references.

This is a source review, not a production penetration test, legal opinion, screen-reader audit or end-to-end test. Items marked "verify" require runtime evidence.

## Findings by requested item

| # | Area | Initial finding | Required action |
|---|---|---|---|
| 1 | Privacy policy | Existing website policy v1.1 covers age 9+, guardian process, AI, Google OAuth, Supabase and payment reference. Provider/retention details remain partly dynamic. | Replace/update with approved policy; verify live processors, legal entity, transfer safeguards and retention. |
| 2 | Terms | Existing Terms v1.2 describe trial, plans, MoMo and general rules. Liability and consumer-law terms need legal review. | Publish reviewed v2; ensure student acceptance stores version and actor/guardian role. |
| 3 | Refunds | Existing terms state generally non-refundable after activation except major provider error. No separate policy confirmed. | Publish standalone policy and show it before payment. |
| 4 | Cookies/storage | Student source uses localStorage and Dexie/IndexedDB; PWA is present in dependencies. | Inventory actual cookies, local/session storage, IndexedDB and service-worker caches; add consent only for non-essential tracking. |
| 5 | Consent banner | No consent banner confirmed in reviewed entrypoints. | Implement only after classifying actual technologies; reject non-essential by default. |
| 6 | Form consents | Terms and guardian consent components exist. All forms and server-side consent logs have not yet been audited. | Inspect each form and database write; separate required terms/guardian approval from optional marketing consent. |
| 7 | Data minimisation | Student profile and onboarding include education/identity fields. Full schema/payload audit not completed. | Map each field to purpose, necessity, retention and access policy; remove unsupported fields. |
| 8 | Third-party SDKs | Confirmed package dependencies include React, Supabase JS, Dexie, Lucide, PDF/PPTX and document parsers; website references Google Fonts and Unsplash. | Generate lockfile/SBOM, inspect all imports/scripts/network requests and verify AI/email/analytics/crash providers. |
| 9 | Dark patterns | No complete journey audit performed. | Test sign-up, trial, pricing, payment, cancellation and deletion on mobile and desktop. |
| 10 | Fees/pricing | Website Terms disclose E100/7 days, E180/14 days, E350/28 days and manual MoMo verification. | Ensure all payment screens repeat full amount, term, one-off/renewal status and any tax/fees. |
| 11 | Reviews | Student and Monitor include testimonial features; website review claims/assets need evidence review. | Publish only genuine, permissioned, attributable feedback; label incentives and moderation. |
| 12 | Claims | Website marketing claims describe product features and age 9+. | Verify every claim against live production functionality; remove unsubstantiated outcomes/guarantees. |
| 13 | Alt text | Brand mark images use empty alt in app (appropriate if decorative inside labelled home button). Website logo has descriptive alt. | Automated image inventory plus manual meaningful/decorative classification. |
| 14 | Contrast | Monitor CSS defines muted text and neumorphic surfaces; CSS focus outline exists for buttons. | Run WCAG 2.2 AA contrast tests for all themes, states, text sizes and controls. |
| 15 | Keyboard | Escape closes mobile navigation in both apps; Monitor has a scrim. | Add focus management, focus return, focus trap for modal dialogs, full keyboard tests and visible focus on every control. |
| 16 | Business details | Website policy includes Ezulwini, email and WhatsApp. Legal entity and formal address remain unconfirmed. | Add verified legal information and support hours to public footer and app About/settings. |
| 17 | Children | Student app contains age validation at 9+, GuardianConsentPage and guardian terms flow. | Verify guardian identity/authority, under-age rejection, child privacy notices, safeguarding and audit logs end-to-end. |
| 18 | Unsubscribe | Marketing email configuration not confirmed. | If marketing exists, implement one-click unsubscribe and preference centre; keep service notices separate. |
| 19 | Image licensing | Website uses a remote Unsplash image in OG metadata; license/asset provenance for all files not audited. | Create asset register; retain licence evidence and replace unverified assets with owned/licensed media. |
| 20 | Deletion | Student app has account/security settings components; deletion workflow not confirmed. | Implement authenticated request, guardian pathway, backend deletion orchestration, retention exceptions and completion status. |

## High-priority launch blockers

1. Confirm the controller/legal entity and support contact.
2. Verify all production processors and international data transfers, especially AI provider settings.
3. Verify guardian consent and children's data handling end-to-end.
4. Confirm retention periods and implement a deletion workflow across Supabase, storage, local IndexedDB and backups.
5. Confirm RLS and storage bucket policies; verify Monitor owner/MFA restriction.
6. Test the complete payment journey and refund/cancellation disclosure.
7. Complete WCAG 2.2 AA contrast, keyboard and screen-reader testing.
8. Verify cookie/local storage inventory and ensure optional tracking is consent-gated.
9. Verify stock-image licence provenance and all testimonial permissions.
10. Run production builds, functional tests, dependency/security audit and mobile regression.

## Sign-off

- Product owner: [NAME / DATE]
- Privacy/legal reviewer: [NAME / QUALIFICATION / DATE]
- Accessibility reviewer: [NAME / DATE]
- Technical release owner: [NAME / DATE]

**Release status:** NOT YET VERIFIED. Draft documents and source changes do not establish production compliance.
