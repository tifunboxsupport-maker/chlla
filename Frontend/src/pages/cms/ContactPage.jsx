import { useState } from "react";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import { JsonLd, buildTravelAgencySchema } from "../../components/common/JsonLd";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import PageContainer from "../../components/layout/PageContainer";
import { BUSINESS_INFO } from "../../constants/business";
import { useToast } from "../../context/ToastContext";
import cmsService from "../../services/cms.service";
import { extractApiError } from "../../utils/formatters";

export default function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    enquiryType: "CONTACT",
    fullName: "",
    phone: "",
    email: "",
    pickupLocation: "Varanasi",
    dropLocation: "",
    travelDate: "",
    vehicleType: "",
    message: "",
    website: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await cmsService.submitEnquiry({
        ...form,
        sourcePage: "/contact-us",
      });
      toast.success("Enquiry submitted! Our Varanasi desk will contact you.");
      setForm({
        enquiryType: "CONTACT",
        fullName: "",
        phone: "",
        email: "",
        pickupLocation: "Varanasi",
        dropLocation: "",
        travelDate: "",
        vehicleType: "",
        message: "",
        website: "",
      });
    } catch (err) {
      toast.error(extractApiError(err, "Failed to submit enquiry"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        fullTitle={`Contact Us | ${BUSINESS_INFO.brandName} Varanasi`}
        description="Contact Challa Brother Tour & Travels in Varanasi at +91 79912 73003 or challabrotherstourandtravel@gmail.com for taxi booking, local sightseeing, and tour packages."
        canonicalPath="/contact-us"
      />
      <JsonLd id="contact-agency-schema" data={buildTravelAgencySchema()} />

      <PageContainer className="py-10">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold text-slate-900">
            Contact Challa Brother Tour &amp; Travels
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Reach us for Varanasi taxi bookings, airport transfers, outstation cabs,
            Tempo Travellers, and pilgrimage tour packages.
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Card className="space-y-4 p-6">
              <h2 className="text-lg font-bold text-slate-900">
                Verified Business Information
              </h2>
              <div className="space-y-3 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">Phone</p>
                    <a
                      href={BUSINESS_INFO.phoneHref}
                      onClick={() => cmsService.trackEvent("PHONE_CLICK", "/contact-us", "contact_phone")}
                      className="font-bold text-teal-700 hover:underline"
                    >
                      {BUSINESS_INFO.phoneDisplay}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">Email</p>
                    <a
                      href={BUSINESS_INFO.emailHref}
                      className="break-all font-medium text-slate-800 hover:underline"
                    >
                      {BUSINESS_INFO.email}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">Location</p>
                    <p className="font-medium text-slate-800">{BUSINESS_INFO.location}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <a
                  href={BUSINESS_INFO.phoneHref}
                  onClick={() => cmsService.trackEvent("PHONE_CLICK", "/contact-us", "contact_call_btn")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call Now
                </a>
                <a
                  href={BUSINESS_INFO.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => cmsService.trackEvent("WHATSAPP_CLICK", "/contact-us", "contact_whatsapp_btn")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp Us
                </a>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <Card className="p-6">
              <h2 className="text-lg font-bold text-slate-900">
                Send a Travel or Taxi Enquiry
              </h2>
              <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  name="website"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                />
                <Select
                  label="Enquiry Type"
                  value={form.enquiryType}
                  onChange={(e) => setForm({ ...form, enquiryType: e.target.value })}
                >
                  <option value="CONTACT">General Contact</option>
                  <option value="TAXI">Taxi / Cab Booking</option>
                  <option value="TOUR">Tour Package Enquiry</option>
                  <option value="VEHICLE">Tempo Traveller / Bus Rental</option>
                  <option value="BOOKING">Booking Support</option>
                </Select>
                <Input
                  label="Full Name"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
                <Input
                  label="Phone Number"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                <Input
                  label="Email (Optional)"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                <Input
                  label="Pickup City / Point"
                  value={form.pickupLocation}
                  onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
                />
                <Input
                  label="Drop / Destination"
                  value={form.dropLocation}
                  onChange={(e) => setForm({ ...form, dropLocation: e.target.value })}
                />
                <Input
                  label="Travel Date"
                  type="date"
                  value={form.travelDate}
                  onChange={(e) => setForm({ ...form, travelDate: e.target.value })}
                />
                <Input
                  label="Vehicle Type (Optional)"
                  placeholder="Sedan, SUV, Tempo Traveller..."
                  value={form.vehicleType}
                  onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                />
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Trip Details / Message
                  </label>
                  <textarea
                    rows={4}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Share your itinerary, passenger count, or questions..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Sending..." : "Submit Enquiry"}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>
      </PageContainer>
    </>
  );
}
