import { useSession } from "next-auth/react";

export default function TestPage() {
  const { data: session, status } = useSession();

  return (
    <div style={{ padding: "2rem", fontFamily: "monospace" }}>
      <h1>Local Test Page</h1>

      <section style={{ marginTop: "1rem" }}>
        <h2>Auth Status</h2>
        <p><strong>Status:</strong> {status}</p>
        {session && (
          <pre style={{ background: "#f1f5f9", padding: "1rem", borderRadius: "6px" }}>
            {JSON.stringify(session, null, 2)}
          </pre>
        )}
        {status === "unauthenticated" && (
          <p style={{ color: "#dc2626" }}>Not signed in — use the DEV banner above to sign in.</p>
        )}
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Environment</h2>
        <p><strong>NODE_ENV:</strong> {process.env.NODE_ENV}</p>
      </section>
    </div>
  );
}
