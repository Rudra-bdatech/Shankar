import { SITE } from "../site.js";
import { CtaBand, PageHero } from "../components/Shared.jsx";

export const PODCASTS = [
  { id: "2jIeQTWwFvU", title: "Podcast episode 1 with Shankar K" },
  { id: "hPnmkcJMDpE", title: "Podcast episode 2 with Shankar K" },
  { id: "QwnUYoI-L5s", title: "Podcast episode 3 with Shankar K" },
  { id: "YShRjxUHMhY", title: "Podcast episode 4 with Shankar K" },
];

export default function Media() {
  return (
    <>
      <PageHero eyebrow="Featured" title="In Media" image={4} intro="Articles, interviews and podcasts featuring Shankar K." />

      <section className="section section-white" aria-labelledby="news-title">
        <div className="container">
          <h2 id="news-title" className="section-title">
            In News
          </h2>
          <p className="section-lead">Shankar&apos;s articles on markets and personal finance have been published by:</p>
          <ul className="press-logos press-logos-lg">
            {SITE.press.map((p) => (
              <li key={p.name}>
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  <img src={p.logo} alt="" width="200" height="100" loading="lazy" />
                  <span>{p.name} articles</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="podcast-title">
        <div className="container">
          <h2 id="podcast-title" className="section-title">
            Latest Podcast
          </h2>
          <ul className="video-grid">
            {PODCASTS.map((v) => (
              <li key={v.id}>
                <div className="video">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${v.id}`}
                    title={v.title}
                    loading="lazy"
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                </div>
                <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer">
                  Watch {v.title.toLowerCase()} on YouTube
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand eyebrow="Free estimation" />
    </>
  );
}
