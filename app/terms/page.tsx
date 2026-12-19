import Link from "next/link";
import LegalPage from "@/components/legal-page";
import { SITE } from "@/lib/site";

export const metadata = { title: "Terms of use · BookSwap" };

export default function Page() {
  return (
    <LegalPage title="Terms of use">
      <p>By creating an account or using {SITE.name}, you agree to these terms and to our <Link href="/privacy" className="underline">privacy policy</Link>. {SITE.name} is run by {SITE.operator}.</p>

      <h2>Who can use it</h2>
      <p>You must be at least 16 and able to enter into this agreement. Give accurate details, keep your password private, and don&apos;t share your account.</p>

      <h2>How swapping works</h2>
      <p>{SITE.name} helps members find each other. A swap is an arrangement between you and another member. We are not a party to it, we don&apos;t handle or check books, and we don&apos;t guarantee that a swap will happen or that a book matches its description. No money changes hands through {SITE.name}.</p>
      <p>Be careful when you meet people. Choose a public place, and don&apos;t share more personal information than you need to.</p>

      <h2>Your listings and content</h2>
      <ul>
        <li>List only books you own and are free to give away.</li>
        <li>Describe the condition honestly, and upload only photos you took or have the right to use.</li>
        <li>Don&apos;t post anything illegal, harmful, hateful, or sexually explicit.</li>
        <li>You keep ownership of what you post. You give us permission to show it on {SITE.name} so the service can work.</li>
      </ul>

      <h2>What you must not do</h2>
      <ul>
        <li>Spam members, send bulk or repeated unwanted requests or messages, or advertise.</li>
        <li>Harass, threaten or scam anyone, or pretend to be someone else.</li>
        <li>Try to break, overload or get around the security or limits of the service.</li>
        <li>Collect other members&apos; data, or use the service for anything other than swapping books.</li>
      </ul>

      <h2>Reports and suspension</h2>
      <p>Members can report and block each other. We may review reports, remove content, cancel swaps, and suspend or close accounts that break these terms or put others at risk. If you think we made a mistake, contact us at {SITE.contactEmail}.</p>

      <h2>Ending your account</h2>
      <p>You can delete your account at any time from your profile page. See the privacy policy for what happens to your data.</p>

      <h2>Our responsibility</h2>
      <p>The service is provided &ldquo;as is&rdquo; and may sometimes be unavailable or change. To the extent the law allows, we aren&apos;t responsible for losses arising from swaps between members, from lost or damaged books, or from the conduct of other members. Nothing here limits any rights you have by law that cannot be excluded.</p>

      <h2>Changes and governing law</h2>
      <p>We may update these terms and will change the date above when we do. Continuing to use {SITE.name} after a change means you accept it. These terms are governed by the laws of {SITE.country}.</p>

      <h2>Contact</h2>
      <p>{SITE.contactEmail}</p>
    </LegalPage>
  );
}
