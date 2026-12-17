// What the start page shows of the example plan. The app and the Worker's page both read it, so their words match.
// Plain data, no window or DOM access.

// Four of the plan's places, the ones a stranger will know.
export const examplePlaces = (plan) => [1, 2, 4, 5].map((i) => plan.places[i]);
// "Reddit - r/startups" reads better as "r/startups" next to the Reddit logo.
export const placeName = (name) => name.replace(/^Reddit - (?=r\/)/, '');
export const exampleMail = (plan) => plan.emails[1];
// Fills the counts into the "The whole plan has ..." sentence.
export const exampleMore = (sentence, plan) => sentence
  .replace('{emails}', plan.emails.length).replace('{posts}', plan.posts.length)
  .replace('{places}', plan.places.length).replace('{listings}', plan.listings.length);
