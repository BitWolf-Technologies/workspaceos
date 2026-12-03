const deadline = Date.now() + 120000;
while (Date.now() < deadline) {
  try {
    const [web, api] = await Promise.all([
      fetch("http://localhost:3000"),
      fetch("http://127.0.0.1:4000/api/health"),
    ]);
    if (web.ok && api.ok) {
      console.log("Web and API ready");
      process.exit(0);
    }
  } catch {
    /* Services are still starting. */
  }
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
throw new Error("WorkspaceOS did not become healthy within 120 seconds");
