# Study Space Image & Media Licensing Register

**Status:** Incomplete pending full asset inventory.

| Asset / source | Current evidence | Risk / required action |
|---|---|---|
| Public website Open Graph image | index.html references an external Unsplash image by photo ID | Unsplash's standard licence generally permits free commercial/non-commercial use without mandatory attribution, but the exact photo source/creator and any identifiable people, brands or artwork still need review. Record the photo page, author, licence and retrieval date. Official licence: https://unsplash.com/license; identifiable-person/brand caveats: https://help.unsplash.com/en/articles/2646379-what-if-there-s-a-brand-or-identifiable-person-depicted-in-an-image-that-i-download |
| Website favicon.svg / favicon-192.png | Repository-owned files | Confirm original creator/ownership and retain source file |
| Student and Monitor logo/icons | Brand logo references favicon.svg; UI icons use Lucide React | Confirm Study Space owns logo; retain Lucide licence notices |
| Uploaded learner files | User-provided content | User must have rights to upload; limit sharing to authorised education context |
| Generated AI images/materials | Feature-dependent | Verify provider output rights, terms, safety and provenance; label AI-generated content where appropriate |
| Other stock imagery | Not fully inventoried | Replace any asset with unknown source/licence; record attribution if required |

## Asset register requirements

The public site currently references an Unsplash CDN image by photo ID in its Open Graph metadata. This is not an Unsplash API integration, so API-specific attribution rules do not automatically apply. The standard Unsplash licence does not remove separate privacy/publicity, trademark or third-party artwork rights. The exact photo's photographer and release status were not verified in this source review.

For every image/audio/video/font, record file path and hash, source URL and creator, licence name/version and proof, attribution text, commercial/educational permissions, modification permissions, acquisition date and reviewer, alt text/decorative classification, and replacement decision.

Do not hotlink stock imagery as a substitute for a licence check. Do not assume an image is licensed because it is visible on a website.
