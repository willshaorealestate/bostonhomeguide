/*
 * Blog.tsx — BostonHomeGuide.com
 * SEO-optimized blog with articles and lead capture CTAs
 */
import { Fragment, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { Search, ArrowLeft, ChevronRight } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import FloatingCTA from "@/components/FloatingCTA";
import { toast } from "sonner";
import { useSEO } from "@/lib/seo";
import { trackLead } from "@/lib/analytics";
import { submitToFub, isValidEmail } from "@/lib/fub";
import { articles } from "@/data/blogPosts";
import { allNeighborhoods } from "@/data/neighborhoods";
import { AUTHOR, authorPerson } from "@/lib/author";
import ArticleBlock, { articlePhotos, isArticleBlock } from "@/components/ArticleBlock";

const HERO_IMAGE = "/images/site/boston-hero.webp";

const categories = ["All", "Buyer Guide", "Seller Guide", "Finance", "Strategy", "Neighborhoods", "Local Guide", "Life Stage", "Lifestyle"];

function ctaForCategory(category: string) {
  switch (category) {
    case "Seller Guide":
      return {
        heading: "Thinking About Selling?",
        body: "Our team has nearly 20 years of experience helping sellers price, prepare, and market their homes across Greater Boston. Send us a message and we'll follow up with a free home valuation.",
        primaryLabel: "Get a Free Home Valuation",
        primaryHref: "/sell",
      };
    case "Life Stage":
      return {
        heading: "Weighing Your Next Move?",
        body: "Whether you're downsizing, upsizing, or just starting to think it through, send us a message — we can help you map out what it actually looks like for your situation.",
        primaryLabel: "Send Us a Message",
        primaryHref: "/contact",
      };
    case "Lifestyle":
    case "Local Guide":
      return {
        heading: "Thinking of Making This Area Home?",
        body: "Our team has nearly 20 years of experience helping people find the right town and the right home across Greater Boston. Send us a message about what you're looking for.",
        primaryLabel: "Send Us a Message",
        primaryHref: "/contact",
      };
    default:
      return {
        heading: "Ready to Take the Next Step?",
        body: "Our team has nearly 20 years of experience helping buyers and sellers navigate the Greater Boston market. Send us a message and we'll follow up personally.",
        primaryLabel: "Send Us a Message",
        primaryHref: "/contact",
      };
  }
}

// Every mention of a town with a page on the site links to that town's page (Will wants
// town names to read as links throughout a post). "Reading" and "Harvard" are left out
// because they're also an everyday word and the university.
const TOWN_LINK_SKIP = new Set(["Reading", "Harvard"]);
const townSlugByName = new Map(
  allNeighborhoods.filter((n) => !TOWN_LINK_SKIP.has(n.name)).map((n) => [n.name, n.slug] as const)
);
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Longest names first so "North Andover" wins over "Andover". "Boston" only links as the city
// itself, not inside names like "Greater Boston", "South Boston" or "Boston Magazine", or in
// directions like "west of Boston", "into Boston" or "downtown Boston".
const townPattern = new RegExp(
  "\\b(" +
    Array.from(townSlugByName.keys())
      .sort((a, b) => b.length - a.length)
      .map((name) =>
        name === "Boston"
          ? "(?<!(?:Greater|South|East|North|of|into|downtown) )Boston(?! (?:Marathon|Magazine|Home Guide|Globe|Public|Common|College|University|Harbor))"
          : escapeRegExp(name)
      )
      .join("|") +
    ")\\b",
  "g"
);

function ArticleDetail({ slug }: { slug: string }) {
  const article = articles.find((a) => a.slug === slug);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!article) {
    return (
      <div className="min-h-screen bg-white">
        <Navigation />
        <div className="container pt-40 pb-20 text-center">
          <h1 className="text-3xl font-bold text-[#0D2137]">
            Article Not Found
          </h1>
          <Link href="/blog" className="mt-6 btn-gold inline-block">Back to Blog</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      await submitToFub({
        source: "Website — Blog Newsletter",
        firstName: email.split("@")[0],
        email,
        interest: "market-report",
        extraNote: `Wants to be notified when new market reports and guides are posted. Signed up from article: ${article.title}`,
      });
      toast.success("Thanks! We'll let you know when new market reports and guides are posted.");
      trackLead("blog-newsletter-signup");
      setEmail("");
    } catch {
      toast.error("Something went wrong. Please try again or call (781) 456-3541.");
    } finally {
      setSubmitting(false);
    }
  };

  const cta = ctaForCategory(article.category);
  const paragraphs = article.content.split("\n\n");
  const faqHeadingIndex = paragraphs.findIndex((p) => p.trim() === "**Frequently Asked Questions**");
  const inlineImages = article.images ?? [];
  const imageAfterIndex = new Map(
    inlineImages.map((src, k) => [Math.floor(((k + 1) * paragraphs.length) / (inlineImages.length + 1)), src])
  );

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <FloatingCTA />

      <section
        className="relative pt-32 pb-16 min-h-[40vh] flex items-end"
        style={{ backgroundImage: `url(${article.img})`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D2137]/90 via-[#0D2137]/50 to-[#0D2137]/30" />
        <div className="relative z-10 container pb-8">
          <Link href="/blog" className="flex items-center gap-2 text-white/60 hover:text-white text-sm font-body mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" /> All Articles
          </Link>
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs bg-white text-[#0D2137] font-bold px-2.5 py-1 rounded-xl font-body">{article.category}</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white max-w-3xl">
            {article.title}
          </h1>
          <div className="mt-6 flex items-center gap-3">
            <img
              src={AUTHOR.headshot}
              alt=""
              className="w-11 h-11 rounded-full object-cover border-2 border-white/80"
            />
            <p className="text-sm md:text-base text-white/85 font-body leading-snug">
              By{" "}
              <Link href="/about" rel="author" className="font-semibold text-white hover:underline">
                {AUTHOR.name}
              </Link>
              <span className="text-white/60"> · {AUTHOR.brokerage}</span>
              {article.date && (
                <>
                  <br className="sm:hidden" />
                  <span className="hidden sm:inline text-white/60"> · </span>
                  <time dateTime={isoDate(article.date)} className="text-white/70">{article.date}</time>
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl p-5 sm:p-8 border border-gray-100 shadow-sm prose prose-sm max-w-none">
                {paragraphs.map((para, i) => {
                  const formatLine = (line: string) => {
                    let formatted = line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

                    // Manual [text](url) links go first, pulled out behind placeholders so the
                    // townLinks auto-linker below can't match a town name inside the link text
                    // and nest a second <a> inside it.
                    const manualLinks: string[] = [];
                    formatted = formatted.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, text, href) => {
                      const external = /^https?:\/\//.test(href);
                      manualLinks.push(
                        `<a href="${href}" class="text-[#1D5C9E] font-semibold underline-offset-4 hover:underline"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${text}</a>`
                      );
                      return `@@LINK${manualLinks.length - 1}@@`;
                    });

                    formatted = formatted.replace(townPattern, (town) => {
                      const slug = townSlugByName.get(town);
                      if (!slug) return town;
                      return `<a href="/neighborhoods/${slug}" class="text-[#1D5C9E] font-semibold underline-offset-4 hover:underline">${town}</a>`;
                    });

                    formatted = formatted.replace(/@@LINK(\d+)@@/g, (_m, idx) => manualLinks[Number(idx)]);
                    return formatted;
                  };

                  const isFaqItem = faqHeadingIndex !== -1 && i > faqHeadingIndex;
                  const faqMatch = isFaqItem ? para.match(/^(.+?\?)\s+([\s\S]+)$/) : null;

                  let node: React.ReactNode;
                  if (isArticleBlock(para)) {
                    node = <ArticleBlock para={para} formatLine={formatLine} />;
                  } else if (para.startsWith("**") && para.endsWith("**")) {
                    node = (
                      <h2 className="text-xl md:text-2xl font-bold text-[#0D2137] mt-10 mb-3 leading-snug">
                        {para.replace(/\*\*/g, "")}
                      </h2>
                    );
                  } else if (faqMatch) {
                    const [, question, answer] = faqMatch;
                    node = (
                      <div className={`py-4 border-t border-gray-100 ${i === faqHeadingIndex + 1 ? "border-t-0 pt-0" : ""}`}>
                        <p className="font-bold text-[#0D2137] font-body text-base mb-1.5" dangerouslySetInnerHTML={{ __html: formatLine(question) }} />
                        <p className="text-gray-600 font-body text-base leading-relaxed" dangerouslySetInnerHTML={{ __html: formatLine(answer) }} />
                      </div>
                    );
                  } else {
                    // A paragraph can mix a heading/intro line with a following bullet or
                    // numbered list with no blank line between them. Group consecutive lines
                    // by type so each run renders as its own <h3>/<ul>/<ol>/<p> instead of
                    // collapsing into one flat, run-on paragraph.
                    type LineGroup = { type: "heading" | "bullets" | "numbered" | "text"; lines: string[] };
                    const groups: LineGroup[] = [];
                    para.split("\n").forEach((line) => {
                      const trimmed = line.trim();
                      const type: LineGroup["type"] = /^\*\*.+\*\*$/.test(trimmed)
                        ? "heading"
                        : /^-\s+/.test(trimmed)
                        ? "bullets"
                        : /^\d+\.\s+/.test(trimmed)
                        ? "numbered"
                        : "text";
                      const last = groups[groups.length - 1];
                      if (last && last.type === type) last.lines.push(trimmed);
                      else groups.push({ type, lines: [trimmed] });
                    });

                    node = (
                      <>
                        {groups.map((group, gi) => {
                          if (group.type === "heading") {
                            return (
                              <h2 key={gi} className="text-xl md:text-2xl font-bold text-[#0D2137] mt-10 mb-3 leading-snug">
                                {group.lines[0].replace(/\*\*/g, "")}
                              </h2>
                            );
                          }
                          if (group.type === "bullets") {
                            return (
                              <ul key={gi} className="list-disc pl-5 text-gray-600 font-body text-base leading-relaxed mb-4 space-y-1.5">
                                {group.lines.map((line, j) => (
                                  <li key={j} dangerouslySetInnerHTML={{ __html: formatLine(line.replace(/^-\s+/, "")) }} />
                                ))}
                              </ul>
                            );
                          }
                          if (group.type === "numbered") {
                            return (
                              <ol key={gi} className="list-decimal pl-5 text-gray-600 font-body text-base leading-relaxed mb-4 space-y-1.5">
                                {group.lines.map((line, j) => (
                                  <li key={j} dangerouslySetInnerHTML={{ __html: formatLine(line.replace(/^\d+\.\s+/, "")) }} />
                                ))}
                              </ol>
                            );
                          }
                          return (
                            <p key={gi} className="text-gray-600 font-body text-base leading-relaxed mb-4"
                              dangerouslySetInnerHTML={{ __html: formatLine(group.lines.join(" ")) }} />
                          );
                        })}
                      </>
                    );
                  }

                  const inlineImg = imageAfterIndex.get(i);
                  if (!inlineImg) return <Fragment key={i}>{node}</Fragment>;
                  return (
                    <Fragment key={i}>
                      {node}
                      <img
                        src={inlineImg}
                        alt={`${article.title}, illustration`}
                        loading="lazy"
                        className="w-full aspect-[16/9] object-cover rounded-2xl my-6"
                      />
                    </Fragment>
                  );
                })}
              </div>

              {/* About the author */}
              <aside aria-label="About the author" className="mt-8 bg-[#F4F6F8] rounded-2xl p-6 md:p-8 flex flex-col sm:flex-row gap-5 sm:items-center">
                <img
                  src={AUTHOR.headshot}
                  alt={AUTHOR.name}
                  loading="lazy"
                  className="w-20 h-20 rounded-full object-cover shrink-0"
                />
                <div>
                  <p className="text-sm font-semibold text-[#5B6270]">About the author</p>
                  <p className="mt-1 text-lg font-bold text-[#0D2137]">
                    {AUTHOR.name} · {AUTHOR.brokerage}
                  </p>
                  <p className="mt-1.5 text-base text-[#3A4049] leading-relaxed">{AUTHOR.bio}</p>
                  <Link href="/about" rel="author" className="mt-2 inline-block text-base font-semibold text-[#0D2137] hover:underline">
                    More about Will →
                  </Link>
                </div>
              </aside>

              {/* Article CTA */}
              <div className="mt-8 bg-[#0D2137] rounded-2xl p-8">
                <h3 className="text-white font-bold text-xl mb-3">
                  {cta.heading}
                </h3>
                <p className="text-white/70 font-body text-base mb-5">
                  {cta.body}
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link href={cta.primaryHref} className="btn-light text-sm">
                    {cta.primaryLabel}
                  </Link>
                  <a href="tel:+17814563541" className="btn-outline-light text-sm">
                    Call (781) 456-3541
                  </a>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-5">
              <div className="bg-[#0D2137] rounded-2xl p-6">
                <h3 className="text-white font-bold text-base mb-3">
                  Get More Insights
                </h3>
                <p className="text-white/60 text-base font-body mb-4">
                  Get notified when new market reports and guides are posted.
                </p>
                <form onSubmit={handleSignup} className="space-y-3">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your email address"
                    aria-label="Email address"
                    autoComplete="email"
                    required
                    className="w-full bg-[#1A3A5C] border border-white/20 rounded-xl px-4 py-3 text-base font-body text-white placeholder-white/40 focus:outline-none focus:border-white/60"
                  />
                  <button type="submit" disabled={submitting} className="btn-light w-full text-sm text-center disabled:opacity-60">
                    {submitting ? "Signing up..." : "Notify Me"}
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-gray-100">
                <h3 className="text-[#0D2137] font-bold text-base mb-4">
                  Related Articles
                </h3>
                <div className="space-y-3">
                  {articles.filter((a) => a.slug !== slug && a.category === article.category).slice(0, 3).map((a) => (
                    <Link key={a.slug} href={`/blog/${a.slug}`} className="flex items-start gap-3 group">
                      <img src={a.img} alt={a.title} loading="lazy" className="w-14 h-14 rounded-xl object-cover shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-[#0D2137] group-hover:text-[#1A3A5C] transition-colors font-body leading-snug">
                          {a.title}
                        </p>
                        <p className="text-sm text-gray-400 font-body mt-1">{a.category}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

const SITE_URL = "https://bostonhomeguide.com";

function isoDate(date: string) {
  const d = new Date(date);
  return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
}

function absoluteUrl(src: string) {
  return src.startsWith("http") ? src : `${SITE_URL}${src}`;
}

function blogPostingSchema(post: (typeof articles)[number]) {
  const published = new Date(post.date);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: [post.img, ...(post.images ?? []), ...articlePhotos(post.content)].map(absoluteUrl),
    ...(isNaN(published.getTime()) ? {} : { datePublished: published.toISOString().slice(0, 10) }),
    articleSection: post.category,
    mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
    author: authorPerson(),
    publisher: { "@type": "Organization", name: "BostonHomeGuide.com", url: SITE_URL },
  };
}

export default function BlogPage() {
  const params = useParams<{ slug?: string }>();
  const slug = params?.slug;
  const current = slug ? articles.find((a) => a.slug === slug) : undefined;
  const postSchema = useMemo(() => (current ? blogPostingSchema(current) : undefined), [current]);
  useSEO(
    current
      ? {
          title: current.seoTitle ?? current.title,
          description: current.excerpt,
          canonical: `${SITE_URL}/blog/${current.slug}`,
          schema: postSchema,
        }
      : {
          title: "Greater Boston Real Estate Blog | Will Shao",
          description: "Real estate tips, market insights, and neighborhood guides for Greater Boston and MetroWest MA homebuyers and sellers. Expert advice from Will Shao, REMAX Executive Realty.",
          canonical: `${SITE_URL}/blog`,
        }
  );
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  if (slug) return <ArticleDetail slug={slug} />;

  const filtered = articles.filter((a) => {
    const matchSearch = a.title.toLowerCase().includes(search.toLowerCase()) || a.excerpt.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "All" || a.category === category;
    return matchSearch && matchCat;
  });

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <FloatingCTA />

      <section
        className="relative pt-32 pb-20 min-h-[40vh] flex items-center"
        style={{ backgroundImage: `url(${HERO_IMAGE})`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="absolute inset-0 bg-[#0D2137]/65" />
        <div className="relative z-10 container text-center">
          <p className="text-sm font-semibold text-white/85 mb-3">Knowledge Center</p>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-5">
            Greater Boston Real Estate Guides
          </h1>
          <p className="text-white/80 font-body text-lg max-w-2xl mx-auto mb-8">
            Expert insights, local market analysis, and practical guides for buyers and sellers
            in Greater Boston and MetroWest Massachusetts.
          </p>
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles..."
              className="w-full pl-10 pr-4 py-3.5 rounded-full bg-white text-[#0D2137] font-body text-base focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Category filter */}
      <section className="bg-white border-b border-gray-100 sticky top-16 md:top-20 z-30">
        <div className="container py-3 flex items-center gap-2 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-xl text-sm font-body font-medium whitespace-nowrap transition-colors ${
                category === cat ? "bg-[#0D2137] text-white" : "bg-[#F4F6F8] text-[#0D2137] hover:bg-gray-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <section className="py-16">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((article) => (
              <Link
                key={article.slug}
                href={`/blog/${article.slug}`}
                className="group bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm card-hover"
              >
                <div className="relative aspect-[16/9] overflow-hidden">
                  <img
                    src={article.img}
                    alt={article.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="text-xs bg-[#0D2137] text-white font-bold px-2.5 py-1 rounded-xl font-body">
                      {article.category}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <h3
                    className="font-bold text-[#0D2137] text-base mb-2 group-hover:text-[#1976A8] transition-colors leading-snug"
                  >
                    {article.title}
                  </h3>
                  <p className="text-base text-gray-500 font-body leading-relaxed">{article.excerpt}</p>
                  <div className="mt-4 flex items-center gap-1 text-[#0D2137] text-sm font-semibold font-body">
                    Read Article <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
