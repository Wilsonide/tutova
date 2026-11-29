import Link from "next/link";
import { Mail, MapPin, Phone, MessageCircle } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";

const email = "hello@tutova.ng";
const address = "31 Mdumere Street, by Christ Church Road, Owerri, Imo State, Nigeria";
const phone = "+234 701 016 3875";

export default function ContactPage() {
  return (
    <>
      <main className="bg-[#F7F9FC] px-5 py-16 sm:px-8 lg:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#00A99A]">Get in touch</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#102A56] sm:text-4xl">Contact Tutova</h1>
            <p className="mt-4 text-base leading-7 text-slate-600">Have a question about tutoring, your account or working with Tutova? Reach our team using the details below.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <Mail className="mb-4 text-[#1769D2]" />
              <h2 className="font-semibold text-[#102A56]">Email</h2>
              <a className="mt-2 inline-block text-sm text-[#1769D2] hover:underline" href={`mailto:${email}`}>{email}</a>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <Phone className="mb-4 text-[#1769D2]" />
              <h2 className="font-semibold text-[#102A56]">Phone</h2>
              <a className="mt-2 inline-block text-sm text-[#1769D2] hover:underline" href={`tel:${phone.replaceAll(" ", "")}`}>{phone}</a>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2">
              <MapPin className="mb-4 text-[#1769D2]" />
              <h2 className="font-semibold text-[#102A56]">Our address</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{address}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2">
              <MessageCircle className="mb-3 text-[#00A99A]" />
              <h2 className="font-semibold text-[#102A56]">Need help with your account?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">Send us an email and include the email address associated with your Tutova account. Never send us your password or payment card details.</p>
              <Link href="/safety" className="mt-4 inline-block text-sm font-semibold text-[#1769D2] hover:underline">Read about safety and trust</Link>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
