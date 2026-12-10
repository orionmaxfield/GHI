// The intake auto-reply that the website form sends to the person who wrote in.
//
// STATUS: wording NOT yet approved (from ~/agents/state/ghi/drafts-2026-12-06.md, section 1).
// Edit the text between the backticks below. {{firstName}} is replaced with the first
// word of the name they typed (or "there" if the name is blank). Nothing else is templated.
// Plain text only: no HTML is sent.

export const subject = "Re: your message to Gender Harmony Institute";

export const body = `Hi {{firstName}},

Thank you for reaching out to Gender Harmony Institute. We'd be glad to help you find a good fit.

To point you to the right therapist, could you reply with a few details?

1. City and state (or the area you'd like care in)
2. Who the care is for, and their age range (child, teen, adult)
3. In person, telehealth, or either
4. Insurance you'd like to use, or a budget range if paying out of pocket
5. In a sentence or two, what you're hoping to get help with
6. Any preferences for a therapist (for example faith background, male or female, availability)

Share only what you're comfortable putting in an email. A short answer is plenty, and we can cover the rest by phone if you'd rather.

Once we hear back, we'll look for a therapist near you and follow up.

Warmly,
Gender Harmony Institute
info@genderharmony.institute
`;

/** Fill the template. `name` is whatever they typed in the "Your name" field. */
export function render(name) {
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  return body.replaceAll("{{firstName}}", first);
}
