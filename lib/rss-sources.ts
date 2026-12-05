import type { NewsCategory, NewsRegion } from "./types";

export interface RssFeedSource {
  name: string;
  label?: string;
  url: string;
}

export const UMUM_REGION_SOURCES: Record<NewsRegion, RssFeedSource[]> = {
  semua: [
    {
      name: "BBC World",
      url: "http://feeds.bbci.co.uk/news/world/rss.xml",
    },
    {
      name: "Antara News",
      url: "https://www.antaranews.com/rss/terkini.xml",
    },
    {
      name: "Kompas",
      // Feed Kompas langsung mengembalikan 403; gunakan indeks khusus kompas.com.
      url: "https://news.google.com/rss/search?q=site:kompas.com+when:7d&hl=id&gl=ID&ceid=ID:id",
    },
  ],
  timur_tengah: [
    {
      name: "BBC Middle East",
      url: "http://feeds.bbci.co.uk/news/world/middle_east/rss.xml",
    },
    {
      name: "Al Jazeera",
      url: "https://www.aljazeera.com/xml/rss/all.xml",
    },
    {
      name: "Google News Timur Tengah",
      url: "https://news.google.com/rss/search?q=(%22Middle+East%22+OR+%22Timur+Tengah%22+OR+Saudi+OR+Iran+OR+Israel+OR+Gaza+OR+UAE)+when:7d&hl=en-US&gl=US&ceid=US:en",
    },
  ],
  china: [
    {
      name: "SCMP China",
      url: "https://www.scmp.com/rss/91/feed",
    },
    {
      name: "BBC Asia",
      url: "http://feeds.bbci.co.uk/news/world/asia/rss.xml",
    },
    {
      name: "Google News China",
      url: "https://news.google.com/rss/search?q=(China+OR+Beijing+OR+Shanghai+OR+%22Chinese+economy%22)+when:7d&hl=en-US&gl=US&ceid=US:en",
    },
  ],
  amerika: [
    {
      name: "BBC US & Canada",
      url: "http://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml",
    },
    {
      name: "NPR News",
      url: "https://feeds.npr.org/1001/rss.xml",
    },
    {
      name: "Google News Amerika",
      url: "https://news.google.com/rss/search?q=(%22United+States%22+OR+Washington+OR+%22White+House%22+OR+%22US+economy%22)+when:7d&hl=en-US&gl=US&ceid=US:en",
    },
  ],
  eropa: [
    {
      name: "BBC Europe",
      url: "http://feeds.bbci.co.uk/news/world/europe/rss.xml",
    },
    {
      name: "Euronews",
      url: "https://www.euronews.com/rss?format=mrss&level=theme&name=news",
    },
    {
      name: "Google News Eropa",
      url: "https://news.google.com/rss/search?q=(%22European+Union%22+OR+Europe+OR+Germany+OR+France+OR+UK)+when:7d&hl=en-GB&gl=GB&ceid=GB:en",
    },
  ],
};

export const UMUM_REGION_META: Record<NewsRegion, { label: string }> = {
  semua: { label: "Semua Wilayah" },
  timur_tengah: { label: "Timur Tengah" },
  china: { label: "China" },
  amerika: { label: "Amerika" },
  eropa: { label: "Eropa" },
};

