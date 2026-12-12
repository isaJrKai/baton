export default function handler(req: any, res: any): void {
  res.setHeader("cache-control", "no-store");
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("x-content-type-options", "nosniff");

  if (req.method !== "GET") {
    res.setHeader("allow", "GET");
    res.status(405).end(JSON.stringify({ error: "Use GET." }));
    return;
  }

  res.status(200).end(JSON.stringify({
    available: Boolean(process.env.WARRANTLINE_CONSOLE_TOKEN),
    mode: "allowlisted-checks",
  }));
}
