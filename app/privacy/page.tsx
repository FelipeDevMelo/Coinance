import Link from "next/link";

const CONTACT = process.env.NEXT_PUBLIC_PRIVACY_CONTACT;

export default function Privacy() {
  return (
    <article className="nb-card mx-auto max-w-2xl space-y-4 p-6 text-sm text-ink-2">
      <h1 className="text-xl font-black uppercase tracking-tight text-ink">Privacy notice</h1>
      <p>This instance of Coinance is a personal, non-commercial project run by an individual.</p>

      <h2 className="font-black uppercase text-ink">What is stored</h2>
      <p>
        Your email address, a hash of your password, and what you record in the app: transactions,
        categories, recurring bills, installments, budgets and goals.
      </p>

      <h2 className="font-black uppercase text-ink">How it is used</h2>
      <p>Only to run the app for you. It is not sold, shared for advertising or analysed for other purposes.</p>

      <h2 className="font-black uppercase text-ink">Where it lives and who can see it</h2>
      <p>
        Data is stored with Supabase (database and sign-in) and the app is served by Vercel. Access rules
        keep each user from reading other users&apos; data. The person who runs this instance has
        administrative access to the database and could technically read it.
      </p>

      <h2 className="font-black uppercase text-ink">Your choices</h2>
      <p>
        You can edit your records at any time, and delete your account and all its data on the Account screen.
        {CONTACT ? ` Questions or requests about your data: ${CONTACT}.` : ""}
      </p>

      <p className="text-xs text-muted">No guarantees of availability are given. Keep your own records of anything important.</p>
      <Link href="/" className="inline-block underline underline-offset-2">Back to the app</Link>
    </article>
  );
}
