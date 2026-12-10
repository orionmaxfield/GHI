# Title-tag proposals

Proposals only. Live `<title>` tags are unchanged; Orion decides wording.

Each proposed title is under 60 characters and leads with a phrase a parent or clinician would actually type into a search box, while keeping to claims the site already makes (GHI refers and coordinates; it does not provide therapy). "GHI" is used as the short brand suffix where the full name would not fit; the Organization JSON-LD already declares GHI as the alternateName.

`check.py` reads this table: the Current column must match each page's live title exactly, and each Proposed title must be under 60 characters.

| Page | Current | Proposed | Search phrase targeted |
|---|---|---|---|
| index.html | Gender Harmony Institute — room to slow down | Gender Dysphoria Therapist Referrals for Families — GHI | gender dysphoria therapist for families |
| parents.html | For parents — Gender Harmony Institute | Therapist for a Child Questioning Gender — For Parents | therapist for child questioning gender |
| individuals.html | For individuals — Gender Harmony Institute | Gender Identity Therapist Matching, at Your Pace — GHI | gender identity therapist |
| detransition.html | Detransition support — Gender Harmony Institute | Detransition Support & Therapist Matching — GHI | detransition support therapist |
| advocates.html | For friends & advocates — Gender Harmony Institute | Supporting Someone Transitioning, Different Values — GHI | how to support someone transitioning when you have different values |
| therapists.html | Therapist Referral Network for Gender Distress — Join GHI | Therapist Referral Network for Gender Distress — Join GHI | therapist referral network gender dysphoria (clinician) |
| about.html | About — Gender Harmony Institute | About GHI: a Nonprofit Gender Dysphoria Referral Service | nonprofit gender dysphoria referral service |
| how-it-works.html | How It Works: Free Intake, Then a Therapist Match — GHI | How It Works: Free Intake, Then a Therapist Match — GHI | how does therapist matching work (new page, Dec 2026) |
| faq.html | FAQ — Gender Harmony Institute | Gender Dysphoria Therapy FAQ: Cost, Timing, Matching — GHI | gender dysphoria therapy cost / how long |
| resources.html | Gender Dysphoria & Detransition Resources — GHI | Gender Dysphoria & Detransition Resources — GHI | gender dysphoria resources for parents; detransition resources |
| resources/teen-questioning-gender-what-to-do-this-week.html | My Teen Is Questioning Their Gender: What to Do This Week | My Teen Is Questioning Their Gender: What to Do This Week | my teen says they're transgender what do I do (article) |
| resources/find-a-therapist-who-respects-your-faith-and-your-child.html | Finding a Therapist Who Respects Your Faith and Your Child | Finding a Therapist Who Respects Your Faith and Your Child | therapist who respects my faith / values, gender (article) |
| resources/why-your-therapist-must-be-licensed-in-your-state.html | Why Your Therapist Must Be Licensed in Your State — GHI | Why Your Therapist Must Be Licensed in Your State — GHI | telehealth therapist licensed in my state (article) |
| resources/will-you-take-my-side-middle-ground-therapy.html | Will You Take My Side? A Middle Ground in Therapy — GHI | Will You Take My Side? A Middle Ground in Therapy — GHI | therapist who won't take sides / neutral therapist gender (article) |
| contact.html | Contact — Gender Harmony Institute | Contact GHI — Free Intake Call, Gender Dysphoria Therapist | contact gender dysphoria therapist referral |
| donate.html | Donate — Gender Harmony Institute | Donate — Nonprofit Helping Families with Gender Dysphoria | donate nonprofit gender dysphoria families |
| privacy.html | Privacy Policy — Gender Harmony Institute | Privacy Policy — Gender Harmony Institute | (none; keep as is) |
| thanks.html | Thank you — Gender Harmony Institute | Thank you — Gender Harmony Institute | (noindex; keep as is) |
| 404.html | Page not found — Gender Harmony Institute | Page not found — Gender Harmony Institute | (noindex; keep as is) |

## Notes for the decision

- Separator: the site uses an em dash in every current title. Proposals keep it. A pipe `|` saves no characters and reads less like the rest of the site.
- "Gender dysphoria" vs "gender-related distress": the site's own copy uses both; search volume follows "gender dysphoria", so the proposals lead with it. The description tags already do the same.
- Phrases like "faith-affirming" or "values-based" were deliberately left out: the site does not use them, and the FAQ promises neutrality to both directions. If Orion wants a values signal in a title, the site's own words are "your values aren't discredited" and "a middle ground".
- If any proposal is adopted, update `og:title` and `twitter:title` on that page to match, then rerun `python3 check.py`.
