// The auto-reply sent to a therapist who submits the "Join the network" form on /therapists.
//
// STATUS: wording NOT APPROVED. Orion edits the text between the backticks and commits; that is
// the only place the wording lives. {{firstName}} is replaced with the first word of the name
// they typed (or "there" if blank). {{consultLine}} becomes the paragraph below when they ticked
// "Add me to the monthly case consultation list", and disappears otherwise. Nothing else is
// templated. Plain text only: no HTML is sent.

export const subject = "Re: joining the Gender Harmony Institute network";

export const body = `Hi {{firstName}},

Thank you for writing to Gender Harmony Institute about the network. We read every message ourselves, and we'll reply within a few business days to set up a short conversation about how you work and the families we hear from.

A little about what to expect: we are a coordination and referral service, not a clinic. You stay fully independent, practice under your own license, set your own fees, and keep your own clinical judgment. We don't publish clinician names or profiles, and we never charge you or the family.
{{consultLine}}
If anything changes in the meantime, just reply to this email.

Warmly,
Gender Harmony Institute
info@genderharmony.institute
`;

export const consultLine = `
You asked to join the monthly case consultation: it meets the second Thursday of each month at 12:00 PM Mountain, by video. We'll send the link by email before the next one. Bring a case, or come and listen.
`;

/** Fill the template. `name` is what they typed; `opts.consult` is whether they ticked the consult box. */
export function render(name, opts = {}) {
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  return body.replaceAll("{{firstName}}", first).replace("{{consultLine}}", opts.consult ? consultLine : "");
}
