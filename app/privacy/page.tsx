import Link from "next/link";
import LegalPage from "@/components/legal-page";
import { SITE } from "@/lib/site";

export const metadata = { title: "Privacy policy · BookSwap" };

export default function Page() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        {SITE.name} lets people swap books with each other. This page explains
        what personal data we collect, why, who can see it, and how you can
        control it.
      </p>

      <h2>Who we are</h2>
      <p>
        {SITE.name} is run by {SITE.operator}, {SITE.address}, {SITE.country}.
        Contact: {SITE.contactEmail}.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <b>Account:</b> your name, email address and password. The password is
          handled by our sign-in provider and is stored in hashed form, so we
          never see it.
        </li>
        <li>
          <b>Profile:</b> your city and an optional short bio.
        </li>
        <li>
          <b>Books:</b> titles, authors, condition, and any photo you upload of
          your copy.
        </li>
        <li>
          <b>Wishlist:</b> books you say you are looking for, with an optional
          note.
        </li>
        <li>
          <b>Swaps:</b> requests, their status, the messages you send in a swap,
          and the ratings and reviews you give or receive.
        </li>
        <li>
          <b>Safety:</b> reports you make or that are made about you, and the
          people you block.
        </li>
        <li>
          <b>Technical:</b> a sign-in cookie, and the usual server logs (such as
          IP address and time) kept by our hosting provider.
        </li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>
          To run the service: show books, handle swap requests and messages, and
          show ratings.
        </li>
        <li>
          To email you about your swaps: new requests, accepted or declined
          requests, cancellations and completed swaps. We don&apos;t send
          marketing email.
        </li>
        <li>
          To keep the community safe: review reports, suspend accounts that
          break the{" "}
          <Link href="/terms" className="underline">
            terms
          </Link>
          , and limit spam.
        </li>
      </ul>

      <h2>Who can see what</h2>
      <ul>
        <li>
          <b>Everyone, including visitors:</b> your name, city, bio, the books
          you list, your wishlist, and your ratings and reviews.
        </li>
        <li>
          <b>The other person in a swap:</b> the messages in that swap. Your
          email address is never shown to other members.
        </li>
        <li>
          <b>Our moderators:</b> reports, and, when a report refers to a swap,
          the messages in that swap.
        </li>
      </ul>

      <h2>Services we use</h2>
      <ul>
        <li>{SITE.hosting} to run the website.</li>
        <li>Neon for our database and sign-in service.</li>
        <li>Resend to send emails.</li>
        <li>
          Sentry to record technical error reports. They contain no messages,
          cookies or personal details.
        </li>
        <li>
          Open Library to look up book details. Only the title, author or ISBN
          you search for is sent to them, not your personal data.
        </li>
      </ul>
      <p>
        We don&apos;t use advertising or analytics cookies, and we don&apos;t
        sell your data.
      </p>
      <p>
        Some links to bookshops (for example Bookshop.org or Amazon) are
        affiliate links: if you buy through them, we may earn a small commission
        at no extra cost to you. Following such a link takes you to the
        shop&apos;s own website, which has its own privacy policy. We send them
        nothing about you; the link contains only the book&apos;s ISBN or title
        and our affiliate id. The same goes for the donation link in the footer.
      </p>

      <h2>Cookies</h2>
      <p>
        We use only the cookie needed to keep you signed in. You can block it in
        your browser, but you won&apos;t be able to sign in.
      </p>

      <h2>How long we keep it, and deleting your account</h2>
      <p>
        You can delete your account at any time from your{" "}
        <Link href="/profile" className="underline">
          profile page
        </Link>
        . When you do:
      </p>
      <ul>
        <li>
          Your name, email, city, bio, listed books, book photos, messages,
          blocks and wishlist are deleted.
        </li>
        <li>
          Your open swaps are cancelled, and the other people are told by email.
        </li>
        <li>
          Completed swaps stay in the other person&apos;s history, shown as
          &ldquo;Deleted user&rdquo;.
        </li>
        <li>
          Ratings you gave stay as a score only, without your name or comment.
        </li>
        <li>
          Safety reports that involve you are kept, so we can protect other
          members.
        </li>
      </ul>
      <p>
        Our service providers may keep routine backups and logs for a limited
        time after deletion.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live, you may have the right to access your data,
        correct it, delete it, restrict or object to how we use it, receive a
        copy, and complain to your data protection authority. You can edit most
        of your data on your profile page and delete your account there. For
        anything else, including a copy of your data, email {SITE.contactEmail}.
      </p>

      <h2>Children</h2>
      <p>
        {SITE.name} is not meant for anyone under 16. If you believe a child has
        an account, contact us and we&apos;ll remove it.
      </p>

      <h2>Changes</h2>
      <p>
        If we change this policy, we&apos;ll update the date at the top. For
        significant changes we&apos;ll also tell members by email.
      </p>
    </LegalPage>
  );
}
