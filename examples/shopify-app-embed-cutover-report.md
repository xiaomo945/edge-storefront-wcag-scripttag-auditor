# Shopify app embed cutover review

This is a synthetic example of a migration acceptance report for one published Shopify theme. It uses supplied, redacted observations and contains no merchant or customer data. Missing capture is unverified. The Edge extension can help surface storefront signals; this report does not imply that the extension verifies server-side events or that any work was performed for a merchant.

| Page | Interaction | Expected | Legacy | Embed | Result | Follow-up |
| --- | --- | ---: | ---: | ---: | --- | --- |
| / | Initial render | 1 | 0 | 1 | Pass | Observed replacement count matches the sample expectation. |
| /products/demo | Initial render | 1 | 1 | 1 | Dual load | Review overlap between the legacy integration and replacement. |
| /products/demo | Change variant | 1 | 1 | 0 | Replacement missing | Confirm the embed is enabled on the published theme. |
| /collections/demo | Initial render | 1 | Unverified | 1 | Unverified | Repeat the capture for the missing observation. |
| /cart | Update quantity | 1 | 0 | 2 | Unexpected repeats | Check duplicate initialization or multiple trigger paths. |
