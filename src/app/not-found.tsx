import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ButtonLink } from "@/components/ui/Button";
import { Accent } from "@/components/ui/SectionHeading";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="container-page flex flex-1 flex-col items-start justify-center py-40">
        <p className="font-serif text-2xl italic text-accent">404</p>
        <h1 className="mt-4 font-display text-6xl font-bold tracking-tight md:text-8xl">
          This scene was <Accent>cut</Accent>.
        </h1>
        <p className="mt-6 text-lg text-muted">The page you&apos;re looking for doesn&apos;t exist.</p>
        <ButtonLink href="/" arrow className="mt-10">Back to home</ButtonLink>
      </main>
      <Footer />
    </>
  );
}
