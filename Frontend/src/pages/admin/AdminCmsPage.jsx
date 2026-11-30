import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Globe,
  HelpCircle,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import Select from "../../components/common/Select";
import Seo from "../../components/common/Seo";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import adminService from "../../services/admin.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

const TABS = [
  { id: "dashboard", label: "SEO Dashboard", icon: Search },
  { id: "pages", label: "CMS Pages", icon: FileText },
  { id: "destinations", label: "Destinations & FAQs", icon: MapPin },
  { id: "gbp", label: "GBP & Search Console", icon: Globe },
  { id: "leads", label: "Enquiries & Tracking", icon: MessageSquare },
];

const PAGE_STATUS_TONE = {
  PUBLISHED: "emerald",
  DRAFT: "amber",
  SCHEDULED: "teal",
  UNPUBLISHED: "slate",
};

export default function AdminCmsPage() {
  const toast = useToast();
  const [tab, setTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [seoStats, setSeoStats] = useState(null);
  const [pages, setPages] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [settings, setSettings] = useState(null);
  const [leadsData, setLeadsData] = useState({ enquiries: [], eventCounts: {} });

  // Page modal
  const [pageModal, setPageModal] = useState(false);
  const [editingPage, setEditingPage] = useState(null);
  const [pageForm, setPageForm] = useState({
    slug: "",
    pageType: "SERVICE",
    title: "",
    h1: "",
    subtitle: "",
    heroImage: "",
    heroImageAlt: "",
    seoTitle: "",
    seoDescription: "",
    canonicalUrl: "",
    status: "DRAFT",
    scheduledPublishAt: "",
  });

  // Preview modal
  const [previewPage, setPreviewPage] = useState(null);

  // FAQ modal
  const [faqModal, setFaqModal] = useState(false);
  const [editingFaq, setEditingFaq] = useState(null);
  const [faqForm, setFaqForm] = useState({
    question: "",
    answer: "",
    category: "GENERAL",
    pageSlug: "home",
    isPublished: true,
    includeInSchema: true,
  });

  // Destination modal
  const [destModal, setDestModal] = useState(false);
  const [editingDest, setEditingDest] = useState(null);
  const [destForm, setDestForm] = useState({
    name: "",
    slug: "",
    country: "India",
    state: "Uttar Pradesh",
    shortDescription: "",
    description: "",
    mainImage: "",
    seoTitle: "",
    seoDescription: "",
    isActive: true,
  });

  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, pagesRes, destRes, faqRes, settingsRes, leadsRes] =
        await Promise.all([
          adminService.getSeoDashboardStats(),
          adminService.listCmsPages(),
          adminService.listCmsDestinations(),
          adminService.listCmsFaqs(),
          adminService.getSiteSettings(),
          adminService.listAdminLeads(),
        ]);
      setSeoStats(statsRes);
      setPages(pagesRes || []);
      setDestinations(destRes || []);
      setFaqs(faqRes || []);
      setSettings(settingsRes);
      setLeadsData(leadsRes || { enquiries: [], eventCounts: {} });
    } catch (err) {
      setError(extractApiError(err, "Unable to load CMS & SEO workspace"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openPageModal = (pg = null) => {
    setEditingPage(pg);
    if (pg) {
      setPageForm({
        slug: pg.slug || "",
        pageType: pg.pageType || "SERVICE",
        title: pg.title || "",
        h1: pg.h1 || "",
        subtitle: pg.subtitle || "",
        heroImage: pg.heroImage || "",
        heroImageAlt: pg.heroImageAlt || "",
        seoTitle: pg.seo?.title || "",
        seoDescription: pg.seo?.description || "",
        canonicalUrl: pg.seo?.canonicalUrl || "",
        status: pg.status || "DRAFT",
        scheduledPublishAt: pg.scheduledPublishAt
          ? pg.scheduledPublishAt.slice(0, 16)
          : "",
      });
    } else {
      setPageForm({
        slug: "",
        pageType: "SERVICE",
        title: "",
        h1: "",
        subtitle: "",
        heroImage: "",
        heroImageAlt: "",
        seoTitle: "",
        seoDescription: "",
        canonicalUrl: "https://challabrotherstourtravels.com/",
        status: "DRAFT",
        scheduledPublishAt: "",
      });
    }
    setPageModal(true);
  };

  const handleSavePage = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        slug: pageForm.slug,
        pageType: pageForm.pageType,
        title: pageForm.title,
        h1: pageForm.h1,
        subtitle: pageForm.subtitle,
        heroImage: pageForm.heroImage,
        heroImageAlt: pageForm.heroImageAlt,
        seo: {
          title: pageForm.seoTitle,
          description: pageForm.seoDescription,
          canonicalUrl: pageForm.canonicalUrl,
        },
        status: pageForm.status,
        ...(pageForm.scheduledPublishAt
          ? { scheduledPublishAt: new Date(pageForm.scheduledPublishAt).toISOString() }
          : {}),
      };
      if (editingPage) {
        await adminService.updateCmsPage(editingPage._id, payload);
        toast.success("CMS page updated");
      } else {
        await adminService.createCmsPage(payload);
        toast.success("CMS page created");
      }
      setPageModal(false);
      loadAll();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save CMS page"));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (pg, status) => {
    try {
      await adminService.updateCmsPageStatus(pg._id, { status });
      toast.success(`Page "${pg.slug}" marked ${status}`);
      loadAll();
    } catch (err) {
      toast.error(extractApiError(err, "Cannot change page status"));
    }
  };

  const handleSaveFaq = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingFaq) {
        await adminService.updateCmsFaq(editingFaq._id, faqForm);
        toast.success("FAQ updated");
      } else {
        await adminService.createCmsFaq(faqForm);
        toast.success("FAQ created");
      }
      setFaqModal(false);
      loadAll();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save FAQ"));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDest = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: destForm.name,
        slug: destForm.slug,
        country: destForm.country,
        state: destForm.state,
        shortDescription: destForm.shortDescription,
        description: destForm.description,
        mainImage: destForm.mainImage,
        seo: {
          title: destForm.seoTitle,
          description: destForm.seoDescription,
        },
        isActive: destForm.isActive,
      };
      if (editingDest) {
        await adminService.updateCmsDestination(editingDest._id, payload);
        toast.success("Destination updated");
      } else {
        await adminService.createCmsDestination(payload);
        toast.success("Destination created");
      }
      setDestModal(false);
      loadAll();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save destination"));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      await adminService.updateSiteSettings({
        businessProfile: settings.businessProfile,
        searchConsole: settings.searchConsole,
      });
      toast.success("Business Profile & Search Console settings saved");
      loadAll();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save settings"));
    } finally {
      setSaving(false);
    }
  };

  const handleLeadStatus = async (leadId, status) => {
    try {
      await adminService.updateAdminLead(leadId, { status });
      toast.success(`Lead marked ${status}`);
      loadAll();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update lead"));
    }
  };

  return (
    <>
      <Seo
        title="Admin CMS, Local SEO & Leads"
        canonicalPath="/admin/cms"
        noIndex
      />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              CMS, Local SEO, GBP &amp; Lead Management
            </h1>
            <p className="text-sm text-slate-600">
              Manage Challa Brother Tour &amp; Travels pages, destinations, FAQs,
              Search Console readiness, and real customer enquiries.
            </p>
          </div>
          <Button onClick={() => openPageModal(null)}>
            <Plus className="h-4 w-4" />
            New CMS Page
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === t.id
                    ? "bg-teal-600 text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <LoadingState label="Loading CMS & SEO data..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadAll} />
        ) : (
          <>
            {tab === "dashboard" && seoStats && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Published CMS Pages
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                      {seoStats.publishedPages} / {seoStats.totalPages}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      XML Sitemap URLs
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-teal-700">
                      {seoStats.sitemap?.urlCount || 0}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {seoStats.sitemap?.status} • Excludes private/admin routes
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Search Console Verification
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-slate-900">
                      {seoStats.searchConsole?.configured
                        ? "Configured"
                        : "Pending Tag Setup"}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Method: {seoStats.searchConsole?.verificationMethod}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Submitted Enquiries
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {seoStats.leads?.totalEnquiries || 0}
                    </p>
                  </Card>
                </div>

                <Card className="p-6">
                  <h2 className="text-lg font-bold text-slate-900">
                    On-Page Technical SEO Audit (Published Pages)
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Live database check across published pages. Note: Google indexing
                    and ranking positions are only confirmed inside Google Search Console.
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {[
                      { label: "Missing SEO Title", val: seoStats.audit.missingSeoTitle },
                      { label: "Missing Meta Desc", val: seoStats.audit.missingMetaDesc },
                      { label: "Missing H1", val: seoStats.audit.missingH1 },
                      { label: "Missing Canonical", val: seoStats.audit.missingCanonical },
                      { label: "Missing Image Alt", val: seoStats.audit.missingImageAlt },
                    ].map((chk) => (
                      <div
                        key={chk.label}
                        className={`rounded-xl border p-3 ${
                          chk.val === 0
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-amber-200 bg-amber-50"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold">
                          {chk.val === 0 ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                          )}
                          {chk.label}
                        </div>
                        <p className="mt-1 text-xl font-extrabold text-slate-900">
                          {chk.val}
                        </p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {tab === "pages" && (
              <div className="space-y-3">
                {pages.map((pg) => (
                  <Card key={pg._id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={PAGE_STATUS_TONE[pg.status] || "slate"}>
                            {pg.status}
                          </Badge>
                          <Badge tone="teal">{pg.pageType}</Badge>
                          <code className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                            /{pg.slug === "home" ? "" : pg.slug}
                          </code>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">
                          {pg.title}
                        </h3>
                        <p className="text-xs text-slate-600">
                          SEO Title: {pg.seo?.title || "Missing"}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setPreviewPage(pg)}
                        >
                          <Eye className="mr-1 h-3.5 w-3.5" />
                          Preview
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openPageModal(pg)}
                        >
                          <Edit3 className="mr-1 h-3.5 w-3.5" />
                          Edit
                        </Button>
                        {pg.status !== "PUBLISHED" ? (
                          <Button
                            size="sm"
                            onClick={() => handleQuickStatus(pg, "PUBLISHED")}
                          >
                            Publish
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleQuickStatus(pg, "UNPUBLISHED")}
                          >
                            Unpublish
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {tab === "destinations" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-900">
                      Destinations ({destinations.length})
                    </h2>
                    <Button
                      size="sm"
                      onClick={() => {
                        setEditingDest(null);
                        setDestForm({
                          name: "",
                          slug: "",
                          country: "India",
                          state: "Uttar Pradesh",
                          shortDescription: "",
                          description: "",
                          mainImage: "",
                          seoTitle: "",
                          seoDescription: "",
                          isActive: true,
                        });
                        setDestModal(true);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Destination
                    </Button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {destinations.map((d) => (
                      <div
                        key={d._id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            {d.name}{" "}
                            <span className="text-xs font-normal text-slate-500">
                              (/destinations/{d.slug})
                            </span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {d.state}, {d.country} •{" "}
                            {d.isActive ? "Published" : "Inactive"}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingDest(d);
                            setDestForm({
                              name: d.name,
                              slug: d.slug,
                              country: d.country,
                              state: d.state || "",
                              shortDescription: d.shortDescription || "",
                              description: d.description || "",
                              mainImage: d.mainImage || "",
                              seoTitle: d.seo?.title || "",
                              seoDescription: d.seo?.description || "",
                              isActive: d.isActive !== false,
                            });
                            setDestModal(true);
                          }}
                        >
                          Edit
                        </Button>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                      <HelpCircle className="h-5 w-5 text-teal-600" />
                      SEO FAQs ({faqs.length})
                    </h2>
                    <Button
                      size="sm"
                      onClick={() => {
                        setEditingFaq(null);
                        setFaqForm({
                          question: "",
                          answer: "",
                          category: "GENERAL",
                          pageSlug: "home",
                          isPublished: true,
                          includeInSchema: true,
                        });
                        setFaqModal(true);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add FAQ
                    </Button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {faqs.map((f) => (
                      <div
                        key={f._id}
                        className="rounded-xl border border-slate-200 p-3 text-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-slate-900">{f.question}</p>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingFaq(f);
                                setFaqForm({
                                  question: f.question,
                                  answer: f.answer,
                                  category: f.category,
                                  pageSlug: f.pageSlug || "home",
                                  isPublished: f.isPublished !== false,
                                  includeInSchema: f.includeInSchema !== false,
                                });
                                setFaqModal(true);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={async () => {
                                await adminService.deleteCmsFaq(f._id);
                                toast.success("FAQ deleted");
                                loadAll();
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{f.answer}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {tab === "gbp" && settings && (
              <form onSubmit={handleSaveSettings} className="grid gap-6 lg:grid-cols-2">
                <Card className="space-y-4 p-6">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Google Business Profile Information
                    </h2>
                    <p className="text-xs text-slate-500">
                      Maintain consistent NAP details for Challa Brother Tour &amp;
                      Travels. Note: This prepares profile content and does not
                      modify Google Business Profile directly via API.
                    </p>
                  </div>
                  <Input
                    label="Business Name"
                    value={settings.businessProfile?.businessName || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        businessProfile: {
                          ...settings.businessProfile,
                          businessName: e.target.value,
                        },
                      })
                    }
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Phone Number"
                      value={settings.businessProfile?.phone || ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          businessProfile: {
                            ...settings.businessProfile,
                            phone: e.target.value,
                          },
                        })
                      }
                    />
                    <Input
                      label="Email"
                      value={settings.businessProfile?.email || ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          businessProfile: {
                            ...settings.businessProfile,
                            email: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <Input
                    label="Street Address (Enter only when verified)"
                    value={settings.businessProfile?.address || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        businessProfile: {
                          ...settings.businessProfile,
                          address: e.target.value,
                        },
                      })
                    }
                  />
                  <Input
                    label="Opening Hours (Enter only when verified)"
                    placeholder="e.g. Mo-Su 06:00-22:00"
                    value={settings.businessProfile?.openingHours || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        businessProfile: {
                          ...settings.businessProfile,
                          openingHours: e.target.value,
                        },
                      })
                    }
                  />
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Business Profile"}
                  </Button>
                </Card>

                <Card className="space-y-4 p-6">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Google Search Console &amp; Analytics Readiness
                    </h2>
                    <p className="text-xs text-slate-500">
                      Configure verification meta tag, preferred domain, and GA4/GTM IDs.
                    </p>
                  </div>
                  <Input
                    label="Preferred Production Domain"
                    value={settings.searchConsole?.preferredDomain || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        searchConsole: {
                          ...settings.searchConsole,
                          preferredDomain: e.target.value,
                        },
                      })
                    }
                  />
                  <Select
                    label="Verification Method"
                    value={settings.searchConsole?.verificationMethod || "HTML_TAG"}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        searchConsole: {
                          ...settings.searchConsole,
                          verificationMethod: e.target.value,
                        },
                      })
                    }
                  >
                    <option value="HTML_TAG">HTML Meta Tag</option>
                    <option value="HTML_FILE">HTML Verification File</option>
                    <option value="DNS">DNS TXT Record</option>
                  </Select>
                  <Input
                    label="Google Site Verification Token"
                    placeholder="google-site-verification content value"
                    value={settings.searchConsole?.verificationMetaTag || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        searchConsole: {
                          ...settings.searchConsole,
                          verificationMetaTag: e.target.value,
                        },
                      })
                    }
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="GA4 Measurement ID (Optional)"
                      placeholder="G-XXXXXXXXXX"
                      value={settings.searchConsole?.ga4MeasurementId || ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          searchConsole: {
                            ...settings.searchConsole,
                            ga4MeasurementId: e.target.value,
                          },
                        })
                      }
                    />
                    <Input
                      label="GTM Container ID (Optional)"
                      placeholder="GTM-XXXXXXX"
                      value={settings.searchConsole?.gtmContainerId || ""}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          searchConsole: {
                            ...settings.searchConsole,
                            gtmContainerId: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    <p className="font-bold text-slate-800">
                      GSC Deployment Checklist:
                    </p>
                    <ol className="mt-1 list-inside list-decimal space-y-1">
                      <li>Add property https://challabrotherstourtravels.com in Search Console.</li>
                      <li>Verify ownership using HTML Meta Tag or DNS TXT record.</li>
                      <li>Submit sitemap: https://challabrotherstourtravels.com/sitemap.xml</li>
                      <li>Inspect &amp; request indexing for homepage and 9 Varanasi service pages.</li>
                    </ol>
                  </div>
                </Card>
              </form>
            )}

            {tab === "leads" && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Phone Clicks
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-teal-700">
                      {leadsData.eventCounts?.PHONE_CLICK || 0}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      WhatsApp Clicks
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                      {leadsData.eventCounts?.WHATSAPP_CLICK || 0}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Contact &amp; Vehicle Forms
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {(leadsData.eventCounts?.CONTACT_FORM || 0) +
                        (leadsData.eventCounts?.VEHICLE_ENQUIRY || 0)}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Total Submitted Enquiries
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900">
                      {leadsData.enquiries?.length || 0}
                    </p>
                  </Card>
                </div>

                <div className="space-y-3">
                  {(leadsData.enquiries || []).map((lead) => (
                    <Card key={lead._id} className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="teal">{lead.enquiryType}</Badge>
                            <Badge tone="amber">{lead.status}</Badge>
                            <span className="text-xs text-slate-500">
                              from {lead.sourcePage} • {formatDateTime(lead.createdAt)}
                            </span>
                          </div>
                          <p className="font-bold text-slate-900">
                            {lead.fullName} — {lead.phone}
                            {lead.email ? ` (${lead.email})` : ""}
                          </p>
                          {(lead.pickupLocation || lead.dropLocation || lead.travelDate) && (
                            <p className="text-xs text-slate-600">
                              Route: {lead.pickupLocation || "—"} →{" "}
                              {lead.dropLocation || "—"}{" "}
                              {lead.travelDate ? `• Date: ${lead.travelDate}` : ""}
                              {lead.vehicleType ? ` • Vehicle: ${lead.vehicleType}` : ""}
                            </p>
                          )}
                          {lead.message && (
                            <p className="text-sm text-slate-700">{lead.message}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {["CONTACTED", "CONVERTED", "CLOSED"].map((st) => (
                            <Button
                              key={st}
                              size="sm"
                              variant={lead.status === st ? "primary" : "outline"}
                              onClick={() => handleLeadStatus(lead._id, st)}
                            >
                              {st}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* CMS Page Editor Modal */}
      <Modal
        isOpen={pageModal}
        onClose={() => setPageModal(false)}
        title={editingPage ? `Edit Page: /${editingPage.slug}` : "Create CMS Page"}
      >
        <form onSubmit={handleSavePage} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="URL Slug"
              required
              value={pageForm.slug}
              onChange={(e) => setPageForm({ ...pageForm, slug: e.target.value })}
              placeholder="taxi-service-in-varanasi"
            />
            <Select
              label="Page Type"
              value={pageForm.pageType}
              onChange={(e) => setPageForm({ ...pageForm, pageType: e.target.value })}
            >
              <option value="SERVICE">SERVICE</option>
              <option value="HOME">HOME</option>
              <option value="ABOUT">ABOUT</option>
              <option value="CONTACT">CONTACT</option>
              <option value="POLICY">POLICY</option>
              <option value="CUSTOM">CUSTOM</option>
            </Select>
          </div>
          <Input
            label="Page Title"
            required
            value={pageForm.title}
            onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })}
          />
          <Input
            label="H1 Heading"
            required
            value={pageForm.h1}
            onChange={(e) => setPageForm({ ...pageForm, h1: e.target.value })}
          />
          <Input
            label="Subtitle / Intro"
            value={pageForm.subtitle}
            onChange={(e) => setPageForm({ ...pageForm, subtitle: e.target.value })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Hero Image URL"
              value={pageForm.heroImage}
              onChange={(e) => setPageForm({ ...pageForm, heroImage: e.target.value })}
            />
            <Input
              label="Hero Image Alt Text"
              value={pageForm.heroImageAlt}
              onChange={(e) => setPageForm({ ...pageForm, heroImageAlt: e.target.value })}
            />
          </div>
          <Input
            label="SEO Title"
            required
            value={pageForm.seoTitle}
            onChange={(e) => setPageForm({ ...pageForm, seoTitle: e.target.value })}
          />
          <Input
            label="Meta Description"
            required
            value={pageForm.seoDescription}
            onChange={(e) => setPageForm({ ...pageForm, seoDescription: e.target.value })}
          />
          <Input
            label="Canonical URL"
            value={pageForm.canonicalUrl}
            onChange={(e) => setPageForm({ ...pageForm, canonicalUrl: e.target.value })}
          />
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            <p className="font-semibold text-slate-500">Google Search Snippet Preview</p>
            <p className="mt-1 font-bold text-blue-700">
              {pageForm.seoTitle || "SEO Title Preview"}
            </p>
            <p className="text-emerald-700">
              {pageForm.canonicalUrl || `https://challabrotherstourtravels.com/${pageForm.slug}`}
            </p>
            <p className="mt-0.5 text-slate-600">
              {pageForm.seoDescription || "Meta description preview..."}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Status"
              value={pageForm.status}
              onChange={(e) => setPageForm({ ...pageForm, status: e.target.value })}
            >
              <option value="DRAFT">DRAFT</option>
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="UNPUBLISHED">UNPUBLISHED</option>
            </Select>
            {pageForm.status === "SCHEDULED" && (
              <Input
                label="Schedule Publish At"
                type="datetime-local"
                value={pageForm.scheduledPublishAt}
                onChange={(e) =>
                  setPageForm({ ...pageForm, scheduledPublishAt: e.target.value })
                }
              />
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPageModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Page"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={Boolean(previewPage)}
        onClose={() => setPreviewPage(null)}
        title={`Preview: /${previewPage?.slug || ""}`}
      >
        {previewPage && (
          <div className="space-y-3 text-sm">
            <p className="text-xs font-semibold text-teal-700">
              SEO Title: {previewPage.seo?.title}
            </p>
            <h2 className="text-xl font-bold text-slate-900">{previewPage.h1}</h2>
            <p className="text-slate-600">{previewPage.subtitle}</p>
            {(previewPage.contentSections || []).map((s, i) => (
              <div key={i} className="rounded-xl bg-slate-50 p-3">
                <p className="font-bold text-slate-900">{s.heading}</p>
                <p className="mt-1 text-xs text-slate-600">{s.body}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* FAQ Modal */}
      <Modal
        isOpen={faqModal}
        onClose={() => setFaqModal(false)}
        title={editingFaq ? "Edit FAQ" : "Add SEO FAQ"}
      >
        <form onSubmit={handleSaveFaq} className="space-y-3">
          <Input
            label="Question"
            required
            value={faqForm.question}
            onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
          />
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Answer
            </label>
            <textarea
              rows={4}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              value={faqForm.answer}
              onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
            />
          </div>
          <Select
            label="Category"
            value={faqForm.category}
            onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })}
          >
            <option value="GENERAL">GENERAL</option>
            <option value="TAXI">TAXI</option>
            <option value="AIRPORT">AIRPORT</option>
            <option value="OUTSTATION">OUTSTATION</option>
            <option value="TOUR_PACKAGE">TOUR_PACKAGE</option>
            <option value="TEMPO_TRAVELLER">TEMPO_TRAVELLER</option>
          </Select>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setFaqModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              Save FAQ
            </Button>
          </div>
        </form>
      </Modal>

      {/* Destination Modal */}
      <Modal
        isOpen={destModal}
        onClose={() => setDestModal(false)}
        title={editingDest ? `Edit Destination: ${editingDest.name}` : "Add Destination"}
      >
        <form onSubmit={handleSaveDest} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Destination Name"
              required
              value={destForm.name}
              onChange={(e) => setDestForm({ ...destForm, name: e.target.value })}
            />
            <Input
              label="Slug"
              required
              value={destForm.slug}
              onChange={(e) => setDestForm({ ...destForm, slug: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Country"
              required
              value={destForm.country}
              onChange={(e) => setDestForm({ ...destForm, country: e.target.value })}
            />
            <Input
              label="State"
              value={destForm.state}
              onChange={(e) => setDestForm({ ...destForm, state: e.target.value })}
            />
          </div>
          <Input
            label="Short Description"
            value={destForm.shortDescription}
            onChange={(e) => setDestForm({ ...destForm, shortDescription: e.target.value })}
          />
          <Input
            label="Main Image URL"
            value={destForm.mainImage}
            onChange={(e) => setDestForm({ ...destForm, mainImage: e.target.value })}
          />
          <Input
            label="SEO Title"
            value={destForm.seoTitle}
            onChange={(e) => setDestForm({ ...destForm, seoTitle: e.target.value })}
          />
          <Input
            label="Meta Description"
            value={destForm.seoDescription}
            onChange={(e) => setDestForm({ ...destForm, seoDescription: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDestModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              Save Destination
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
