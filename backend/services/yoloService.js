// yoloService.js
// "Product Prototype Scanner" - a playful design-workflow feature.
// The player uploads a screenshot of a UI mockup; a YOLO-style object
// detector identifies interface elements (buttons, nav bars, forms, empty
// space) and the findings are fed into the Product Strategy Agent as
// structured critique instead of raw pixels.
//
// If YOLO_SERVICE_URL is configured, this proxies to a real detector
// microservice (e.g. a small Python/FastAPI + ultralytics YOLOv8 service).
// Otherwise it returns a deterministic, believable mock detection so the
// feature is demoable without standing up a GPU vision service.

const CLASSES = [
  "button",
  "nav_bar",
  "input_field",
  "call_to_action",
  "logo",
  "image_placeholder",
  "footer",
  "whitespace_region",
];

function mockDetect(imagePath) {
  // Deterministic pseudo-random based on the file name so repeated scans
  // of the same file are stable within a session.
  let seed = 0;
  for (const ch of imagePath) seed = (seed * 31 + ch.charCodeAt(0)) % 997;

  const rand = (n) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed % n;
  };

  const numDetections = 4 + rand(5); // 4-8 elements
  const detections = [];
  for (let i = 0; i < numDetections; i++) {
    const cls = CLASSES[rand(CLASSES.length)];
    detections.push({
      class: cls,
      confidence: (0.62 + rand(35) / 100).toFixed(2),
      box: [rand(800), rand(600), 60 + rand(200), 30 + rand(120)],
    });
  }

  const hasCTA = detections.some((d) => d.class === "call_to_action");
  const critique = hasCTA
    ? "A clear call-to-action was detected — good, the primary action is visually obvious."
    : "No distinct call-to-action button was detected — consider making the primary action visually dominant.";

  return { detections, critique, mode: "mock-yolo" };
}

export async function scanMockup(imagePath) {
  const serviceUrl = process.env.YOLO_SERVICE_URL;
  if (!serviceUrl) {
    return mockDetect(imagePath || "untitled_mockup.png");
  }

  try {
    const res = await fetch(`${serviceUrl}/detect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imagePath }),
    });
    if (!res.ok) throw new Error(`YOLO service responded ${res.status}`);
    const data = await res.json();
    return { ...data, mode: "live-yolo" };
  } catch (err) {
    console.warn("[yoloService] live detector failed, falling back to mock:", err.message);
    return mockDetect(imagePath);
  }
}
