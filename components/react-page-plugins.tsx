import type { CellPlugin } from "@react-page/editor"

// Hero Section Plugin
export const heroPlugin: CellPlugin<{
  title: string
  subtitle: string
  ctaText: string
  ctaLink: string
  backgroundImage: string
}> = {
  id: "page/hero",
  title: "Hero Section",
  description: "Full-width hero banner with title, subtitle, and CTA",
  version: 1,
  controls: {
    type: "autoform",
    schema: {
      properties: {
        title: { type: "string", default: "Welcome" },
        subtitle: { type: "string", default: "Project tagline" },
        ctaText: { type: "string", default: "Learn More" },
        ctaLink: { type: "string", default: "/our-project" },
        backgroundImage: { type: "string", default: "" },
      },
      required: ["title"],
    },
  },
  Renderer: ({ data }) => (
    <section className="relative py-24 md:py-32 bg-muted/30 overflow-hidden">
      {data.backgroundImage && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url(${data.backgroundImage})` }}
        />
      )}
      <div className="relative container mx-auto px-4 text-center">
        <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6">
          {data.title || "Hero Title"}
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
          {data.subtitle || "Add your subtitle here"}
        </p>
        {data.ctaText && (
          <a
            href={data.ctaLink || "#"}
            className="inline-flex items-center px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90"
          >
            {data.ctaText}
          </a>
        )}
      </div>
    </section>
  ),
}

// Stats Counter Plugin
export const statsPlugin: CellPlugin<{
  stats: Array<{ label: string; value: number; suffix: string }>
}> = {
  id: "page/stats",
  title: "Stats Counter",
  description: "Animated statistics counter section",
  version: 1,
  controls: {
    type: "autoform",
    schema: {
      properties: {
        stats: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              value: { type: "number" },
              suffix: { type: "string", default: "" },
            },
          },
          default: [
            { label: "Partners", value: 12, suffix: "+" },
            { label: "Publications", value: 25, suffix: "" },
            { label: "Countries", value: 8, suffix: "" },
          ],
        },
      },
    },
  },
  Renderer: ({ data }) => (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {(data.stats || []).map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-primary mb-2">
                {stat.value}
                {stat.suffix}
              </div>
              <div className="text-muted-foreground font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  ),
}

// Feature Cards Plugin
export const featureCardsPlugin: CellPlugin<{
  title: string
  subtitle: string
  cards: Array<{ title: string; description: string; icon: string }>
}> = {
  id: "page/feature-cards",
  title: "Feature Cards",
  description: "Grid of feature cards with icons",
  version: 1,
  controls: {
    type: "autoform",
    schema: {
      properties: {
        title: { type: "string", default: "Our Features" },
        subtitle: { type: "string", default: "" },
        cards: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              description: { type: "string" },
              icon: { type: "string", default: "🌱" },
            },
          },
          default: [
            { title: "AI-Powered", description: "Advanced machine learning", icon: "🤖" },
            { title: "Sustainable", description: "Eco-friendly solutions", icon: "🌿" },
            { title: "Precision", description: "Accurate monitoring", icon: "📊" },
          ],
        },
      },
    },
  },
  Renderer: ({ data }) => (
    <section className="py-20">
      <div className="container mx-auto px-4">
        {data.title && (
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">{data.title}</h2>
            {data.subtitle && (
              <p className="text-muted-foreground max-w-2xl mx-auto">{data.subtitle}</p>
            )}
          </div>
        )}
        <div className="grid md:grid-cols-3 gap-6">
          {(data.cards || []).map((card, i) => (
            <div
              key={i}
              className="p-6 rounded-xl bg-card border border-border hover:shadow-lg transition-shadow"
            >
              <div className="text-4xl mb-4">{card.icon}</div>
              <h3 className="text-xl font-semibold text-foreground mb-2">{card.title}</h3>
              <p className="text-muted-foreground">{card.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  ),
}

// CTA Banner Plugin
export const ctaBannerPlugin: CellPlugin<{
  title: string
  description: string
  buttonText: string
  buttonLink: string
  variant: "primary" | "secondary"
}> = {
  id: "page/cta-banner",
  title: "CTA Banner",
  description: "Call-to-action banner with button",
  version: 1,
  controls: {
    type: "autoform",
    schema: {
      properties: {
        title: { type: "string", default: "Ready to Learn More?" },
        description: { type: "string", default: "Join us in revolutionizing agriculture" },
        buttonText: { type: "string", default: "Get Started" },
        buttonLink: { type: "string", default: "/contact" },
        variant: { type: "string", enum: ["primary", "secondary"], default: "primary" },
      },
    },
  },
  Renderer: ({ data }) => (
    <section
      className={`py-16 ${data.variant === "primary" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
    >
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">{data.title || "CTA Title"}</h2>
        <p
          className={`max-w-2xl mx-auto mb-8 ${data.variant === "primary" ? "text-primary-foreground/80" : "text-muted-foreground"}`}
        >
          {data.description}
        </p>
        <a
          href={data.buttonLink || "#"}
          className={`inline-flex items-center px-6 py-3 rounded-lg font-medium ${
            data.variant === "primary"
              ? "bg-background text-foreground hover:bg-background/90"
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          }`}
        >
          {data.buttonText || "Click Here"}
        </a>
      </div>
    </section>
  ),
}

// Two Column Layout Plugin
export const twoColumnPlugin: CellPlugin<{
  imageUrl: string
  imagePosition: "left" | "right"
  title: string
  content: string
  buttonText: string
  buttonLink: string
}> = {
  id: "page/two-column",
  title: "Two Column Layout",
  description: "Image and text side by side",
  version: 1,
  controls: {
    type: "autoform",
    schema: {
      properties: {
        imageUrl: { type: "string", default: "" },
        imagePosition: { type: "string", enum: ["left", "right"], default: "left" },
        title: { type: "string", default: "Section Title" },
        content: { type: "string", default: "Add your content here..." },
        buttonText: { type: "string", default: "" },
        buttonLink: { type: "string", default: "" },
      },
    },
  },
  Renderer: ({ data }) => (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div
          className={`grid lg:grid-cols-2 gap-12 items-center ${data.imagePosition === "right" ? "lg:flex-row-reverse" : ""}`}
        >
          <div className={data.imagePosition === "right" ? "order-2" : ""}>
            {data.imageUrl ? (
              <img
                src={data.imageUrl}
                alt=""
                className="rounded-2xl w-full aspect-[4/3] object-cover"
              />
            ) : (
              <div className="rounded-2xl w-full aspect-[4/3] bg-muted flex items-center justify-center text-muted-foreground">
                Add Image URL
              </div>
            )}
          </div>
          <div className={data.imagePosition === "right" ? "order-1" : ""}>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">{data.title}</h2>
            <p className="text-muted-foreground mb-8 leading-relaxed whitespace-pre-wrap">
              {data.content}
            </p>
            {data.buttonText && (
              <a
                href={data.buttonLink || "#"}
                className="inline-flex items-center px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90"
              >
                {data.buttonText}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  ),
}

// Quote/Testimonial Plugin
export const quotePlugin: CellPlugin<{
  quote: string
  author: string
  role: string
  imageUrl: string
}> = {
  id: "page/quote",
  title: "Quote / Testimonial",
  description: "Highlighted quote with author",
  version: 1,
  controls: {
    type: "autoform",
    schema: {
      properties: {
        quote: { type: "string", default: "Add your quote here..." },
        author: { type: "string", default: "Author Name" },
        role: { type: "string", default: "Role / Organization" },
        imageUrl: { type: "string", default: "" },
      },
    },
  },
  Renderer: ({ data }) => (
    <section className="py-16 bg-muted/30">
      <div className="container mx-auto px-4 max-w-3xl text-center">
        <blockquote className="text-2xl md:text-3xl font-medium text-foreground italic mb-6">
          &quot;{data.quote}&quot;
        </blockquote>
        <div className="flex items-center justify-center gap-4">
          {data.imageUrl && (
            <img src={data.imageUrl} alt="" className="w-12 h-12 rounded-full object-cover" />
          )}
          <div className="text-left">
            <div className="font-semibold text-foreground">{data.author}</div>
            <div className="text-sm text-muted-foreground">{data.role}</div>
          </div>
        </div>
      </div>
    </section>
  ),
}

// Accordion/FAQ Plugin
export const accordionPlugin: CellPlugin<{
  title: string
  items: Array<{ question: string; answer: string }>
}> = {
  id: "page/accordion",
  title: "FAQ / Accordion",
  description: "Expandable questions and answers",
  version: 1,
  controls: {
    type: "autoform",
    schema: {
      properties: {
        title: { type: "string", default: "Frequently Asked Questions" },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              question: { type: "string" },
              answer: { type: "string" },
            },
          },
          default: [
            {
              question: "What is the project about?",
              answer: "Replace this answer with your project description.",
            },
            { question: "Who are the partners?", answer: "List your partners here." },
          ],
        },
      },
    },
  },
  Renderer: ({ data }) => (
    <section className="py-20">
      <div className="container mx-auto px-4 max-w-3xl">
        {data.title && <h2 className="text-3xl font-bold text-center mb-12">{data.title}</h2>}
        <div className="space-y-4">
          {(data.items || []).map((item, i) => (
            <details key={i} className="group border border-border rounded-lg">
              <summary className="flex items-center justify-between p-4 cursor-pointer font-medium text-foreground">
                {item.question}
                <span className="ml-4 text-muted-foreground group-open:rotate-180 transition-transform">
                  ▼
                </span>
              </summary>
              <div className="px-4 pb-4 text-muted-foreground">{item.answer}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  ),
}

// Partners Logo Grid Plugin
export const partnersGridPlugin: CellPlugin<{
  title: string
  partners: Array<{ name: string; logoUrl: string; link: string }>
}> = {
  id: "page/partners-grid",
  title: "Partners Logo Grid",
  description: "Display partner logos in a grid",
  version: 1,
  controls: {
    type: "autoform",
    schema: {
      properties: {
        title: { type: "string", default: "Our Partners" },
        partners: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              logoUrl: { type: "string" },
              link: { type: "string" },
            },
          },
          default: [],
        },
      },
    },
  },
  Renderer: ({ data }) => (
    <section className="py-16 bg-muted/30">
      <div className="container mx-auto px-4">
        {data.title && <h2 className="text-2xl font-bold text-center mb-8">{data.title}</h2>}
        <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12">
          {(data.partners || []).map((partner, i) => (
            <a
              key={i}
              href={partner.link || "#"}
              className="w-24 h-16 grayscale hover:grayscale-0 opacity-60 hover:opacity-100 transition-all"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src={partner.logoUrl}
                alt={partner.name}
                className="w-full h-full object-contain"
              />
            </a>
          ))}
        </div>
      </div>
    </section>
  ),
}

// Alert/Notice Plugin
export const alertPlugin: CellPlugin<{
  type: "info" | "success" | "warning" | "error"
  title: string
  content: string
}> = {
  id: "page/alert",
  title: "Alert / Notice",
  description: "Colored alert box for important info",
  version: 1,
  controls: {
    type: "autoform",
    schema: {
      properties: {
        type: { type: "string", enum: ["info", "success", "warning", "error"], default: "info" },
        title: { type: "string", default: "Notice" },
        content: { type: "string", default: "Important information here..." },
      },
    },
  },
  Renderer: ({ data }) => {
    const colors = {
      info: "bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-200",
      success:
        "bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-200",
      warning:
        "bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-200",
      error:
        "bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-200",
    }
    return (
      <div className={`p-4 rounded-lg border ${colors[data.type || "info"]}`}>
        {data.title && <div className="font-semibold mb-1">{data.title}</div>}
        <div>{data.content}</div>
      </div>
    )
  },
}

// Export all custom plugins
export const customPlugins = [
  heroPlugin,
  statsPlugin,
  featureCardsPlugin,
  ctaBannerPlugin,
  twoColumnPlugin,
  quotePlugin,
  accordionPlugin,
  partnersGridPlugin,
  alertPlugin,
]
