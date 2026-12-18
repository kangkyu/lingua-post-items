import React from 'react';
import { Link } from 'react-router-dom';

const EFFECTIVE = 'December 18, 2026';
const CONTACT = 'admin@lininglink.com';

const Page = ({ title, children }) => (
  <article className="max-w-2xl mx-auto pb-12 text-slate-700 leading-7 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1 [&_a]:text-teal-700 [&_a:hover]:underline">
    <h1 className="text-3xl font-semibold text-slate-900">{title}</h1>
    <p className="text-sm text-slate-500">Effective {EFFECTIVE}</p>
    {children}
  </article>
);

const Contact = () => (
  <p>
    Lining Link LLC<br />
    251 S Lake Ave Suite 800, Pasadena, CA 91101<br />
    <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
  </p>
);

export const Privacy = () => (
  <Page title="Privacy Policy">
    <p>
      Translaticism (&ldquo;the Service&rdquo;) is operated by Lining Link LLC (&ldquo;we&rdquo;, &ldquo;us&rdquo;).
      It is a site where people translate sentences they love and critique each other&rsquo;s
      translations. This policy explains what we collect, what other people can see, and the
      choices you have.
    </p>

    <h2>1. What we collect</h2>
    <ul>
      <li>
        <strong>Your Google account.</strong> You sign in with Google (scopes <code>openid</code>,{' '}
        <code>email</code> and <code>profile</code>). We receive and store your email address, your
        name and the address of your profile photo. We use your email address to recognize you when
        you sign in again. Your email address, name and photo are never shown to other people.
      </li>
      <li>
        <strong>Your nickname.</strong> When you first sign in you are given a random nickname, which
        you can change on your dashboard. It is the only name other people see.
      </li>
      <li>
        <strong>What you post:</strong> sentences, translations and their versions, and nitpicks
        (comments), with the time each was posted.
      </li>
      <li><strong>Your bookmarks,</strong> which only you can see.</li>
      <li>
        <strong>Reports.</strong> If you report a post, we keep the report, your optional reason and
        that it came from you. They are seen only by our admins, never by the person you reported.
      </li>
      <li>
        <strong>Your session.</strong> After you sign in, a session token is kept in your
        browser&rsquo;s local storage so you stay signed in. It expires after 7 days, and signing out
        removes it. We do not use cookies for tracking, analytics or advertising.
      </li>
      <li>
        <strong>Technical logs.</strong> Our hosting providers record standard request logs (such as
        time, requested page, IP address and browser type) for security and troubleshooting.
      </li>
    </ul>

    <h2>2. What other people see</h2>
    <p>
      <strong>What you post is public.</strong> Your sentences, translations, every version of them,
      and your nitpicks can be read by anyone, including people who are not signed in, and are
      shown with your nickname. Do not post anything you want to keep private, such as your own or
      someone else&rsquo;s personal details.
    </p>

    <h2>3. How we use information</h2>
    <p>
      We use the information above only to run the Service: to sign you in, to show what you and
      others post, to deal with reports and keep the Service safe, and to fix problems. We do not
      sell information, use it for advertising, or use it to train artificial intelligence or
      machine learning models.
    </p>
    <p>
      Translaticism&rsquo;s use and transfer of information received from Google APIs will adhere to
      the{' '}
      <a href="https://developers.google.com/terms/api-services-user-data-policy">
        Google API Services User Data Policy
      </a>
      , including the Limited Use requirements.
    </p>

    <h2>4. Service providers</h2>
    <p>We share information only with the providers that run the Service for us:</p>
    <ul>
      <li>Google, for sign-in and hosting (Firebase);</li>
      <li>Supabase, which hosts our database;</li>
      <li>Google Fonts, which serves the typeface used for sentences, and so receives your IP address when a page loads.</li>
    </ul>
    <p>
      We may also disclose information when required by law, or to protect the rights, safety and
      security of our users or the Service.
    </p>

    <h2>5. Keeping and deleting your information</h2>
    <ul>
      <li>You can delete your own translations (with all their versions) and your own nitpicks at any time.</li>
      <li>
        To delete your account, email us from the address you sign in with. We will delete your
        account, everything you posted, your bookmarks and your reports within 30 days.
      </li>
      <li>We keep your information while you have an account. Logs are kept for up to 30 days.</li>
      <li>
        You can also remove Translaticism&rsquo;s access to your Google account at any time in your
        Google Account, under Third-party apps &amp; services.
      </li>
    </ul>

    <h2>6. Your rights</h2>
    <p>
      You may contact us to access, correct or delete the information we hold about you. Depending
      on where you live you may have additional rights under applicable law; contact us to exercise
      them.
    </p>

    <h2>7. Children</h2>
    <p>
      The Service is not directed to children under 13, and we do not knowingly collect information
      from them. If you believe a child has given us information, contact us and we will delete it.
    </p>

    <h2>8. Changes</h2>
    <p>We will post any change to this policy on this page with a new effective date.</p>

    <h2>9. Contact</h2>
    <Contact />
  </Page>
);

