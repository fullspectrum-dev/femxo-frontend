const VIDEOS = [
  { src: "/videos/femxo_landing_720p.mp4", title: "Femxo landing" },
  { src: "/videos/femxo_school_1080p.mp4", title: "Femxo school" },
] as const;

export function TechVideos() {
  return (
    <section className="band section-padding" aria-labelledby="demo-heading">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2
            id="demo-heading"
            className="section-title"
          >
            See Femxo in action
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          {VIDEOS.map((video) => (
            // The footage has a dark backdrop baked in around the app window; the
            // video is scaled up inside the frame so only the window shows.
            <div
              key={video.src}
              className="relative aspect-video overflow-hidden rounded-xl border border-border"
            >
              <video
                src={video.src}
                title={video.title}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                className="absolute left-[-6.8%] top-[-2.8%] block h-auto w-[113.6%] max-w-none"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
