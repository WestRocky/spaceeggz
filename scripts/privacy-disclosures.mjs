export const PRIVACY_COOKIES_INTRO = "SpaceEggz sets cookies only for sign-in and security. These cookies are not used for advertising or analytics. A signed-out visit sets no cookie. Until you sign in, room drill progress, Foundations checks, milestone toggles, and weekly reviews stay in this browser via localStorage.";

export const PRIVACY_COOKIES = [
  {
    name: "spaceeggz_session",
    body: "Set when you sign in or create an account with email and password, and when GitHub sign-in or GitHub account linking succeeds. It is HttpOnly and SameSite=Lax, with Path=/. It is Secure in production (HTTPS) and omitted on local HTTP. It lasts 14 days (Max-Age=1209600). Sign-out and Delete Account &amp; Cloud Data clear it."
  },
  {
    name: "spaceeggz_github_oauth",
    body: "Set when GitHub sign-in or GitHub account linking starts. It stores a short-lived OAuth state value for 10 minutes (Max-Age=600). It is HttpOnly and SameSite=Lax, with Path=/. It is Secure in production (HTTPS) and omitted on local HTTP. The GitHub callback clears it."
  }
];

export const PRIVACY_COOKIES_CLOSE = "SpaceEggz sets no other cookies.";

export const PRIVACY_HOSTING = "Cloudflare hosts and serves spaceeggz.com. As part of its service, Cloudflare may inject an email-obfuscation script (<code>/cdn-cgi/.../email-decode.min.js</code>) and Network Error Logging (NEL) reporting headers. These are not advertising or behavioral analytics. See the <a href=\"https://www.cloudflare.com/privacypolicy/\" target=\"_blank\" rel=\"noopener noreferrer\">Cloudflare Privacy Policy</a>.";

export function renderPrivacyCookiesHtml() {
  const items = PRIVACY_COOKIES
    .map((item) => `<li><strong>${item.name}:</strong> ${item.body}</li>`)
    .join("");
  return `<h2>Cookies</h2>
      <p>${PRIVACY_COOKIES_INTRO}</p>
      <ul class="start-plain-list">
        ${items}
      </ul>
      <p>${PRIVACY_COOKIES_CLOSE}</p>`;
}

export function renderPrivacyHostingHtml() {
  return `<p>${PRIVACY_HOSTING}</p>`;
}