// Satu sumber ditempatkan pada kategori utama yang paling sesuai.
export const RSS_SOURCES: Record<NewsCategory, RssFeedSource[]> = {
  umum: UMUM_REGION_SOURCES.semua,
  // Urutan kurasi pengaruh teknologi/engineering; Berkeley memiliki dua kanal.
  riset: [
    {
      name: "MIT News",
      label: "MIT",
      url: "https://news.mit.edu/topic/mitartificial-intelligence2-rss.xml",
    },
    {
      name: "Stanford News",
      label: "Stanford",
      url: "https://news.google.com/rss/search?q=(site:news.stanford.edu+OR+site:hai.stanford.edu)+when:30d&hl=en-US&gl=US&ceid=US:en",
    },
    {
      name: "UC Berkeley - BAIR",
      url: "https://bair.berkeley.edu/blog/feed.xml",
    },
    {
      name: "UC Berkeley - Engineering",
      url: "https://news.google.com/rss/search?q=site%3Aengineering.berkeley.edu%2Fnews+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Carnegie Mellon University",
      url: "https://news.google.com/rss/search?q=site%3Acmu.edu+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Tsinghua University",
      url: "https://news.google.com/rss/search?q=site%3Atsinghua.edu.cn+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "ETH Zurich",
      url: "https://news.google.com/rss/search?q=site%3Aethz.ch+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "UIUC",
      url: "https://news.google.com/rss/search?q=%28site%3Agrainger.illinois.edu%2Fnews+OR+site%3Anews.illinois.edu%29+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Georgia Tech",
      url: "https://news.google.com/rss/search?q=site%3Agatech.edu+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Caltech",
      url: "https://news.google.com/rss/search?q=site%3Acaltech.edu+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "NUS News",
      label: "NUS Singapore",
      url: "https://news.google.com/rss/search?q=site:news.nus.edu.sg+when:30d&hl=en-SG&gl=SG&ceid=SG:en",
    },
    {
      name: "NTU Singapore",
      url: "https://news.google.com/rss/search?q=site%3Antu.edu.sg+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Oxford News",
      label: "Oxford",
      url: "https://news.google.com/rss/search?q=site:ox.ac.uk/news+when:30d&hl=en-GB&gl=GB&ceid=GB:en",
    },
    {
      name: "KAIST",
      url: "https://news.google.com/rss/search?q=site%3Akaist.ac.kr+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Institute of Science Tokyo",
      url: "https://news.google.com/rss/search?q=site%3Aisct.ac.jp+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "KAUST",
      url: "https://news.google.com/rss/search?q=%28site%3Akaust.edu.sa+OR+site%3Adiscovery.kaust.edu.sa%29+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "MBZUAI",
      url: "https://news.google.com/rss/search?q=site%3Ambzuai.ac.ae+%28research+OR+AI+OR+engineering%29+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Olin College of Engineering",
      url: "https://news.google.com/rss/search?q=site%3Aolin.edu+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "ITB",
      url: "https://news.google.com/rss/search?q=(site:itb.ac.id/berita+OR+%22ITB%22)+riset+OR+teknologi+OR+inovasi+when:30d&hl=id&gl=ID&ceid=ID:id",
    },
    {
      name: "ITS",
      url: "https://news.google.com/rss/search?q=site%3Aits.ac.id%2Fnews+when%3A30d&hl=id&gl=ID&ceid=ID%3Aid",
    },
    {
      name: "UI",
      url: "https://news.google.com/rss/search?q=(site:ui.ac.id+OR+%22Universitas+Indonesia%22)+riset+OR+teknologi+OR+inovasi+when:30d&hl=id&gl=ID&ceid=ID:id",
    },
    {
      name: "UGM",
      url: "https://news.google.com/rss/search?q=(site:ugm.ac.id/id/berita+OR+%22UGM%22)+riset+OR+teknologi+OR+inovasi+when:30d&hl=id&gl=ID&ceid=ID:id",
    },
  ],
  teknologi: [
    {
      name: "MIT Tech Review",
      url: "https://www.technologyreview.com/feed/",
    },
    {
      name: "Hacker News",
      url: "https://hnrss.org/frontpage",
    },
    {
      name: "Ars Technica",
      url: "https://feeds.arstechnica.com/arstechnica/technology-lab",
    },
    {
      name: "IEEE Spectrum",
      url: "https://spectrum.ieee.org/feeds/feed.rss",
    },
    {
      name: "Techmeme",
      url: "https://www.techmeme.com/feed.xml",
    },
    {
      name: "TechCrunch",
      url: "https://techcrunch.com/feed/",
    },
    {
      name: "The Verge",
      url: "https://www.theverge.com/rss/index.xml",
    },
    {
      name: "CNBC Technology",
      url: "https://www.cnbc.com/id/19854910/device/rss/rss.html",
    },
    {
      name: "CIO Dive",
      url: "https://www.ciodive.com/feeds/news/",
    },
    {
      name: "MIT Sloan Management Review",
      url: "https://sloanreview.mit.edu/feed/",
    },
    {
      name: "InfoQ",
      url: "https://feed.infoq.com/",
    },
    {
      name: "The New Stack",
      url: "https://thenewstack.io/feed/",
    },
    {
      name: "EE Times",
      url: "https://www.eetimes.com/feed/",
    },
    {
      name: "Semiconductor Engineering",
      url: "https://news.google.com/rss/search?q=site%3Asemiengineering.com+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Engineering.com",
      url: "https://www.engineering.com/feed/",
    },
  ],
  bigtech: [
    {
      name: "NVIDIA",
      url: "https://news.google.com/rss/search?q=NVIDIA+(GPU+OR+AI+OR+chip+OR+Blackwell+OR+Rubin)+when:14d&hl=en-US&gl=US&ceid=US:en",
    },
    {
      name: "Apple",
      url: "https://news.google.com/rss/search?q=Apple+(iPhone+OR+Mac+OR+silicon+OR+AI+OR+supply+chain)+when:14d&hl=en-US&gl=US&ceid=US:en",
    },
    {
      name: "Google",
      url: "https://news.google.com/rss/search?q=Google+(Gemini+OR+DeepMind+OR+Android+OR+Pixel+OR+cloud)+when:14d&hl=en-US&gl=US&ceid=US:en",
    },
    {
      name: "OpenAI",
      url: "https://news.google.com/rss/search?q=OpenAI+(ChatGPT+OR+GPT+OR+AI+model)+when:14d&hl=en-US&gl=US&ceid=US:en",
    },
    {
      name: "Anthropic",
      url: "https://news.google.com/rss/search?q=Anthropic+(Claude+OR+AI)+when:14d&hl=en-US&gl=US&ceid=US:en",
    },
    {
      name: "Xiaomi",
      url: "https://news.google.com/rss/search?q=Xiaomi+(smartphone+OR+EV+OR+HyperOS+OR+manufacturing)+when:14d&hl=en-US&gl=US&ceid=US:en",
    },
    {
      name: "OPPO",
      url: "https://news.google.com/rss/search?q=OPPO+(smartphone+OR+Find+OR+AI+OR+technology)+when:14d&hl=en-US&gl=US&ceid=US:en",
    },
    {
      name: "Microsoft",
      url: "https://blogs.microsoft.com/feed/",
    },
    {
      name: "Amazon Web Services",
      url: "https://aws.amazon.com/blogs/aws/feed/",
    },
    {
      name: "Meta",
      url: "https://about.fb.com/feed/",
    },
    {
      name: "VentureBeat AI",
      url: "https://news.google.com/rss/search?q=site%3Aventurebeat.com+%28AI+OR+enterprise+OR+machine+learning%29+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "The Decoder",
      url: "https://the-decoder.com/feed/",
    },
    {
      name: "Hugging Face Blog",
      url: "https://huggingface.co/blog/feed.xml",
    },
    {
      name: "Samsung",
      url: "https://news.samsung.com/global/feed",
    },
    {
      name: "Toyota",
      url: "https://news.google.com/rss/search?q=Toyota+%28%22Toyota+Production+System%22+OR+kaizen+OR+jidoka+OR+%22lean+manufacturing%22+OR+robotics+OR+%22artificial+intelligence%22%29+-jobs+-careers+when%3A90d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Bosch",
      url: "https://news.google.com/rss/search?q=Bosch+%28%22industrial+AI%22+OR+%22Industry+4.0%22+OR+manufacturing+OR+automation+OR+robotics%29+-jobs+-careers+when%3A60d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "IBM",
      url: "https://news.google.com/rss/search?q=%28site%3Aresearch.ibm.com%2Fblog+OR+site%3Anewsroom.ibm.com%29+%28AI+OR+quantum+OR+automation+OR+chip%29+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "ASML",
      url: "https://news.google.com/rss/search?q=ASML+%28EUV+OR+lithography+OR+semiconductor+OR+AI%29+-jobs+-careers+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
  ],
  manufaktur: [
    {
      name: "Manufacturing Dive",
      url: "https://www.manufacturingdive.com/feeds/news/",
    },
    {
      name: "IndustryWeek",
      url: "https://news.google.com/rss/search?q=site%3Aindustryweek.com+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Manufacturing Digital",
      url: "https://news.google.com/rss/search?q=site%3Amanufacturingdigital.com+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Supply Chain Dive",
      url: "https://www.supplychaindive.com/feeds/news/",
    },
    {
      name: "The Robot Report",
      url: "https://www.therobotreport.com/feed/",
    },
    {
      name: "IIoT World",
      url: "https://www.iiot-world.com/feed/",
    },
    {
      name: "Bisnis.com Manufaktur",
      url: "https://news.google.com/rss/search?q=site%3Aekonomi.bisnis.com+%28manufaktur+OR+industri+OR+pabrik%29+when%3A30d&hl=id&gl=ID&ceid=ID%3Aid",
    },
    {
      name: "CNBC Indonesia",
      url: "https://news.google.com/rss/search?q=site%3Acnbcindonesia.com+%28manufaktur+OR+industri+OR+pabrik+OR+PMI%29+when%3A30d&hl=id&gl=ID&ceid=ID%3Aid",
    },
    {
      name: "Automation World",
      url: "https://news.google.com/rss/search?q=site%3Aautomationworld.com+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Control Engineering",
      url: "https://news.google.com/rss/search?q=site%3Acontroleng.com+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Manufacturing.net",
      url: "https://news.google.com/rss/search?q=site%3Amanufacturing.net+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Modern Machine Shop",
      url: "https://news.google.com/rss/search?q=site%3Ammsonline.com+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Assembly Magazine",
      url: "https://news.google.com/rss/search?q=site%3Aassemblymag.com+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
    {
      name: "Quality Magazine",
      url: "https://news.google.com/rss/search?q=site%3Aqualitymag.com+when%3A30d&hl=en-US&gl=US&ceid=US%3Aen",
    },
  ],
  saham: [
    {
      name: "Yahoo Finance",
      url: "https://finance.yahoo.com/news/rssindex",
    },
    {
      name: "CNBC Markets",
      url: "https://www.cnbc.com/id/100003114/device/rss/rss.html",
    },
  ],
};

export function getNewsSourceLabel(sourceName: string, category: NewsCategory): string {
  return RSS_SOURCES[category].find((source) => source.name === sourceName)?.label ?? sourceName;
}

export const NEWS_CATEGORY_META: Record<
  NewsCategory,
  { label: string; description: string }
> = {
  "umum": {
    "label": "Global & Wilayah",
    "description": "Berita dunia dan geopolitik, dengan pilihan wilayah Timur Tengah, China, Amerika, dan Eropa."
  },
  "riset": {
    "label": "Kampus & Riset",
    "description": "Penemuan ilmiah, publikasi, dan inovasi dari 21 kampus dunia dan Indonesia, melalui 22 sumber terkurasi."
  },
  "teknologi": {
    "label": "Teknologi & Engineering",
    "description": "Analisis teknologi, engineering, semikonduktor, arsitektur software, dan strategi IT untuk pemimpin bisnis serta praktisi."
  },
  "bigtech": {
    "label": "Big Tech & AI",
    "description": "Perkembangan perusahaan teknologi, AI enterprise, cloud, semikonduktor, dan inovasi produksi dari sumber resmi serta media independen."
  },
  "manufaktur": {
    "label": "Industri & Manufaktur",
    "description": "Pabrik, otomasi, robotika, CNC, perakitan, kontrol kualitas, dan rantai pasok dari sumber industri global serta Indonesia."
  },
  "saham": {
    "label": "Saham",
    "description": "Berita pasar modal, ekonomi makro, dan keuangan global."
  }
};

export function isValidNewsCategory(value: string | null): value is NewsCategory {
  return value !== null && Object.prototype.hasOwnProperty.call(NEWS_CATEGORY_META, value);
}

export function isValidNewsRegion(value: string | null): value is NewsRegion {
  return (
    value === "semua" ||
    value === "timur_tengah" ||
    value === "china" ||
    value === "amerika" ||
    value === "eropa"
  );
}
