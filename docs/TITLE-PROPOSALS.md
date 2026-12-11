# Title-tag proposals

Adopted on branch `claude/site-redesign-dec10` (Dec 10 2026) for Orion's review: the Current column is what the branch serves; the 'Live on main' column is what production served before. Orion decides whether they ship; reverting any row is a one-line change.

Each proposed title is under 60 characters and leads with a phrase a parent or clinician would actually type into a search box, while keeping to claims the site already makes (GHI refers and coordinates; it does not provide therapy). "GHI" is used as the short brand suffix where the full name would not fit; the Organization JSON-LD already declares GHI as the alternateName.

`check.py` reads this table: the Current column must match each page's live title exactly, and each Proposed title must be under 60 characters.

| Page | Current (this branch) | Proposed | Live on main before Dec 10 2026 | Search phrase targeted |
|---|---|---|---|---|
| index.html | Gender Dysphoria Therapist Referrals for Families — GHI | Gender Dysphoria Therapist Referrals for Families — GHI | Gender Harmony Institute — room to slow down | gender dysphoria therapist for families |
| parents.html | Therapist for a Child Questioning Gender — For Parents | Therapist for a Child Questioning Gender — For Parents | For parents — Gender Harmony Institute | therapist for child questioning gender |
| individuals.html | Gender Identity Therapist Matching, at Your Pace — GHI | Gender Identity Therapist Matching, at Your Pace — GHI | For individuals — Gender Harmony Institute | gender identity therapist |
| detransition.html | Detransition Support & Therapist Matching — GHI | Detransition Support & Therapist Matching — GHI | Detransition support — Gender Harmony Institute | detransition support therapist |
| advocates.html | Supporting Someone Transitioning, Different Values — GHI | Supporting Someone Transitioning, Different Values — GHI | For friends & advocates — Gender Harmony Institute | how to support someone transitioning when you have different values |
| therapists.html | Therapist Referral Network for Gender Distress — Join GHI | Therapist Referral Network for Gender Distress — Join GHI | Therapist Referral Network for Gender Distress — Join GHI | therapist referral network gender dysphoria (clinician) |
| about.html | About GHI: a Nonprofit Gender Dysphoria Referral Service | About GHI: a Nonprofit Gender Dysphoria Referral Service | About — Gender Harmony Institute | nonprofit gender dysphoria referral service |
| how-it-works.html | How It Works: Free Intake, Then a Therapist Match — GHI | How It Works: Free Intake, Then a Therapist Match — GHI | How It Works: Free Intake, Then a Therapist Match — GHI | how does therapist matching work (new page, Dec 2026) |
| faq.html | Gender Dysphoria Therapy FAQ: Cost, Timing, Matching — GHI | Gender Dysphoria Therapy FAQ: Cost, Timing, Matching — GHI | FAQ — Gender Harmony Institute | gender dysphoria therapy cost / how long |
| resources.html | Gender Dysphoria & Detransition Resources — GHI | Gender Dysphoria & Detransition Resources — GHI | Gender Dysphoria & Detransition Resources — GHI | gender dysphoria resources for parents; detransition resources |
| resources/teen-questioning-gender-what-to-do-this-week.html | My Teen Is Questioning Their Gender: What to Do This Week | My Teen Is Questioning Their Gender: What to Do This Week | (new page) | my teen says they're transgender what do I do (article) |
| resources/find-a-therapist-who-respects-your-faith-and-your-child.html | Finding a Therapist Who Respects Your Faith and Your Child | Finding a Therapist Who Respects Your Faith and Your Child | (new page) | therapist who respects my faith / values, gender (article) |
| resources/why-your-therapist-must-be-licensed-in-your-state.html | Why Your Therapist Must Be Licensed in Your State — GHI | Why Your Therapist Must Be Licensed in Your State — GHI | (new page) | telehealth therapist licensed in my state (article) |
| resources/will-you-take-my-side-middle-ground-therapy.html | Will You Take My Side? A Middle Ground in Therapy — GHI | Will You Take My Side? A Middle Ground in Therapy — GHI | (new page) | therapist who won't take sides / neutral therapist gender (article) |
| resources/is-this-conversion-therapy.html | Is This Conversion Therapy? An Honest Answer — GHI | Is This Conversion Therapy? An Honest Answer — GHI | (new page) | is exploratory therapy conversion therapy / watchful waiting therapy gender (article) |
| resources/detransition-support-finding-a-therapist.html | Detransition Support: A Therapist for the Second Journey | Detransition Support: A Therapist for the Second Journey | (new page) | detransition support / detransition therapist (article) |
| resources/parent-coaching-vs-therapy.html | Parent Coaching vs Therapy: Which Do You Need? — GHI | Parent Coaching vs Therapy: Which Do You Need? — GHI | (new page) | parent coaching vs therapy / support for parents of trans teen (article) |
| resources/what-therapy-costs-out-of-network.html | Therapy Costs When the Right Therapist Is Out of Network | Therapy Costs When the Right Therapist Is Out of Network | (new page) | out of network therapist cost / therapist doesn't take my insurance (article) |
| resources/how-to-keep-talking-clarity-then-connection.html | How to Keep Talking: Clarity First, Then Connection — GHI | How to Keep Talking: Clarity First, Then Connection — GHI | (new page) | how to talk to my child about gender without fighting / keep relationship with trans child different values (article) |
| resources/staying-close-to-someone-transitioning-different-values.html | Staying Close to Someone Transitioning When You Disagree | Staying Close to Someone Transitioning When You Disagree | (new page) | how to support someone transitioning when you disagree / friend transitioning different values (article) |
| resources/what-a-ghi-referral-looks-like.html | What a GHI Referral Looks Like, and What We Ask of You | What a GHI Referral Looks Like, and What We Ask of You | (new page) | therapist referral network gender dysphoria / join referral network therapist (article) |
| resources/monthly-case-consultation-for-clinicians.html | Case Consultation for Clinicians: What It Is, How to Join | Case Consultation for Clinicians: What It Is, How to Join | (new page) | case consultation group therapists gender / peer consultation gender distress clinicians (article) |
| contact.html | Contact GHI — Free Intake Call, Gender Dysphoria Therapist | Contact GHI — Free Intake Call, Gender Dysphoria Therapist | Contact — Gender Harmony Institute | contact gender dysphoria therapist referral |
| donate.html | Donate — Nonprofit Helping Families with Gender Dysphoria | Donate — Nonprofit Helping Families with Gender Dysphoria | Donate — Gender Harmony Institute | donate nonprofit gender dysphoria families |
| privacy.html | Privacy Policy — Gender Harmony Institute | Privacy Policy — Gender Harmony Institute | Privacy Policy — Gender Harmony Institute | (none; keep as is) |
| thanks.html | Thank you — Gender Harmony Institute | Thank you — Gender Harmony Institute | Thank you — Gender Harmony Institute | (noindex; keep as is) |
| 404.html | Page not found — Gender Harmony Institute | Page not found — Gender Harmony Institute | Page not found — Gender Harmony Institute | (noindex; keep as is) |

## Notes for the decision

- Separator: the site uses an em dash in every current title. Proposals keep it. A pipe `|` saves no characters and reads less like the rest of the site.
- "Gender dysphoria" vs "gender-related distress": the site's own copy uses both; search volume follows "gender dysphoria", so the proposals lead with it. The description tags already do the same.
- Phrases like "faith-affirming" or "values-based" were deliberately left out: the site does not use them, and the FAQ promises neutrality to both directions. If Orion wants a values signal in a title, the site's own words are "your values aren't discredited" and "a middle ground".
- If any proposal is adopted, update `og:title` and `twitter:title` on that page to match, then rerun `python3 check.py`.
