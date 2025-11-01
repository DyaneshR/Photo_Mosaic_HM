export default function ResultPanel({ mosaic, settings, target }) {
  if (!mosaic) return null;

  if (settings?.previewMode && target) {
    return (
      <div className="relative w-full flex justify-center mt-6">
        <div className="relative">
          <img
            src={target}
            alt="original"
            className="rounded shadow max-w-full"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              opacity: 0.5,
              transition: "opacity 0.3s ease",
            }}
          />
          <img
            src={mosaic}
            alt="mosaic"
            className="rounded shadow max-w-full"
            style={{
              opacity: 0.5,
              transition: "opacity 0.3s ease",
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 flex justify-center">
      <img src={mosaic} alt="mosaic result" className="rounded shadow max-w-full" />
    </div>
  );
}
