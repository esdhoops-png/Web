import Anatomy from "@/components/Anatomy";
import Contact from "@/components/Contact";
import Cursor from "@/components/Cursor";
import Expand from "@/components/Expand";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Manifesto from "@/components/Manifesto";
import Method from "@/components/Method";
import MobileBar from "@/components/MobileBar";
import SmoothScroll from "@/components/SmoothScroll";
import Treatments from "@/components/Treatments";

export default function Home() {
  return (
    <>
      <a href="#anatomia" className="skip-link">
        Saltar al contenido
      </a>
      <SmoothScroll />
      <Header />
      <main id="page">
        <Hero />
        <Anatomy />
        <Treatments />
        <Manifesto />
        <Method />
        <Expand />
        <Contact />
      </main>
      <MobileBar />
      <Cursor />
    </>
  );
}
