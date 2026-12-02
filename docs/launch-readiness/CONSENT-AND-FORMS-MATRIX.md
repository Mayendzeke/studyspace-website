# Study Space Consent & Forms Matrix

| Surface | Current source evidence | Required treatment | Evidence still required |
|---|---|---|---|
| Student sign-up / onboarding | StudentOnboarding and age eligibility code exist | Collect essential profile data; explain purpose; terms acceptance required | Review each field and server payload; verify under-18 guardian branch |
| Google registration | GoogleRegistrationPage and OAuth linking exist | Explain Google identity data; request minimal OAuth scopes; link only after user action | Verify scopes, OAuth consent and account-link edge cases |
| Guardian consent | GuardianConsentPage requires guardian name, relationship, phone and terms acceptance; optional testimonial marketing checkbox is unchecked by default | Keep optional testimonial permission separate, unchecked, specific and withdrawable | Verify guardian authority and server audit record; avoid overcollection |
| Terms acceptance | TERMS_VERSION and role/name fields exist | Explicit unchecked-by-default acceptance; store version, role, actor and timestamp | Inspect backend write and prove version is persisted |
| Subscription / payment | Manual MoMo reference workflow | Show plan amount, duration, payment number, reference instructions, one-off/no-auto-renew and refund link | Inspect every price card and payment confirmation UI |
| Contact form (website) | Form opens prefilled mailto; page says no form data is stored | Explain that the user's email app opens and user chooses whether to send | Verify no third-party form submission or hidden network request |
| Testimonial submission | Testimonial features and marketing controls exist | Separate publication permission from platform terms; obtain guardian permission for minors; do not pre-check | Verify consent scope, name/photo choice, withdrawal and approval evidence |
| Newsletter / promotional email | Live email marketing provider not confirmed | No marketing without optional consent and one-click unsubscribe | Confirm whether any list/provider exists; if none, do not collect marketing consent |
| Privacy / deletion request | StudentAccountSecurity now has a manual email/WhatsApp privacy-request intake panel; no automated backend request or deletion orchestration exists | Authenticated request; guardian route for minors; status updates and lawful-hold handling | Implement secure request table, Monitor queue, backend deletion job and audit trail |

## Consent implementation rules

- Required terms, guardian approval, optional testimonial permission and optional marketing permission are separate decisions.
- Optional checkboxes are unchecked by default and do not affect account approval or paid access.
- Record consent version, exact purpose, affirmative action, actor role, timestamp and relevant learner/account ID.
- Do not record passwords, full payment credentials or unnecessary identity documents in consent logs.
- Cookie consent is not a substitute for guardian approval or the lawful basis for core education processing.
- Do not infer marketing consent from account creation, payment or guardian verification.
- Withdrawal must be as easy as giving optional consent.
