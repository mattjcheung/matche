import type { Metadata } from "next";
import { ContinentScene } from "../_scene/ContinentScene";
import site from "../site.module.css";
import { ContactForm } from "./ContactForm";
import styles from "./contact.module.css";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the Matche team.",
};

export default function ContactPage() {
  return (
    <section aria-labelledby="contact-h" className={`${site.hero} ${site.heroFull}`}>
      <ContinentScene name="contact" />
      <h1 id="contact-h" className={site.heroTitle}>
        Say hello
      </h1>
      <p className={site.heroLede}>A question, an idea or a trip gone sideways: we’d like to hear about it.</p>
      <div className={styles.card} data-scene-cover>
        <ContactForm />
      </div>
    </section>
  );
}