export const Terms = () => (
  <Page title="Terms of Service">
    <p>
      These terms apply to your use of Translaticism (&ldquo;the Service&rdquo;), operated by Lining
      Link LLC (&ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the Service you agree to them. Our{' '}
      <Link to="/privacy">Privacy Policy</Link> explains how we handle your information.
    </p>

    <h2>1. The Service</h2>
    <p>
      Translaticism lets you add sentences you love, translate them, critique other people&rsquo;s
      translations and post improved versions. It is free. We may change, suspend or stop any part
      of it at any time.
    </p>

    <h2>2. Your account</h2>
    <p>
      You sign in with a Google account and must be at least 13 years old. You are responsible for
      what is posted from your account. Your nickname must not impersonate anyone or be offensive.
    </p>

    <h2>3. What you post</h2>
    <p>
      You keep any rights you have in what you post. By posting, you allow us to store it, display
      it publicly with your nickname, and let others read and critique it on the Service. Everything
      you post is public.
    </p>
    <p>
      You must have the right to post what you post. Short quotations from books and other works,
      with their source, are what the Service is for; do not post long extracts. If you believe
      something on the Service infringes your copyright, email us with where it is and what it
      copies, and we will remove it if it does.
    </p>

    <h2>4. Acceptable use</h2>
    <p>Do not use the Service to post or do anything that:</p>
    <ul>
      <li>is spam, advertising, or unrelated to translating and critiquing sentences;</li>
      <li>harasses, threatens or demeans anyone, or is hateful or sexually explicit;</li>
      <li>reveals someone&rsquo;s personal information;</li>
      <li>is illegal, or infringes someone else&rsquo;s rights;</li>
      <li>interferes with the Service, its security, or other people&rsquo;s use of it, including through automated access.</li>
    </ul>
    <p>
      Critique the translation, not the person. Anyone signed in can report a translation or a
      nitpick, and we may remove anything that breaks these terms, or suspend or delete the account
      that posted it, with or without notice.
    </p>

    <h2>5. Disclaimer</h2>
    <p>
      The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties of any
      kind, express or implied, including merchantability, fitness for a particular purpose and
      non-infringement. Translations and critiques are written by users; we do not check them and
      are not responsible for them.
    </p>

    <h2>6. Limitation of liability</h2>
    <p>
      To the extent permitted by law, we are not liable for indirect, incidental, special,
      consequential or punitive damages, or for lost data, profits or revenue, and our total
      liability arising out of the Service is limited to the amount you paid us to use it in the
      12 months before the claim. The Service is free, so that amount is zero.
    </p>

    <h2>7. Ending your use</h2>
    <p>
      You can stop using the Service at any time, and ask us to delete your account as described in
      the Privacy Policy. We may suspend or end your access if you break these terms.
    </p>

    <h2>8. Changes to these terms</h2>
    <p>
      We will post changes on this page with a new effective date. Continued use after a change
      takes effect means you accept the updated terms.
    </p>

    <h2>9. Governing law</h2>
    <p>
      These terms are governed by the laws of the State of California, without regard to its
      conflict-of-laws rules, and any dispute will be resolved in the state or federal courts located
      in Los Angeles County, California.
    </p>

    <h2>10. Contact</h2>
    <Contact />
  </Page>
);
