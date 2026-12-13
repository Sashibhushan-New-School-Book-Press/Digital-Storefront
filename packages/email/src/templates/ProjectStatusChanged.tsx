import { storeLink } from "../brand";
import { CTA, EmailLayout, P } from "./layout";

/** A self-publishing project moved on. Nothing sends this yet: the wizard isn't built. */
export function ProjectStatusChanged({ bookTitle, status }: { bookTitle: string; status: string }) {
  return (
    <EmailLayout preview={`Your project is now ${status}.`} heading={`Project update: ${bookTitle}`}>
      <P>Your self-publishing project is now: {status}.</P>
      <CTA href={storeLink("/account/publishing")}>View your project</CTA>
    </EmailLayout>
  );
}
